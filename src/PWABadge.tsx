// components/PWABadge.tsx
import type { JSX } from "react/jsx-runtime";
import { useRegisterSW } from "virtual:pwa-register/react";
import { 
  CloudArrowDownIcon, 
  ArrowPathIcon, 
  XMarkIcon 
} from "@heroicons/react/24/outline";

function PWABadge(): JSX.Element | null {
  // Check for updates every hour
  const period = 60 * 60 * 1000;

  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(swUrl, r) {
      if (period <= 0) return;
      if (r?.active?.state === "activated") {
        registerPeriodicSync(period, swUrl, r);
      } else if (r?.installing) {
        r.installing.addEventListener("statechange", (e) => {
          const sw = e.target as ServiceWorker;
          if (sw.state === "activated")
            registerPeriodicSync(period, swUrl, r);
        });
      }
    },
  });

  function close() {
    setOfflineReady(false);
    setNeedRefresh(false);
  }

  // If nothing requires explicit interaction, keep the layout footprint entirely flat
  if (!offlineReady && !needRefresh) return null;

  return (
    <div 
      className="fixed bottom-4 right-4 z-[9999] max-w-sm w-full animate-fade-in-up px-4 sm:px-0"
      role="alert" 
      aria-labelledby="toast-message"
    >
      <div className="flex flex-col gap-3 p-4 rounded-xl bg-bg-elevated border border-border/80 shadow-2xl backdrop-blur-md">
        
        {/* Toast Headline & Copy Blocks */}
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-lg border shrink-0 ${
            offlineReady ? "bg-teal/10 border-teal/30 text-teal" : "bg-primary/10 border-primary/30 text-primary"
          }`}>
            {offlineReady ? (
              <CloudArrowDownIcon className="w-5 h-5" />
            ) : (
              <ArrowPathIcon className="w-5 h-5 animate-spin-slow" />
            )}
          </div>
          
          <div className="flex-1 min-w-0 pt-0.5">
            <span 
              id="toast-message" 
              className="text-sm font-semibold text-text-hi font-body block leading-snug"
            >
              {offlineReady ? "App ready to work offline" : "New application engine core update ready!"}
            </span>
            <p className="text-xs text-text-low font-body mt-1 leading-relaxed">
              {offlineReady 
                ? "ZeroByte engine dependencies are now cached. You can convert files completely without an internet connection."
                : "A faster version of local WebAssembly libraries is available. Click reload to refresh cleanly."}
            </p>
          </div>

          {/* Dismiss Icon Trigger */}
          <button
            type="button"
            onClick={close}
            className="text-text-low hover:text-text-mid transition-colors p-0.5 rounded-lg hover:bg-bg-surface border border-transparent hover:border-border/40"
          >
            <XMarkIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Interactive Action Buttons */}
        {needRefresh && (
          <div className="flex gap-2 justify-end pt-1 border-t border-border/20">
            <button
              type="button"
              onClick={close}
              className="px-3 py-1.5 font-mono text-xs text-text-mid hover:text-text-hi rounded-lg transition-colors border border-transparent hover:border-border/60"
            >
              Later
            </button>
            <button
              type="button"
              onClick={() => updateServiceWorker(true)}
              className="px-4 py-1.5 font-mono text-xs font-semibold bg-primary text-black rounded-lg hover:bg-primary/90 transition-colors shadow-md"
            >
              Reload & Sync
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default PWABadge;

function registerPeriodicSync(period: number, swUrl: string, r: ServiceWorkerRegistration) {
  if (period <= 0) return;

  setInterval(async () => {
    if ("onLine" in navigator && !navigator.onLine) return;

    try {
      const resp = await fetch(swUrl, {
        cache: "no-store",
        headers: {
          "cache": "no-store",
          "cache-control": "no-cache",
        },
      });

      if (resp?.status === 200) {
        await r.update();
      }
    } catch {
      // Offline network sync fails gracefully
    }
  }, period);
}