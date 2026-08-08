import { GoogleGenAI, LiveServerMessage, Modality, Type } from "@google/genai";
import { processCommand } from "./commandService";
import { getZaraResponse, getZaraAudio, buildZaraSystemInstruction, autoExtractMemory } from "./geminiService";
import { playPCM } from "../utils/audioUtils";

export class LiveSessionManager {
  private ai: GoogleGenAI;
  private sessionPromise: Promise<any> | null = null;
  private audioContext: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  
  // Audio playback state
  private playbackContext: AudioContext | null = null;
  private activeSources: AudioBufferSourceNode[] = [];
  private nextPlayTime: number = 0;
  private isPlaying: boolean = false;
  public isMuted: boolean = false;

  // Active Session and Resilience State
  private active: boolean = false;
  private isLiveConnected: boolean = false;
  private speechRecognition: any = null;
  private isProcessingVoice: boolean = false;
  private reconnectTimer: any = null;
  
  public onStateChange: (state: "idle" | "listening" | "processing" | "speaking") => void = () => {};
  public onMessage: (sender: "user" | "zara", text: string) => void = () => {};
  public onCommand: (url: string) => void = () => {};

  constructor() {
    const apiKey = localStorage.getItem("zara_custom_api_key") || process.env.GEMINI_API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY || "";
    this.ai = new GoogleGenAI({ apiKey });
  }

  async start() {
    this.active = true;
    this.onStateChange("listening");

    // Initialize continuous speech recognition for instant fallback
    this.initSpeechRecognition();

    // Try Live WebSocket connection
    await this.connectLiveAPI();
  }

  private initSpeechRecognition() {
    const SpeechRecognitionClass = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionClass) return;

    try {
      this.speechRecognition = new SpeechRecognitionClass();
      this.speechRecognition.continuous = true;
      this.speechRecognition.interimResults = false;
      this.speechRecognition.lang = 'en-US';

      this.speechRecognition.onresult = async (event: any) => {
        if (!this.active || this.isProcessingVoice) return;
        const lastResultIndex = event.results.length - 1;
        const lastResult = event.results[lastResultIndex];
        if (!lastResult) return;
        
        const transcript = lastResult[0]?.transcript?.trim();

        // Only process fallback speech if Live WebSocket is not connected
        if (transcript && !this.isLiveConnected) {
          await this.handleFallbackVoice(transcript);
        }
      };

      this.speechRecognition.onerror = (err: any) => {
        console.warn("Speech Recognition info:", err);
      };

      this.speechRecognition.onend = () => {
        if (this.active && !this.isLiveConnected) {
          try {
            this.speechRecognition?.start();
          } catch (e) {}
        }
      };

      this.speechRecognition.start();
    } catch (e) {
      console.warn("SpeechRecognition fallback initialization:", e);
    }
  }

  private async handleFallbackVoice(transcript: string) {
    if (this.isProcessingVoice) return;
    this.isProcessingVoice = true;

    try {
      this.onStateChange("processing");
      this.onMessage("user", transcript);

      autoExtractMemory(transcript);

      // Check command first
      const commandResult = processCommand(transcript);
      let replyText = "";

      if (commandResult.isBrowserAction) {
        replyText = commandResult.action;
        this.onMessage("zara", replyText);
        if (commandResult.url) {
          this.onCommand(commandResult.url);
        }
      } else {
        replyText = await getZaraResponse(transcript);
        this.onMessage("zara", replyText);
      }

      // Play soft clear voice audio
      if (!this.isMuted && replyText) {
        this.onStateChange("speaking");
        const audioBase64 = await getZaraAudio(replyText);
        if (audioBase64) {
          await playPCM(audioBase64);
        }
      }
    } catch (e) {
      console.error("Error in fallback voice processing:", e);
    } finally {
      this.isProcessingVoice = false;
      if (this.active) {
        this.onStateChange("listening");
      }
    }
  }

  private async connectLiveAPI() {
    if (!this.active) return;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!this.audioContext || this.audioContext.state === "closed") {
        this.audioContext = new AudioContextClass({ sampleRate: 16000 });
      }
      if (!this.playbackContext || this.playbackContext.state === "closed") {
        this.playbackContext = new AudioContextClass({ sampleRate: 24000 });
        this.nextPlayTime = this.playbackContext.currentTime;
      }

      if (!this.mediaStream) {
        this.mediaStream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            channelCount: 1,
            sampleRate: 16000,
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          } 
        });
      }

      if (!this.processor && this.audioContext && this.mediaStream) {
        this.source = this.audioContext.createMediaStreamSource(this.mediaStream);
        this.processor = this.audioContext.createScriptProcessor(2048, 1, 1);

        this.processor.onaudioprocess = (e) => {
          if (!this.sessionPromise || !this.isLiveConnected) return;
          const inputData = e.inputBuffer.getChannelData(0);
          
          // Calculate RMS audio energy for Barge-In detection and Noise Gating
          let sumSquares = 0;
          for (let i = 0; i < inputData.length; i++) {
            sumSquares += inputData[i] * inputData[i];
          }
          const rms = Math.sqrt(sumSquares / inputData.length);

          // BARGE-IN: Only trigger manual barge-in if input is extraordinarily loud (user yelling, RMS > 0.35)
          // Normal barge-in is handled server-side by Gemini Live API with echo cancellation
          if (this.isPlaying && rms > 0.35) {
            this.stopPlayback();
            this.onStateChange("listening");
          }

          const pcm16 = new Int16Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            let s = Math.max(-1, Math.min(1, inputData[i]));
            pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
          }
          
          const buffer = new ArrayBuffer(pcm16.length * 2);
          const view = new DataView(buffer);
          for (let i = 0; i < pcm16.length; i++) {
            view.setInt16(i * 2, pcm16[i], true);
          }
          
          let binary = '';
          const bytes = new Uint8Array(buffer);
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          const base64Data = btoa(binary);

          this.sessionPromise?.then(session => {
            if (session) {
              session.sendRealtimeInput({
                audio: { data: base64Data, mimeType: 'audio/pcm;rate=16000' }
              });
            }
          }).catch(() => {});
        };

        this.source.connect(this.processor);
        this.processor.connect(this.audioContext.destination);
      }

      this.sessionPromise = this.ai.live.connect({
        model: "gemini-3.1-flash-live-preview",
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: "Aoede" } },
          },
          systemInstruction: buildZaraSystemInstruction(),
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          tools: [{
            functionDeclarations: [
              {
                name: "executeBrowserAction",
                description: "Open a website or perform a browser action (like opening YouTube, Spotify, or WhatsApp). Call this when the user asks to open a site, play a song, or send a message.",
                parameters: {
                  type: Type.OBJECT,
                  properties: {
                    actionType: { type: Type.STRING, description: "Type of action: 'open', 'youtube', 'spotify', 'whatsapp'" },
                    query: { type: Type.STRING, description: "The search query, website name, or message content." },
                    target: { type: Type.STRING, description: "The target phone number for WhatsApp, if applicable." }
                  },
                  required: ["actionType", "query"]
                }
              }
            ]
          }]
        },
        callbacks: {
          onopen: () => {
            console.log("Live API Connected");
            this.isLiveConnected = true;
            this.onStateChange("listening");
          },
          onmessage: async (message: LiveServerMessage) => {
            const parts = message.serverContent?.modelTurn?.parts;
            if (parts && parts.length > 0) {
              for (const part of parts) {
                if (part.inlineData?.data) {
                  this.onStateChange("speaking");
                  this.playAudioChunk(part.inlineData.data);
                }
                if (part.text) {
                  this.onMessage("zara", part.text);
                }
              }
            }

            const outputText = (message.serverContent as any)?.outputAudioTranscription?.text;
            if (outputText) {
              this.onMessage("zara", outputText);
            }

            if (message.serverContent?.interrupted) {
              this.stopPlayback();
              this.onStateChange("listening");
            }

            if (message.serverContent?.turnComplete) {
              if (!this.isPlaying) {
                this.onStateChange("listening");
              }
            }

            const functionCalls = message.toolCall?.functionCalls;
            if (functionCalls && functionCalls.length > 0) {
              for (const call of functionCalls) {
                if (call.name === "executeBrowserAction") {
                  const args = call.args as any;
                  let url = "";
                  if (args.actionType === "youtube") {
                    url = `https://www.youtube.com/results?search_query=${encodeURIComponent(args.query)}`;
                  } else if (args.actionType === "spotify") {
                    url = `https://open.spotify.com/search/${encodeURIComponent(args.query)}`;
                  } else if (args.actionType === "whatsapp") {
                    url = `https://web.whatsapp.com/send?phone=${args.target || ''}&text=${encodeURIComponent(args.query)}`;
                  } else {
                    let website = args.query.replace(/\s+/g, "");
                    if (!website.includes(".")) website += ".com";
                    url = `https://www.${website}`;
                  }
                  
                  this.onCommand(url);
                  
                  this.sessionPromise?.then(session => {
                     if (session) {
                       session.sendToolResponse({
                         functionResponses: [{
                           name: call.name,
                           id: call.id,
                           response: { result: "Action executed successfully in the browser." }
                         }]
                       });
                     }
                  }).catch(() => {});
                }
              }
            }
          },
          onclose: () => {
            console.log("Live API Closed - maintaining session via continuous fallback");
            this.isLiveConnected = false;
            this.scheduleReconnect();
          },
          onerror: (err) => {
            console.error("Live API Error - maintaining session via continuous fallback:", err);
            this.isLiveConnected = false;
            this.scheduleReconnect();
          }
        }
      }).catch((err) => {
        console.warn("Live API connect error - fallback voice active:", err);
        this.isLiveConnected = false;
        this.scheduleReconnect();
        return null;
      });

    } catch (error) {
      console.warn("Live API setup warning - fallback voice active:", error);
      this.isLiveConnected = false;
      this.scheduleReconnect();
    }
  }

  private scheduleReconnect() {
    if (!this.active || this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (this.active && !this.isLiveConnected) {
        this.connectLiveAPI();
      }
    }, 6000);
  }

  private playAudioChunk(base64Data: string) {
    if (!this.playbackContext || this.isMuted) return;
    
    try {
      if (this.playbackContext.state === "suspended") {
        this.playbackContext.resume();
      }

      const binaryString = atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }

      const sampleCount = Math.floor(len / 2);
      if (sampleCount === 0) return;

      const audioBuffer = this.playbackContext.createBuffer(1, sampleCount, 24000);
      const channelData = audioBuffer.getChannelData(0);
      const dataView = new DataView(bytes.buffer, bytes.byteOffset, len);

      for (let i = 0; i < sampleCount; i++) {
        const int16 = dataView.getInt16(i * 2, true); // Little-endian PCM16
        channelData[i] = int16 / 32768.0;
      }
      
      const source = this.playbackContext.createBufferSource();
      source.buffer = audioBuffer;
      source.connect(this.playbackContext.destination);
      
      const currentTime = this.playbackContext.currentTime;
      // Add a small 40ms buffer when starting playback from idle to prevent underruns
      if (this.nextPlayTime < currentTime) {
        this.nextPlayTime = currentTime + 0.04;
      }
      
      source.start(this.nextPlayTime);
      this.nextPlayTime += audioBuffer.duration;
      this.isPlaying = true;
      this.activeSources.push(source);
      
      source.onended = () => {
        // Remove from active sources list
        const idx = this.activeSources.indexOf(source);
        if (idx !== -1) {
          this.activeSources.splice(idx, 1);
        }

        if (this.playbackContext && this.playbackContext.currentTime >= this.nextPlayTime - 0.05) {
          this.isPlaying = false;
          this.onStateChange("listening");
        }
      };
    } catch (e) {
      console.error("Error playing chunk", e);
    }
  }

  private stopPlayback() {
    for (const source of this.activeSources) {
      try {
        source.stop();
        source.disconnect();
      } catch (e) {}
    }
    this.activeSources = [];
    if (this.playbackContext) {
      this.nextPlayTime = this.playbackContext.currentTime;
    }
    this.isPlaying = false;
  }

  stop() {
    this.active = false;
    this.isLiveConnected = false;

    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.speechRecognition) {
      try {
        this.speechRecognition.stop();
      } catch (e) {}
      this.speechRecognition = null;
    }

    if (this.processor) {
      this.processor.disconnect();
      this.processor = null;
    }
    if (this.source) {
      this.source.disconnect();
      this.source = null;
    }
    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(t => t.stop());
      this.mediaStream = null;
    }
    if (this.audioContext) {
      try {
        this.audioContext.close();
      } catch (e) {}
      this.audioContext = null;
    }
    this.stopPlayback();
    
    if (this.sessionPromise) {
      this.sessionPromise.then(session => session?.close()).catch(() => {});
      this.sessionPromise = null;
    }
    
    this.onStateChange("idle");
  }

  sendText(text: string) {
    if (this.isLiveConnected && this.sessionPromise) {
      this.sessionPromise.then(session => {
        if (session) {
          session.sendRealtimeInput({ text });
        } else {
          this.handleFallbackVoice(text);
        }
      }).catch(() => {
        this.handleFallbackVoice(text);
      });
    } else {
      this.handleFallbackVoice(text);
    }
  }
}
