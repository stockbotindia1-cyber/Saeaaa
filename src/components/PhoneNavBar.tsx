import React from "react";
import { Mic, MessageSquare, Grid, FileText, Settings } from "lucide-react";

export type PhoneTab = "assistant" | "chat" | "apps" | "notes" | "settings";

interface PhoneNavBarProps {
  activeTab: PhoneTab;
  setActiveTab: (tab: PhoneTab) => void;
  isSessionActive: boolean;
}

export default function PhoneNavBar({ activeTab, setActiveTab, isSessionActive }: PhoneNavBarProps) {
  const tabs: { id: PhoneTab; label: string; icon: any; badge?: boolean }[] = [
    { id: "assistant", label: "Zara Voice", icon: Mic, badge: isSessionActive },
    { id: "chat", label: "Chat History", icon: MessageSquare },
  ];

  return (
    <nav className="w-full bg-black/90 backdrop-blur-xl border-t border-white/10 px-6 py-2.5 flex items-center justify-around z-30 shrink-0 select-none">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = activeTab === tab.id;

        return (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as PhoneTab)}
            className={`flex items-center gap-2 px-5 py-2 rounded-full transition-all duration-200 relative ${
              isActive
                ? "text-white font-semibold bg-violet-600/30 border border-violet-500/50 shadow-lg shadow-violet-900/30"
                : "text-white/50 hover:text-white/80"
            }`}
          >
            <div className="relative flex items-center">
              <Icon size={18} className={isActive ? "text-violet-300" : ""} />
              {tab.badge && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              )}
            </div>
            <span className="text-xs font-sans tracking-tight">
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
