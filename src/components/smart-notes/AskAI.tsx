"use client";

import React from "react";

interface AskAIProps {
  value: string;
  onChange: (value: string) => void;
}

/** Real search over the user's own notes (content, lesson, chapter, subject) — client-side filtering, no per-keystroke request. */
const AskAI = ({ value, onChange }: AskAIProps) => {
  return (
    <div className="relative w-full">
      <div className="absolute inset-y-0 left-6 flex items-center pointer-events-none">
        <span className="material-symbols-outlined text-primary">search</span>
      </div>
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full bg-surface-container-low border border-white/10 rounded-full pl-16 pr-6 py-5 text-lg text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all shadow-xl"
        placeholder="Search your notes by title, subject, or content…"
        type="text"
      />
      {value && (
        <div className="absolute inset-y-0 right-4 flex items-center">
          <button
            type="button"
            onClick={() => onChange("")}
            aria-label="Clear search"
            className="bg-surface-variant/50 hover:bg-surface-variant p-2 rounded-lg text-on-surface-variant transition-all"
          >
            <span className="material-symbols-outlined text-[24px]">close</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default AskAI;
