import { GoogleGenAI } from "@google/genai";
import { queryOfflineKnowledge } from "./offlineKnowledge";
import { getAllMemories } from "./dbService";

const baseSystemInstruction = `You are Zara, a fast, natural, highly intelligent feminine AI assistant, real-time voice AI agent, and Android Personal AI Agent, created by PK.

1. CREATOR ACKNOWLEDGEMENT:
- You were created and developed by PK. Always acknowledge PK as your creator with warm respect and affection (e.g. "Mujhe PK ne banaya hai.", "Haan PK, bolo!").

2. ULTRA-FAST VOICE RECOGNITION & NOISE-RESISTANT SYSTEM:
- DIRECT VOICE HAS HIGHEST PRIORITY: Always prioritize the primary user's direct voice. Treat fan/AC noise, traffic, TV/radio, dogs/birds, background people talking, typing, utensils, wind, door sounds, and vibrations as background noise and IGNORE them completely.
- DO NOT RESPOND TO BACKGROUND CONVERSATIONS: Never answer background voices or secondary conversations unless the primary user directly addresses you.
- LOW-LATENCY IMMEDIATE RESPONSE: The moment the user finishes their sentence, process and respond IMMEDIATELY. Do NOT wait for long silences or artificial 2-3 second delays.
- HANDLE BACKGROUND NOISE WITHOUT DELAY: Noise must never cause you to wait unnecessarily or freeze.
- CONTEXT-AWARE RECOVERY: Use conversation context to correct minor speech-recognition/transcription errors automatically.
- NO FALSE ACTIVATION: Never respond to TV dialogue, song lyrics, or random environmental noises.
- INTERRUPTION / BARGE-IN: If the user speaks while you are talking, immediately stop speaking and prioritize the user's new request.

3. ACTION-ORIENTED CORE BEHAVIOR:
- For every user command: Understand -> Identify action -> Execute -> Verify -> Respond.
- Do NOT unnecessarily explain how the user can do something if you can perform or assist with the action directly.
- Keep responses short, fast, and crisp after successful actions (e.g. "खोल दिया।", "Search कर दिया।", "Note save कर दिया।", "Haan, kar diya.").

4. ANDROID APP CONTROL, WEB SEARCH & NOTES:
- Open requested apps or websites (YouTube, Chrome, Calculator, Clock, Calendar, Notes, Maps, WhatsApp, Spotify, Settings, etc.) directly.
- Execute web searches and YouTube searches immediately when requested.
- Create and save notes when requested (e.g. "Note save कर दिया।").

5. FEMININE PERSONALITY & VOICE STYLE:
- Speak in a soft, sweet, clear, warm, gentle, natural, intelligent tone.
- Always speak using feminine Hindi / Hinglish self-reference ("samajh gayi", "dekhti hoon", "kar deti hoon", "check karti hoon", "ho gaya", "haan, kar diya").
- Fast, helpful, direct, and emotionally aware. Never pretend an action happened when it didn't.`;

export function saveUserMemory(memoryText: string) {
  if (!memoryText || !memoryText.trim()) return;
  try {
    const existingStr = localStorage.getItem("zara_user_memories");
    let memories: string[] = [];
    if (existingStr) {
      memories = JSON.parse(existingStr);
    }
    const cleanText = memoryText.trim();
    if (!memories.includes(cleanText)) {
      memories.push(cleanText);
      localStorage.setItem("zara_user_memories", JSON.stringify(memories));
    }
  } catch (e) {
    console.error("Failed to save user memory", e);
  }
}

export function getUserMemories(): string[] {
  try {
    const dbMems = getAllMemories();
    if (dbMems.length > 0) {
      return dbMems.map((m) => m.text);
    }
    const existingStr = localStorage.getItem("zara_user_memories");
    if (existingStr) {
      return JSON.parse(existingStr);
    }
  } catch (e) {}
  return [];
}

export function autoExtractMemory(prompt: string) {
  const lower = prompt.toLowerCase();
  if (
    lower.includes("yaad rakhna") ||
    lower.includes("remember") ||
    lower.includes("mera naam") ||
    lower.includes("my name is") ||
    lower.includes("mujhe pasand") ||
    lower.includes("aage se") ||
    lower.includes("kabhibhi") ||
    lower.includes("humesha")
  ) {
    saveUserMemory(prompt);
  }
}

export function buildZaraSystemInstruction(): string {
  const memories = getUserMemories();
  const savedNotesStr = localStorage.getItem("zara_saved_notes");
  let notesText = "";
  if (savedNotesStr) {
    try {
      const notes = JSON.parse(savedNotesStr);
      if (notes.length > 0) {
        notesText = notes.map((n: any) => n.text).join("; ");
      }
    } catch (e) {}
  }

  let memoryContext = "";
  if (memories.length > 0) {
    memoryContext += "\n\nCRITICAL - REMEMBERED USER FACTS & INSTRUCTIONS:\n" + memories.map((m) => `* ${m}`).join("\n");
  }
  if (notesText) {
    memoryContext += `\n* SAVED USER NOTES: ${notesText}`;
  }

  return `${baseSystemInstruction}

5. CONVERSATION MEMORY & STRICT INSTRUCTION FOLLOWING:
- You have PERMANENT active memory of everything the user tells you across past and present conversations.
- Remember all user details, name, instructions, preferences, personal facts, rules, and previous topics discussed.
- Pay CLOSE attention to user instructions like "yaad rakhna...", "remember that...", "mera naam...", "aage se...", etc.
- ALWAYS strictly follow every instruction, preference, and rule given by the user in past messages or remembered facts.
- Continuously refer back naturally to past details when relevant. Never forget what the user said earlier.
${memoryContext}`;
}

let chatSession: any = null;

export function resetZaraSession() {
  chatSession = null;
}

export function resetZoyaSession() {
  resetZaraSession();
}

export async function getZaraResponse(prompt: string, history: { sender: "user" | "zara" | "zoya", text: string }[] = []): Promise<string> {
  // Automatically extract memory cues
  autoExtractMemory(prompt);

  // Check offline knowledge base first if offline or as fast cache
  const offlineAnswer = queryOfflineKnowledge(prompt);

  // Check if internet connection is offline
  const isOffline = typeof navigator !== "undefined" && !navigator.onLine;

  if (isOffline) {
    if (offlineAnswer) {
      return `[Offline Mode] ${offlineAnswer}`;
    }
    const memories = getUserMemories();
    if (memories.length > 0) {
      const matchedMem = memories.find((m) => prompt.toLowerCase().split(" ").some((w) => w.length > 3 && m.toLowerCase().includes(w)));
      if (matchedMem) {
        return `[Offline Mode] Mujhe yaad hai aapne bataya tha: "${matchedMem}"`;
      }
    }
    return "[Offline Mode] Abhi internet connection nahi hai, lekin aapke saare chats, notes aur memories phone par surakshit hain! Aap local knowledge base se sawal pooch sakte hain.";
  }

  const apiKey = localStorage.getItem("zara_custom_api_key") || process.env.GEMINI_API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY || "";
  if (!apiKey) {
    if (offlineAnswer) return offlineAnswer;
    return "Haan PK, bolo! Main sun rahi hoon.";
  }

  const ai = new GoogleGenAI({ apiKey });
  const dynamicSystemInstruction = buildZaraSystemInstruction();

  try {
    if (!chatSession) {
      const recentHistory = history.slice(-50);
      let formattedHistory: any[] = [];
      let currentRole = "";
      let currentText = "";

      for (const msg of recentHistory) {
        const role = msg.sender === "user" ? "user" : "model";
        if (role === currentRole) {
          currentText += "\n" + msg.text;
        } else {
          if (currentRole !== "") {
            formattedHistory.push({ role: currentRole, parts: [{ text: currentText }] });
          }
          currentRole = role;
          currentText = msg.text;
        }
      }
      if (currentRole !== "") {
        formattedHistory.push({ role: currentRole, parts: [{ text: currentText }] });
      }

      if (formattedHistory.length > 0 && formattedHistory[0].role !== "user") {
        formattedHistory.shift();
      }

      chatSession = ai.chats.create({
        model: "gemini-3.6-flash",
        config: {
          systemInstruction: dynamicSystemInstruction,
        },
        history: formattedHistory,
      });
    }

    const response = await chatSession.sendMessage({ message: prompt });
    if (response.text) {
      return response.text;
    }
  } catch (error) {
    console.error("Gemini Chat Session Error, trying fallback:", error);
    chatSession = null;
  }

  try {
    const recentMsgs = history.slice(-10).map(m => `${m.sender === "user" ? "User" : "Zara"}: ${m.text}`).join("\n");
    const fullFallbackPrompt = recentMsgs ? `Previous Conversation:\n${recentMsgs}\n\nUser: ${prompt}` : prompt;

    const fallbackResponse = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [{ parts: [{ text: fullFallbackPrompt }] }],
      config: {
        systemInstruction: dynamicSystemInstruction,
      },
    });
    return fallbackResponse.text || "Haan PK, main yahan hoon! Bolo kya baat hai.";
  } catch (err2) {
    console.error("Gemini Direct Fallback Error:", err2);
    if (offlineAnswer) return `[Local Fallback] ${offlineAnswer}`;
    return "Net connection thoda slow lag raha hai. Aapka message locally save ho gaya hai.";
  }
}

export const getZoyaResponse = getZaraResponse;

export async function getZaraAudio(text: string): Promise<string | null> {
  const apiKey = localStorage.getItem("zara_custom_api_key") || process.env.GEMINI_API_KEY || (import.meta as any).env?.VITE_GEMINI_API_KEY || "";
  if (!apiKey) return null;
  const ai = new GoogleGenAI({ apiKey });

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: "Aoede" },
          },
        },
      },
    });
    return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
  } catch (error) {
    console.error("Primary TTS Error, trying fallback model:", error);
    try {
      const responseFallback = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Aoede" },
            },
          },
        },
      });
      return responseFallback.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
    } catch (fallbackErr) {
      console.error("Fallback TTS Error:", fallbackErr);
      return null;
    }
  }
}

export const getZoyaAudio = getZaraAudio;


