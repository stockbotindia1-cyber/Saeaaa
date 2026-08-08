import React, { useState, useEffect } from "react";
import { Key, HardDrive, Trash2, Download, Upload, Check, AlertCircle, RefreshCw, Smartphone, ShieldCheck, Sparkles, Brain, Search, Plus, BookOpen, Lock } from "lucide-react";
import { getAllMemories, addMemory, deleteMemory, clearAllMemories, exportAppDataJSON, importAppDataJSON, MemoryItem } from "../services/dbService";
import { queryOfflineKnowledge } from "../services/offlineKnowledge";

interface SettingsViewProps {
  onClearAllData: () => void;
  messageCount: number;
}

export default function SettingsView({ onClearAllData, messageCount }: SettingsViewProps) {
  const [apiKeyInput, setApiKeyInput] = useState(() => {
    return localStorage.getItem("zara_custom_api_key") || "";
  });
  const [isSaved, setIsSaved] = useState(false);
  const [notesCount, setNotesCount] = useState(0);
  const [storageSize, setStorageSize] = useState("0 KB");

  // Memory manager states
  const [memories, setMemories] = useState<MemoryItem[]>([]);
  const [newMemoryText, setNewMemoryText] = useState("");
  const [memorySearch, setMemorySearch] = useState("");

  // Offline knowledge test states
  const [offlineQuery, setOfflineQuery] = useState("");
  const [offlineResult, setOfflineResult] = useState<string | null>(null);

  // Import status state
  const [importStatus, setImportStatus] = useState<string | null>(null);

  useEffect(() => {
    loadMemories();
    calculateStorage();
  }, []);

  const loadMemories = () => {
    setMemories(getAllMemories());
  };

  const calculateStorage = () => {
    let totalBytes = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith("zara_") || key.startsWith("zara_db_"))) {
        const value = localStorage.getItem(key) || "";
        totalBytes += (key.length + value.length) * 2;
      }
    }
    setStorageSize((totalBytes / 1024).toFixed(1) + " KB");

    const savedNotes = localStorage.getItem("zara_saved_notes");
    if (savedNotes) {
      try {
        setNotesCount(JSON.parse(savedNotes).length);
      } catch (e) {}
    }
  };

  const handleSaveApiKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (apiKeyInput.trim()) {
      localStorage.setItem("zara_custom_api_key", apiKeyInput.trim());
    } else {
      localStorage.removeItem("zara_custom_api_key");
    }
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2500);
  };

  const handleAddMemorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryText.trim()) return;
    addMemory(newMemoryText.trim());
    setNewMemoryText("");
    loadMemories();
    calculateStorage();
  };

  const handleDeleteMemoryItem = (id: string) => {
    deleteMemory(id);
    loadMemories();
    calculateStorage();
  };

  const handleExportBackup = () => {
    const jsonStr = exportAppDataJSON();
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `zara_app_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) {
        const success = importAppDataJSON(content);
        if (success) {
          setImportStatus("Imported successfully!");
          loadMemories();
          calculateStorage();
          setTimeout(() => setImportStatus(null), 3000);
        } else {
          setImportStatus("Failed to import. Invalid JSON file.");
          setTimeout(() => setImportStatus(null), 3000);
        }
      }
    };
    reader.readAsText(file);
  };

  const handleTestOfflineKnowledge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!offlineQuery.trim()) return;
    const res = queryOfflineKnowledge(offlineQuery);
    setOfflineResult(res || "No direct local match found in offline knowledge dataset.");
  };

  const filteredMemories = memories.filter((m) =>
    m.text.toLowerCase().includes(memorySearch.toLowerCase())
  );

  return (
    <div className="w-full h-full p-6 overflow-y-auto flex flex-col gap-6 pb-20">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-white flex items-center gap-2">
          <Smartphone size={20} className="text-violet-400" /> Zara AI Settings
        </h2>
        <p className="text-xs text-white/50">Manage local phone database, memory bank & offline AI</p>
      </div>

      {/* Local-First Privacy Banner */}
      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-start gap-3">
        <div className="p-2 rounded-xl bg-emerald-500/20 text-emerald-300 shrink-0">
          <Lock size={18} />
        </div>
        <div className="space-y-1">
          <h4 className="text-xs font-semibold text-emerald-300">Privacy-First & Local Storage</h4>
          <p className="text-[11px] text-emerald-200/80 leading-relaxed">
            Your conversations, saved notes, and personal memories are stored 100% locally on your phone. No personal data is collected or sent to third-party tracking servers.
          </p>
        </div>
      </div>

      {/* Long-Term Memory Manager */}
      <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-300">
              <Brain size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Long-Term Memory Bank</h3>
              <p className="text-xs text-white/50">{memories.length} remembered facts & rules</p>
            </div>
          </div>
        </div>

        {/* Add Memory Form */}
        <form onSubmit={handleAddMemorySubmit} className="flex gap-2">
          <input
            type="text"
            value={newMemoryText}
            onChange={(e) => setNewMemoryText(e.target.value)}
            placeholder="Add a new fact (e.g. 'Mera naam Rahul hai')..."
            className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-amber-500/50"
          />
          <button
            type="submit"
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-medium rounded-xl text-xs flex items-center gap-1 transition-all shrink-0"
          >
            <Plus size={14} /> Save
          </button>
        </form>

        {/* Search Memory */}
        {memories.length > 0 && (
          <div className="relative">
            <Search size={14} className="absolute left-3 top-2.5 text-white/40" />
            <input
              type="text"
              value={memorySearch}
              onChange={(e) => setMemorySearch(e.target.value)}
              placeholder="Search memories..."
              className="w-full bg-black/30 border border-white/5 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white/80 placeholder:text-white/30 focus:outline-none"
            />
          </div>
        )}

        {/* Memory List */}
        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
          {filteredMemories.length === 0 ? (
            <p className="text-xs text-white/40 text-center py-3 italic">
              {memories.length === 0 ? "No personal memories stored yet. Tell Zara 'yaad rakhna...' in chat!" : "No matching memories found."}
            </p>
          ) : (
            filteredMemories.map((mem) => (
              <div key={mem.id} className="p-2.5 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between gap-2 text-xs text-white/80">
                <span className="flex-1 truncate">{mem.text}</span>
                <button
                  onClick={() => handleDeleteMemoryItem(mem.id)}
                  className="p-1 hover:bg-red-500/20 text-white/40 hover:text-red-300 rounded-lg transition-colors"
                  title="Delete Memory"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Offline Knowledge Base Test */}
      <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-500/20 border border-teal-500/30 flex items-center justify-center text-teal-300">
            <BookOpen size={18} />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">Offline Knowledge System</h3>
            <p className="text-xs text-white/50">Local retrieval when no internet is available</p>
          </div>
        </div>

        <form onSubmit={handleTestOfflineKnowledge} className="flex gap-2">
          <input
            type="text"
            value={offlineQuery}
            onChange={(e) => setOfflineQuery(e.target.value)}
            placeholder="Search offline knowledge (e.g. 'gravity', 'android')..."
            className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-teal-500/50"
          />
          <button
            type="submit"
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-medium rounded-xl transition-all shrink-0"
          >
            Search
          </button>
        </form>

        {offlineResult && (
          <div className="p-3 rounded-xl bg-teal-500/10 border border-teal-500/20 text-xs text-teal-200 leading-relaxed">
            {offlineResult}
          </div>
        )}
      </div>

      {/* Google Gemini API Key Section */}
      <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-500/20 border border-violet-500/30 flex items-center justify-center text-violet-300">
              <Key size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Google Gemini API Key</h3>
              <p className="text-xs text-white/50">Powers online AI reasoning & live voice</p>
            </div>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1 font-mono">
            <ShieldCheck size={11} /> Connected
          </span>
        </div>

        <form onSubmit={handleSaveApiKey} className="flex flex-col gap-3">
          <label className="text-xs text-white/70">Custom Gemini API Key (Optional)</label>
          <div className="flex gap-2">
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="Paste custom AI Studio key..."
              className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-violet-500/50 font-mono"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white font-medium rounded-xl text-xs flex items-center gap-1 transition-all shrink-0"
            >
              {isSaved ? <Check size={14} className="text-emerald-300" /> : <RefreshCw size={14} />} Save
            </button>
          </div>
        </form>
      </div>

      {/* Local Phone Storage & Backup / Restore */}
      <div className="p-5 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-pink-500/20 border border-pink-500/30 flex items-center justify-center text-pink-300">
              <HardDrive size={18} />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-white">Local Storage & Backup</h3>
              <p className="text-xs text-white/50">Manage local data size, export & import</p>
            </div>
          </div>
          <span className="text-xs font-mono text-pink-300 bg-pink-500/10 px-2.5 py-1 rounded-lg border border-pink-500/20">
            {storageSize}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="p-3 rounded-xl bg-black/40 border border-white/5 flex flex-col gap-1">
            <span className="text-white/40">Chats</span>
            <span className="text-base font-semibold text-white">{messageCount}</span>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/5 flex flex-col gap-1">
            <span className="text-white/40">Notes</span>
            <span className="text-base font-semibold text-white">{notesCount}</span>
          </div>
          <div className="p-3 rounded-xl bg-black/40 border border-white/5 flex flex-col gap-1">
            <span className="text-white/40">Memories</span>
            <span className="text-base font-semibold text-white">{memories.length}</span>
          </div>
        </div>

        {importStatus && (
          <p className="text-xs text-emerald-400 font-medium">{importStatus}</p>
        )}

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            onClick={handleExportBackup}
            className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-all"
          >
            <Download size={14} /> Export JSON
          </button>

          <label className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white/80 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-all">
            <Upload size={14} /> Import JSON
            <input type="file" accept=".json" onChange={handleImportFileChange} className="hidden" />
          </label>
        </div>

        <button
          onClick={onClearAllData}
          className="w-full py-2.5 px-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-300 text-xs font-medium flex items-center justify-center gap-1.5 transition-all"
        >
          <Trash2 size={14} /> Clear All Device Memory
        </button>
      </div>
    </div>
  );
}

