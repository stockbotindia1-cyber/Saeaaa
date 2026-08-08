import React, { useState } from "react";
import { MessageSquare, Sparkles, Trash2, Copy, Check, Search, User } from "lucide-react";

interface ChatMessage {
  id: string;
  sender: "user" | "zara" | "zoya";
  text: string;
}

interface ChatHistoryViewProps {
  messages: ChatMessage[];
  onClearHistory: () => void;
}

export default function ChatHistoryView({ messages, onClearHistory }: ChatHistoryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredMessages = messages.filter((m) =>
    m.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full h-full p-6 overflow-y-auto flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <MessageSquare size={20} className="text-violet-400" /> Phone Chat History
          </h2>
          <p className="text-xs text-white/50">All conversation logs saved locally on phone</p>
        </div>

        {messages.length > 0 && (
          <button
            onClick={onClearHistory}
            className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition-colors"
            title="Clear Chat History"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      {/* Search Messages */}
      {messages.length > 0 && (
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-3 text-white/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversation..."
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/30"
          />
        </div>
      )}

      {/* Messages List */}
      <div className="flex flex-col gap-3">
        {filteredMessages.length === 0 ? (
          <div className="p-8 text-center text-white/40 text-sm border border-dashed border-white/10 rounded-2xl">
            {searchQuery ? "No matching messages." : "No conversation history on phone yet. Talk to Zara!"}
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isUser = msg.sender === "user";
            return (
              <div
                key={msg.id}
                className={`p-3.5 rounded-2xl border flex flex-col gap-1.5 transition-all ${
                  isUser
                    ? "bg-violet-900/20 border-violet-500/30 ml-6"
                    : "bg-white/5 border-white/10 mr-6"
                }`}
              >
                <div className="flex justify-between items-center">
                  <span className={`text-[11px] font-semibold flex items-center gap-1 ${isUser ? "text-violet-300" : "text-pink-400"}`}>
                    {isUser ? (
                      <>
                        <User size={12} /> Creator
                      </>
                    ) : (
                      <>
                        <Sparkles size={12} /> Zara
                      </>
                    )}
                  </span>
                  <button
                    onClick={() => copyText(msg.id, msg.text)}
                    className="p-1 rounded bg-white/5 hover:bg-white/10 text-white/40 hover:text-white transition-colors"
                    title="Copy message"
                  >
                    {copiedId === msg.id ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                  </button>
                </div>
                <p className="text-xs md:text-sm text-white/90 leading-relaxed font-sans whitespace-pre-wrap">
                  {msg.text}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
