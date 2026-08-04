"use client";

/**
 * Desktop-only journey rail now (the mobile block used to render two
 * hardcoded fake chat bubbles standing in for the real conversation — that
 * job now belongs to ChatLearning, which renders on both breakpoints).
 * The rail's step labels/positions are decorative chrome, unchanged here —
 * out of scope for this pass (AI Teacher wiring only).
 */
export default function LearningModes() {
  return (
    <>
      <div className="px-margin-desktop hidden md:block py-8 journey-line">
        <div className="relative z-10 flex justify-between max-w-4xl mx-auto">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/20 border-4 border-background">
              <span className="material-symbols-outlined text-[20px]">check</span>
            </div>
            <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">Introduction</span>
          </div>
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-[0_0_20px_rgba(192,193,255,0.4)] border-4 border-background">
              <span className="text-xs font-bold">01</span>
            </div>
            <span className="text-[10px] font-bold text-primary uppercase tracking-widest">Newton&apos;s 1st</span>
          </div>
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center border-4 border-background">
              <span className="text-xs font-bold">02</span>
            </div>
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">2nd Law</span>
          </div>
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center border-4 border-background">
              <span className="text-xs font-bold">03</span>
            </div>
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Practice</span>
          </div>
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-surface-container-high text-on-surface-variant flex items-center justify-center border-4 border-background">
              <span className="material-symbols-outlined text-[18px]">quiz</span>
            </div>
            <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-widest">Quiz</span>
          </div>
        </div>
      </div>
    </>
  );
}
