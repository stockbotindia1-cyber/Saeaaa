export interface ChatMessage {
  id: string;
  sender: "user" | "zara" | "zoya";
  text: string;
  timestamp: number;
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  text: string;
  category?: string;
  timestamp: number;
}

const STORAGE_KEYS = {
  SESSIONS: "zara_db_sessions",
  CURRENT_SESSION_ID: "zara_current_session_id",
  MEMORIES: "zara_user_memories_v2",
  NOTES: "zara_saved_notes",
  SETTINGS: "zara_app_settings",
};

// --- CHAT SESSIONS PERSISTENCE ---
export function getAllSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSIONS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error("Error reading sessions from storage", e);
  }
  return [];
}

export function saveSession(session: ChatSession): void {
  const sessions = getAllSessions();
  const index = sessions.findIndex((s) => s.id === session.id);
  if (index >= 0) {
    sessions[index] = session;
  } else {
    sessions.unshift(session);
  }
  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
}

export function deleteSession(id: string): void {
  let sessions = getAllSessions();
  sessions = sessions.filter((s) => s.id !== id);
  localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
}

export function createNewSession(title: string = "New Chat"): ChatSession {
  const newSession: ChatSession = {
    id: "sess_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4),
    title,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
  };
  saveSession(newSession);
  localStorage.setItem(STORAGE_KEYS.CURRENT_SESSION_ID, newSession.id);
  return newSession;
}

// --- MEMORY BANK PERSISTENCE ---
export function getAllMemories(): MemoryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MEMORIES);
    if (raw) return JSON.parse(raw);
    
    // Fallback to legacy array if exists
    const legacyRaw = localStorage.getItem("zara_user_memories");
    if (legacyRaw) {
      const arr: string[] = JSON.parse(legacyRaw);
      const converted: MemoryItem[] = arr.map((text, idx) => ({
        id: "mem_legacy_" + idx,
        text,
        timestamp: Date.now(),
      }));
      localStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(converted));
      return converted;
    }
  } catch (e) {
    console.error("Error reading memories", e);
  }
  return [];
}

export function addMemory(text: string, category: string = "General"): MemoryItem {
  const memories = getAllMemories();
  const newMem: MemoryItem = {
    id: "mem_" + Date.now() + "_" + Math.random().toString(36).substr(2, 4),
    text: text.trim(),
    category,
    timestamp: Date.now(),
  };
  // Avoid duplicate text
  if (!memories.some((m) => m.text.toLowerCase() === text.trim().toLowerCase())) {
    memories.unshift(newMem);
    localStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(memories));
  }
  return newMem;
}

export function deleteMemory(id: string): void {
  let memories = getAllMemories();
  memories = memories.filter((m) => m.id !== id);
  localStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(memories));
}

export function clearAllMemories(): void {
  localStorage.removeItem(STORAGE_KEYS.MEMORIES);
  localStorage.removeItem("zara_user_memories");
}

// --- EXPORT & IMPORT BACKUP ---
export function exportAppDataJSON(): string {
  const data = {
    app: "Zara AI",
    version: "2.5.0",
    exportedAt: new Date().toISOString(),
    sessions: getAllSessions(),
    memories: getAllMemories(),
    notes: JSON.parse(localStorage.getItem(STORAGE_KEYS.NOTES) || "[]"),
  };
  return JSON.stringify(data, null, 2);
}

export function importAppDataJSON(jsonStr: string): boolean {
  try {
    const parsed = JSON.parse(jsonStr);
    if (parsed && typeof parsed === "object") {
      if (Array.isArray(parsed.sessions)) {
        localStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(parsed.sessions));
      }
      if (Array.isArray(parsed.memories)) {
        localStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(parsed.memories));
      }
      if (Array.isArray(parsed.notes)) {
        localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(parsed.notes));
      }
      return true;
    }
  } catch (e) {
    console.error("Import error", e);
  }
  return false;
}
