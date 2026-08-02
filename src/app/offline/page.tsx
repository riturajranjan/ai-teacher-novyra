"use client";

/**
 * Precached by public/sw.js at install time and served as the navigation
 * fallback when a request fails while offline. No props, no data fetching —
 * safe to cache and safe to show to anyone regardless of auth state.
 */
export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="glass-panel premium-border rounded-2xl p-8 text-center max-w-md">
        <span className="material-symbols-outlined text-primary text-[48px] mb-4 inline-block">wifi_off</span>
        <h2 className="text-headline-md font-bold mb-2">You&apos;re offline</h2>
        <p className="text-on-surface-variant text-body-md mb-6">
          This page isn&apos;t available without a connection. Check your network and try again.
        </p>
        <button
          onClick={() => window.location.reload()}
          className="bg-primary text-on-primary px-5 py-2.5 rounded-xl font-bold hover:brightness-110 transition-all"
        >
          Retry
        </button>
      </div>
    </div>
  );
}
