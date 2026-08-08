import React, { useState, useEffect, useRef, useCallback } from "react";
import { Mic, MicOff, Loader2, Volume2, VolumeX, Keyboard, Send, Trash2, Sparkles, Smartphone, Search, FileText, Youtube, Chrome, Shield, MessageSquare, Download, ExternalLink, X, Check, Wifi, WifiOff } from "lucide-react";
import { getZaraResponse, getZaraAudio, resetZaraSession } from "./services/geminiService";
import { processCommand } from "./services/commandService";
import { LiveSessionManager } from "./services/liveService";
import Visualizer from "./components/Visualizer";
import PermissionModal from "./components/PermissionModal";
import PhoneNavBar, { PhoneTab } from "./components/PhoneNavBar";
import PhoneAppsGrid from "./components/PhoneAppsGrid";
import NotesManager from "./components/NotesManager";
import SettingsView from "./components/SettingsView";
import ChatHistoryView from "./components/ChatHistoryView";
import { playPCM } from "./utils/audioUtils";
import { motion, AnimatePresence } from "motion/react";

type AppState = "idle" | "listening" | "processing" | "speaking";

interface ChatMessage {
  id: string;
  sender: "user" | "zara" | "zoya";
  text: string;
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<PhoneTab>("assistant");
  const [appState, setAppState] = useState<AppState>("idle");
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== "undefined" ? !navigator.onLine : false);

  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const saved = localStorage.getItem("zara_chat_history") || localStorage.getItem("zoya_chat_history");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse chat history", e);
      }
    }
    return [];
  });

  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
    localStorage.setItem("zara_chat_history", JSON.stringify(messages));
  }, [messages]);

  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (liveSessionRef.current) {
      liveSessionRef.current.isMuted = isMuted;
    }
  }, [isMuted]);

  const [showTextInput, setShowTextInput] = useState(false);
  const [textInput, setTextInput] = useState("");
  const [showPermissionModal, setShowPermissionModal] = useState(false);
  const [showApkModal, setShowApkModal] = useState(false);
  const [isSessionActive, setIsSessionActive] = useState(false);

  const liveSessionRef = useRef<LiveSessionManager | null>(null);

  const handleTextCommand = useCallback(async (finalTranscript: string) => {
    if (!finalTranscript.trim()) {
      setAppState("idle");
      return;
    }

    // Switch back to assistant tab if typing from elsewhere
    setActiveTab("assistant");

    // If live session is active, route through liveSessionRef
    if (isSessionActive && liveSessionRef.current) {
      liveSessionRef.current.sendText(finalTranscript);
      return;
    }

    setMessages((prev) => [...prev, { id: Date.now().toString(), sender: "user", text: finalTranscript }]);
    setAppState("processing");

    // 1. Check for browser & phone commands
    const commandResult = processCommand(finalTranscript);

    // Save note to local storage if present
    if (commandResult.noteText) {
      const savedStr = localStorage.getItem("zara_saved_notes");
      let currentNotes = [];
      if (savedStr) {
        try {
          currentNotes = JSON.parse(savedStr);
        } catch (e) {}
      }
      const newNote = {
        id: Date.now().toString(),
        text: commandResult.noteText,
        createdAt: new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      localStorage.setItem("zara_saved_notes", JSON.stringify([newNote, ...currentNotes]));
    }

    let responseText = "";

    if (commandResult.isBrowserAction) {
      responseText = commandResult.action;
      setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "zara", text: responseText }]);
      
      if (!isMuted) {
        setAppState("speaking");
        const audioBase64 = await getZaraAudio(responseText);
        await playPCM(audioBase64, responseText);
      }

      setAppState("idle");

      if (commandResult.url) {
        setTimeout(() => {
          window.open(commandResult.url, "_blank");
        }, 1200);
      }
    } else {
      // 2. General Chit-Chat via Gemini AI API
      responseText = await getZaraResponse(finalTranscript, messagesRef.current);
      setMessages((prev) => [...prev, { id: Date.now().toString() + "-z", sender: "zara", text: responseText }]);
      
      if (!isMuted) {
        setAppState("speaking");
        const audioBase64 = await getZaraAudio(responseText);
        await playPCM(audioBase64, responseText);
      }
      setAppState("idle");
    }
  }, [isMuted, isSessionActive]);

  useEffect(() => {
    return () => {
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
      }
    };
  }, []);

  const toggleListening = async () => {
    if (isSessionActive) {
      setIsSessionActive(false);
      if (liveSessionRef.current) {
        liveSessionRef.current.stop();
        liveSessionRef.current = null;
      }
      setAppState("idle");
      resetZaraSession();
    } else {
      try {
        setIsSessionActive(true);
        setActiveTab("assistant");
        resetZaraSession();
        
        const session = new LiveSessionManager();
        session.isMuted = isMuted;
        liveSessionRef.current = session;
        
        session.onStateChange = (state) => {
          setAppState(state);
        };
        
        session.onMessage = (sender, text) => {
          setMessages((prev) => [...prev, { id: Date.now().toString() + "-" + sender, sender, text }]);
        };
        
        session.onCommand = (url) => {
          setTimeout(() => {
            window.open(url, "_blank");
          }, 1000);
        };

        await session.start();
      } catch (e) {
        console.error("Failed to start session", e);
        setShowPermissionModal(true);
        setIsSessionActive(false);
        setAppState("idle");
      }
    }
  };

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textInput.trim()) return;
    
    handleTextCommand(textInput);
    setTextInput("");
    setShowTextInput(false);
  };

  const clearChatHistory = () => {
    if (confirm("Clear all chat history from phone?")) {
      setMessages([]);
      localStorage.removeItem("zara_chat_history");
      resetZaraSession();
    }
  };

  const clearAllPhoneData = () => {
    if (confirm("Are you sure you want to clear all data on this phone app (chats, saved notes, settings)?")) {
      localStorage.clear();
      setMessages([]);
      resetZaraSession();
      alert("Phone memory cleared successfully.");
      window.location.reload();
    }
  };

  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : null;

  return (
    <div className="h-[100dvh] w-screen bg-[#07070a] text-white flex items-center justify-center font-sans overflow-hidden p-0 sm:p-4 selection:bg-violet-500/30">
      {showPermissionModal && (
        <PermissionModal onClose={() => setShowPermissionModal(false)} />
      )}

      {/* Smartphone Hardware Frame */}
      <div className="w-full h-full sm:max-w-[430px] sm:h-[94dvh] sm:max-h-[880px] bg-[#0c0c14] sm:rounded-[48px] sm:border-[8px] sm:border-[#222232] sm:shadow-[0_30px_90px_rgba(0,0,0,0.9)] flex flex-col relative overflow-hidden border-box">
        
        {/* Dynamic Island / Speaker Notch (Desktop View) */}
        <div className="hidden sm:flex absolute top-2.5 left-1/2 -translate-x-1/2 w-28 h-4 bg-black rounded-full items-center justify-center z-40 border border-white/10 shadow-inner">
          <div className="w-3 h-3 rounded-full bg-slate-900 border border-white/20 mr-2" />
          <div className="w-8 h-1 rounded-full bg-slate-800" />
        </div>

        {/* App Top Header Bar */}
        <header className="px-5 py-3 flex items-center justify-between border-b border-white/5 bg-black/40 backdrop-blur-md z-30 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-violet-600 via-pink-500 to-amber-400 flex items-center justify-center font-bold text-xs text-white shadow-lg shadow-violet-500/20">
              Z
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-wide flex items-center gap-1.5 text-white">
                Zara AI
              </h1>
              <p className="text-[10px] text-emerald-400/90 flex items-center gap-1 font-mono">
                {isOffline ? (
                  <span className="text-amber-400 flex items-center gap-1 font-semibold">
                    <WifiOff size={10} /> Offline Mode
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-emerald-400">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Created by PK
                  </span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {/* Direct APK Download Button */}
            <a
              href="/Zara_AI_v2.5_debug.apk"
              download="Zara_AI_v2.5_debug.apk"
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 text-xs font-medium transition-all"
              title="Download Android APK File"
            >
              <Download size={13} />
              <span>APK</span>
            </a>

            {/* Right Corner Conversation History Button */}
            <button
              onClick={() => setActiveTab(activeTab === "chat" ? "assistant" : "chat")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all ${
                activeTab === "chat"
                  ? "bg-violet-600 border-violet-400 text-white"
                  : "bg-white/5 border-white/10 text-violet-300 hover:bg-white/10"
              }`}
              title="Conversation History"
            >
              <MessageSquare size={15} />
              <span>{activeTab === "chat" ? "Back" : "History"}</span>
            </button>
          </div>
        </header>

        {/* Phone Viewport Content Container */}
        <main className="flex-1 w-full h-full relative overflow-hidden bg-gradient-to-b from-[#0e0e18] via-[#090910] to-[#050508]">
          
          {/* TAB 1: ASSISTANT (Voice & Visualizer Screen) */}
          {activeTab === "assistant" && (
            <div className="w-full h-full flex flex-col items-center justify-between p-4 relative overflow-hidden">
              
              {/* Status Header Overlay */}
              <div className="w-full flex items-center justify-between z-10 pt-2 px-2">
                <div className="h-6">
                  <AnimatePresence>
                    {appState === "processing" && (
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -10 }}
                        className="flex items-center gap-1.5 text-cyan-300 text-xs font-medium"
                      >
                        <Loader2 size={14} className="animate-spin" />
                        Zara is processing...
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="h-6">
                  <AnimatePresence>
                    {appState === "listening" && (
                      <motion.div
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 10 }}
                        className="flex items-center gap-1.5 text-violet-300 text-xs font-medium"
                      >
                        <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse" />
                        Listening...
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              {/* Center Voice Visualizer & Zara Name */}
              <div className="relative w-full flex-1 flex flex-col items-center justify-center gap-4">
                <Visualizer state={appState} />
                <div className="text-center">
                  <h2 className="text-2xl font-bold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-violet-300 via-pink-300 to-amber-200">
                    Zara
                  </h2>
                  <p className="text-xs text-white/40 mt-1 font-mono">
                    {isSessionActive
                      ? appState === "listening"
                        ? "Listening to your voice..."
                        : appState === "processing"
                        ? "Understanding command..."
                        : appState === "speaking"
                        ? "Zara is speaking..."
                        : "Voice Assistant Active"
                      : "Tap button to start Zara"}
                  </p>
                </div>
              </div>

              {/* Subtitle / Latest Response Card */}
              <div className="w-full z-20 mb-4 min-h-[60px] flex items-center justify-center px-1">
                <AnimatePresence mode="wait">
                  {lastMessage ? (
                    <motion.div
                      key={lastMessage.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="w-full p-3.5 rounded-2xl bg-black/70 border border-white/10 backdrop-blur-md shadow-xl text-center"
                    >
                      <p className="text-[10px] uppercase tracking-wider text-white/40 mb-1 font-semibold flex items-center justify-center gap-1">
                        {lastMessage.sender === "user" ? (
                          <span>Creator</span>
                        ) : (
                          <span className="text-pink-400 flex items-center gap-1">
                            <Sparkles size={11} /> Zara
                          </span>
                        )}
                      </p>
                      <p className="text-xs sm:text-sm text-white/90 leading-relaxed font-sans line-clamp-3">
                        "{lastMessage.text}"
                      </p>
                    </motion.div>
                  ) : (
                    <div className="text-center text-white/30 text-xs italic">
                      Ask Zara commands like "YouTube kholo" or "Google par search करो"
                    </div>
                  )}
                </AnimatePresence>
              </div>

              {/* Text Input Drawer */}
              <AnimatePresence>
                {showTextInput && (
                  <motion.form
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 15 }}
                    onSubmit={handleTextSubmit}
                    className="w-full flex items-center gap-2 bg-black/80 border border-white/15 rounded-2xl p-1.5 pl-4 backdrop-blur-md z-30 mb-3"
                  >
                    <input
                      type="text"
                      value={textInput}
                      onChange={(e) => setTextInput(e.target.value)}
                      placeholder="Type command (e.g. YouTube kholo)..."
                      className="flex-1 bg-transparent border-none outline-none text-white placeholder:text-white/30 text-xs"
                      autoFocus
                    />
                    <button
                      type="submit"
                      disabled={!textInput.trim()}
                      className="p-2 rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 transition-colors text-white"
                    >
                      <Send size={14} />
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>

              {/* Main Simple Interface: Power ON/OFF Button */}
              <div className="flex items-center justify-center gap-4 z-30 shrink-0 py-2">
                <button
                  onClick={toggleListening}
                  className={`
                    flex items-center gap-3 px-10 py-4 rounded-full font-bold text-sm tracking-wider transition-all duration-300 shadow-2xl active:scale-95
                    ${
                      isSessionActive
                        ? "bg-red-500/20 text-red-300 border border-red-500/50 hover:bg-red-500/30 shadow-red-900/40"
                        : "bg-gradient-to-r from-violet-600 via-pink-600 to-amber-500 text-white hover:scale-105 shadow-violet-900/50"
                    }
                  `}
                >
                  {isSessionActive ? (
                    <>
                      <MicOff size={20} className="text-red-400" />
                      <span>OFF</span>
                    </>
                  ) : (
                    <>
                      <Mic size={20} className="text-white" />
                      <span>ON</span>
                    </>
                  )}
                </button>
              </div>

            </div>
          )}

          {/* TAB 2: CHATS HISTORY */}
          {activeTab === "chat" && (
            <ChatHistoryView
              messages={messages}
              onClearHistory={clearChatHistory}
            />
          )}

          {/* TAB 3: APPS LAUNCHER GRID */}
          {activeTab === "apps" && (
            <PhoneAppsGrid
              onLaunchApp={(cmd) => handleTextCommand(cmd)}
            />
          )}

          {/* TAB 4: NOTES MANAGER */}
          {activeTab === "notes" && (
            <NotesManager />
          )}

          {/* TAB 5: PHONE SETTINGS */}
          {activeTab === "settings" && (
            <SettingsView
              onClearAllData={clearAllPhoneData}
              messageCount={messages.length}
            />
          )}

        </main>

        {/* Bottom Smartphone Navigation Bar */}
        <PhoneNavBar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          isSessionActive={isSessionActive}
        />

        {/* Phone Gesture Home Bar Indicator */}
        <div className="w-full bg-black py-1 flex items-center justify-center z-40 shrink-0">
          <div className="w-28 h-1 bg-white/20 rounded-full" />
        </div>

        {/* APK Download & Android Installation Modal */}
        <AnimatePresence>
          {showApkModal && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-black/80 backdrop-blur-md flex items-end sm:items-center justify-center p-4"
            >
              <motion.div
                initial={{ y: 50, scale: 0.95 }}
                animate={{ y: 0, scale: 1 }}
                exit={{ y: 50, scale: 0.95 }}
                className="w-full max-w-sm bg-[#12121e] border border-white/15 rounded-3xl p-5 text-white shadow-2xl relative overflow-hidden"
              >
                <button
                  onClick={() => setShowApkModal(false)}
                  className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white"
                >
                  <X size={18} />
                </button>

                <div className="flex items-center gap-3 mb-4">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30">
                    <Smartphone size={24} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white">Zara Android App / APK</h3>
                    <p className="text-xs text-emerald-400 font-mono">Mobile App Setup</p>
                  </div>
                </div>

                <div className="space-y-3.5 mb-5 text-xs text-white/80">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-200">
                    <p className="font-semibold text-emerald-300 flex items-center gap-1.5 mb-1">
                      <Check size={15} /> 1-Tap Direct Android App Install (Recommended)
                    </p>
                    <p className="text-[11px] text-emerald-200/80 leading-relaxed">
                      1. Open this app link in Chrome on your Android mobile device.<br />
                      2. Tap the Chrome menu <strong>(⋮)</strong> and select <strong>"Install app"</strong> or <strong>"Add to Home screen"</strong>.<br />
                      3. Zara will instantly install on your phone as a native Android app!
                    </p>
                  </div>

                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10 text-white/80 space-y-2.5">
                    <p className="font-semibold text-white flex items-center gap-1.5">
                      <Download size={14} className="text-emerald-400" /> Direct APK File Package (v2.5)
                    </p>
                    <p className="text-[11px] text-white/60 leading-relaxed">
                      Download the generated debug APK file directly onto your Android phone:
                    </p>
                    <a
                      href="/Zara_AI_v2.5_debug.apk"
                      download="Zara_AI_v2.5_debug.apk"
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors w-full justify-center shadow-lg shadow-emerald-600/30"
                    >
                      <Download size={14} /> Download Zara_AI_v2.5_debug.apk
                    </a>
                  </div>
                </div>

                <button
                  onClick={() => setShowApkModal(false)}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs transition-colors"
                >
                  Got It
                </button>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
