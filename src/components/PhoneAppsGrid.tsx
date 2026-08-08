import React from "react";
import { Youtube, Chrome, Calculator, Clock, Calendar, FileText, MapPin, MessageCircle, Music, Settings, Search, Camera, Folder } from "lucide-react";

interface PhoneAppsGridProps {
  onLaunchApp: (commandText: string) => void;
}

export default function PhoneAppsGrid({ onLaunchApp }: PhoneAppsGridProps) {
  const apps = [
    {
      id: "youtube",
      name: "YouTube",
      icon: Youtube,
      bgColor: "bg-red-500/20 border-red-500/40 text-red-400",
      command: "Zara YouTube kholo",
    },
    {
      id: "chrome",
      name: "Chrome",
      icon: Chrome,
      bgColor: "bg-blue-500/20 border-blue-500/40 text-blue-400",
      command: "Zara Chrome kholo",
    },
    {
      id: "google",
      name: "Google Search",
      icon: Search,
      bgColor: "bg-amber-500/20 border-amber-500/40 text-amber-400",
      command: "Zara Google par search karo",
    },
    {
      id: "calculator",
      name: "Calculator",
      icon: Calculator,
      bgColor: "bg-emerald-500/20 border-emerald-500/40 text-emerald-400",
      command: "Zara Calculator kholo",
    },
    {
      id: "clock",
      name: "Clock",
      icon: Clock,
      bgColor: "bg-purple-500/20 border-purple-500/40 text-purple-400",
      command: "Zara Clock kholo",
    },
    {
      id: "calendar",
      name: "Calendar",
      icon: Calendar,
      bgColor: "bg-indigo-500/20 border-indigo-500/40 text-indigo-400",
      command: "Zara Calendar kholo",
    },
    {
      id: "notes",
      name: "Notes App",
      icon: FileText,
      bgColor: "bg-yellow-500/20 border-yellow-500/40 text-yellow-400",
      command: "Zara Notes kholo",
    },
    {
      id: "maps",
      name: "Maps",
      icon: MapPin,
      bgColor: "bg-green-500/20 border-green-500/40 text-green-400",
      command: "Zara Google Maps kholo",
    },
    {
      id: "whatsapp",
      name: "WhatsApp",
      icon: MessageCircle,
      bgColor: "bg-emerald-600/20 border-emerald-500/40 text-emerald-300",
      command: "Zara WhatsApp kholo",
    },
    {
      id: "spotify",
      name: "Spotify Music",
      icon: Music,
      bgColor: "bg-teal-500/20 border-teal-500/40 text-teal-300",
      command: "Zara Spotify par music search karo",
    },
    {
      id: "settings",
      name: "Settings",
      icon: Settings,
      bgColor: "bg-slate-500/20 border-slate-500/40 text-slate-300",
      command: "Zara Settings kholo",
    },
    {
      id: "camera",
      name: "Camera",
      icon: Camera,
      bgColor: "bg-pink-500/20 border-pink-500/40 text-pink-400",
      command: "Zara Camera kholo",
    },
  ];

  return (
    <div className="w-full h-full p-6 overflow-y-auto flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-white tracking-wide">Phone Apps</h2>
        <p className="text-xs text-white/50">Tap any app to ask Zara to open or interact with it</p>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-4">
        {apps.map((app) => {
          const Icon = app.icon;
          return (
            <button
              key={app.id}
              onClick={() => onLaunchApp(app.command)}
              className="flex flex-col items-center gap-2 p-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all hover:scale-105 active:scale-95 group"
            >
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${app.bgColor} shadow-lg shadow-black/40 group-hover:rotate-3 transition-transform`}>
                <Icon size={24} />
              </div>
              <span className="text-xs font-medium text-white/80 group-hover:text-white text-center tracking-tight">
                {app.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
