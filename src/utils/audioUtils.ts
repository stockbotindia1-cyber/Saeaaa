let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(sampleRate = 24000): AudioContext {
  const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioContextClass({ sampleRate });
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

export function speakWebSpeech(text: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }

    try {
      window.speechSynthesis.cancel(); // Stop any overlapping speech

      // Remove markdown formatting characters for clean speech
      const cleanText = text.replace(/[*_#`~[\]]/g, "").trim();
      if (!cleanText) {
        resolve();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.rate = 1.0;
      utterance.pitch = 1.1; // Soft feminine pitch

      // Select best available Hindi / Indian English voice
      const voices = window.speechSynthesis.getVoices();
      const bestVoice = voices.find(v => v.lang.includes("hi") || v.lang.includes("HI")) ||
                        voices.find(v => v.lang.includes("en-IN")) ||
                        voices.find(v => v.name.toLowerCase().includes("google") || v.name.toLowerCase().includes("female") || v.name.toLowerCase().includes("zira"));

      if (bestVoice) {
        utterance.voice = bestVoice;
        utterance.lang = bestVoice.lang;
      } else {
        utterance.lang = "hi-IN";
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn("Speech synthesis error:", e);
      resolve();
    }
  });
}

export async function playPCM(base64Data: string | null | undefined, fallbackText?: string): Promise<void> {
  if (!base64Data) {
    if (fallbackText) {
      await speakWebSpeech(fallbackText);
    }
    return;
  }

  try {
    const audioCtx = getAudioContext(24000);
    const binaryString = atob(base64Data);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const sampleCount = Math.floor(len / 2);
    if (sampleCount === 0) {
      if (fallbackText) await speakWebSpeech(fallbackText);
      return;
    }

    const audioBuffer = audioCtx.createBuffer(1, sampleCount, 24000);
    const channelData = audioBuffer.getChannelData(0);
    const dataView = new DataView(bytes.buffer, bytes.byteOffset, len);

    for (let i = 0; i < sampleCount; i++) {
      const int16 = dataView.getInt16(i * 2, true); // Little-endian PCM16
      channelData[i] = int16 / 32768.0;
    }

    const source = audioCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(audioCtx.destination);

    return new Promise<void>((resolve) => {
      source.onended = () => resolve();
      try {
        source.start();
      } catch (err) {
        if (fallbackText) {
          speakWebSpeech(fallbackText).then(resolve);
        } else {
          resolve();
        }
      }
    });
  } catch (error) {
    console.error("Error playing PCM audio, falling back to Web Speech:", error);
    if (fallbackText) {
      await speakWebSpeech(fallbackText);
    }
  }
}

