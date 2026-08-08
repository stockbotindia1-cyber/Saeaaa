import React, { useState, useEffect } from "react";
import { Plus, Trash2, Copy, Check, FileText, Search } from "lucide-react";

export interface NoteItem {
  id: string;
  text: string;
  createdAt: string;
}

export default function NotesManager() {
  const [notes, setNotes] = useState<NoteItem[]>(() => {
    const saved = localStorage.getItem("zara_saved_notes");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved notes", e);
      }
    }
    return [
      {
        id: "1",
        text: "Meeting at 5 PM tomorrow with the team.",
        createdAt: new Date().toLocaleDateString(),
      },
    ];
  });

  const [newNoteText, setNewNoteText] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem("zara_saved_notes", JSON.stringify(notes));
  }, [notes]);

  const addNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;

    const newNote: NoteItem = {
      id: Date.now().toString(),
      text: newNoteText.trim(),
      createdAt: new Date().toLocaleDateString() + " " + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setNotes([newNote, ...notes]);
    setNewNoteText("");
  };

  const deleteNote = (id: string) => {
    setNotes(notes.filter((n) => n.id !== id));
  };

  const copyNote = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const filteredNotes = notes.filter((n) =>
    n.text.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full h-full p-6 overflow-y-auto flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-white flex items-center gap-2">
            <FileText size={20} className="text-amber-400" /> Phone Notes
          </h2>
          <p className="text-xs text-white/50">Stored safely on your phone's local storage</p>
        </div>
        <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
          {notes.length} saved
        </span>
      </div>

      {/* Add Note Form */}
      <form onSubmit={addNote} className="flex gap-2">
        <input
          type="text"
          value={newNoteText}
          onChange={(e) => setNewNoteText(e.target.value)}
          placeholder="Type a new note to save on phone..."
          className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-amber-500/50"
        />
        <button
          type="submit"
          disabled={!newNoteText.trim()}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-black font-semibold rounded-xl text-sm flex items-center gap-1 transition-all"
        >
          <Plus size={16} /> Add
        </button>
      </form>

      {/* Search Bar */}
      {notes.length > 0 && (
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-3 text-white/40" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full bg-black/40 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder:text-white/30 focus:outline-none focus:border-white/30"
          />
        </div>
      )}

      {/* Notes List */}
      <div className="flex flex-col gap-3">
        {filteredNotes.length === 0 ? (
          <div className="p-8 text-center text-white/40 text-sm border border-dashed border-white/10 rounded-2xl">
            {searchQuery ? "No matching notes found." : "No saved notes yet. Ask Zara to save a note!"}
          </div>
        ) : (
          filteredNotes.map((note) => (
            <div
              key={note.id}
              className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-col gap-2 hover:border-amber-500/30 transition-all"
            >
              <div className="flex justify-between items-start gap-2">
                <p className="text-sm text-white/90 whitespace-pre-wrap flex-1">{note.text}</p>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    onClick={() => copyNote(note.id, note.text)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-white/60 hover:text-white transition-colors"
                    title="Copy note"
                  >
                    {copiedId === note.id ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  </button>
                  <button
                    onClick={() => deleteNote(note.id)}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/60 hover:text-red-400 transition-colors"
                    title="Delete note"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <span className="text-[10px] text-white/40">{note.createdAt}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
