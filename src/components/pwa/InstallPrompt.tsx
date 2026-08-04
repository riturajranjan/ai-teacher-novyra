"use client";

import { useEffect, useState } from "react";

const DISMISS_KEY = "novyra:pwa-install-dismissed";
const DISMISS_COOLDOWN_MS = 14 * 24 * 60 * 60 * 1000;

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function readDismissedRecently(): boolean {
  const stored = window.localStorage.getItem(DISMISS_KEY);
  if (!stored) return false;
  const dismissedAt = Date.parse(stored);
  if (Number.isNaN(dismissedAt)) return false;
  return Date.now() - dismissedAt < DISMISS_COOLDOWN_MS;
}

/**
 * Covers the full Phase 2 install experience: native Chrome/Edge/Android
 * prompt, iOS Safari's manual "Add to Home Screen" guidance (iOS never
 * fires beforeinstallprompt), installed-app detection, and a
 * localStorage-remembered dismissal so the banner never nags. The
 * isIOS/isStandalone-on-mount pattern below matches this Next.js version's
 * own PWA guide example — client/server hydration requires deferring this
 * detection to an effect rather than computing it during render.
 */
export default function InstallPrompt() {
  const [isIOS, setIsIOS] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [dismissed, setDismissed] = useState(true);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- client-only platform detection on mount; matches Next.js's own PWA guide InstallPrompt example, no SSR-safe alternative without navigator/matchMedia
    setIsIOS(/iPad|iPhone|iPod/.test(navigator.userAgent));
    setIsStandalone(
      window.matchMedia("(display-mode: standalone)").matches ||
        (navigator as { standalone?: boolean }).standalone === true,
    );
    setDismissed(readDismissedRecently());
  }, []);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleDismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, new Date().toISOString());
    setDismissed(true);
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
  };

  if (isStandalone || dismissed) return null;
  if (!isIOS && !deferredPrompt) return null;

  return (
    <div className="fixed top-4 inset-x-4 z-[1000] mx-auto max-w-md glass-panel premium-border rounded-2xl p-4 flex items-start gap-3">
      <span className="material-symbols-outlined text-primary text-[24px] shrink-0">install_mobile</span>
      <div className="flex-1 min-w-0">
        <p className="text-label-md font-bold">Install Novyra Academy</p>
        {isIOS ? (
          <p className="text-[11px] text-on-surface-variant mt-1">
            Tap the Share icon <span aria-hidden>⎋</span> then &quot;Add to Home Screen&quot;.
          </p>
        ) : (
          <p className="text-[11px] text-on-surface-variant mt-1">
            Install the app for a faster, full-screen experience.
          </p>
        )}
        {!isIOS && (
          <button
            onClick={() => void handleInstall()}
            className="mt-3 bg-primary text-on-primary px-4 py-1.5 rounded-lg text-label-md font-bold hover:brightness-110 transition-all"
          >
            Install
          </button>
        )}
      </div>
      <button
        onClick={handleDismiss}
        aria-label="Dismiss install prompt"
        className="text-on-surface-variant hover:text-on-surface transition-colors shrink-0"
      >
        <span className="material-symbols-outlined text-[20px]">close</span>
      </button>
    </div>
  );
}
