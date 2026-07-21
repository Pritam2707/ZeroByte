// utils/logger.ts

// Timestamps + scoped prefixes make console output scannable when several
// hooks are logging at once (engine load, transcode, history writes, etc).
// This is intentionally just a thin wrapper around console.* — no external
// logging service, no network calls, nothing that could itself fail on a
// flaky deployment.

function timestamp(): string {
  return new Date().toISOString().split("T")[1].replace("Z", "");
}

export function createLogger(scope: string) {
  const prefix = `[${scope}]`;

  return {
    info: (...args: unknown[]) => console.log(`%c${timestamp()} ${prefix}`, "color:#34D8C4", ...args),
    warn: (...args: unknown[]) => console.warn(`${timestamp()} ${prefix}`, ...args),
    error: (...args: unknown[]) => console.error(`${timestamp()} ${prefix}`, ...args),
    group: (label: string, fn: () => void) => {
      console.groupCollapsed(`%c${timestamp()} ${prefix} ${label}`, "color:#FF6A3D");
      try {
        fn();
      } finally {
        console.groupEnd();
      }
    },
  };
}

export interface EnvironmentSnapshot {
  href: string;
  protocol: string;
  isSecureContext: boolean;
  crossOriginIsolated: boolean | "unsupported";
  hasSharedArrayBuffer: boolean;
  hasRandomUUID: boolean;
  hardwareConcurrency: number;
  userAgent: string;
  deviceMemory: number | "unknown"; // Chrome-only, not universally available
}

export function getEnvironmentSnapshot(): EnvironmentSnapshot {
  return {
    href: typeof window !== "undefined" ? window.location.href : "n/a",
    protocol: typeof window !== "undefined" ? window.location.protocol : "n/a",
    isSecureContext: typeof window !== "undefined" ? window.isSecureContext : false,
    crossOriginIsolated:
      typeof window !== "undefined" && "crossOriginIsolated" in window
        ? window.crossOriginIsolated
        : "unsupported",
    hasSharedArrayBuffer: typeof SharedArrayBuffer !== "undefined",
    hasRandomUUID: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function",
    hardwareConcurrency: typeof navigator !== "undefined" ? navigator.hardwareConcurrency ?? 0 : 0,
    userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "n/a",
    deviceMemory: typeof navigator !== "undefined" && "deviceMemory" in navigator
      ? (navigator as any).deviceMemory
      : "unknown",
  };
}

// Groups an error's raw text into a rough category — not perfectly reliable
// (string-matching on error messages always risks drifting from the actual
// library's wording across versions), but useful as a first-pass hint rather
// than making someone read raw ffmpeg/browser errors cold.
export function categorizeError(message: string): { label: string; hint: string } {
  const m = message.toLowerCase();

  if (m.includes("sharedarraybuffer") || m.includes("crossoriginisolated")) {
    return {
      label: "Cross-origin isolation issue",
      hint: "This host likely isn't sending COOP/COEP headers, or something is stripping them in transit. The engine should auto-fallback to single-thread mode — if it's still failing, the fallback path itself may be the one erroring.",
    };
  }
  if (m.includes("fetch") || m.includes("networkerror") || m.includes("failed to fetch")) {
    return {
      label: "CDN / network fetch failure",
      hint: "The ffmpeg core files couldn't be downloaded from jsdelivr on this host. Try self-hosting the core files under your own domain instead of relying on the CDN.",
    };
  }
  if (m.includes("randomuuid") || m.includes("crypto.randomuuid is not a function")) {
    return {
      label: "Insecure context",
      hint: "crypto.randomUUID() requires HTTPS or localhost. If this is showing on a deployed site, the site itself may not actually be served over HTTPS, or a proxy in front of it is altering the protocol.",
    };
  }
  if (m.includes("memory access out of bounds")) {
    return {
      label: "Shared-memory ceiling hit (multithreaded core)",
      hint: "The multithreaded ffmpeg core uses SharedArrayBuffer-backed memory, which has a FIXED maximum size set at load time and cannot grow — unlike the single-thread core. Large or high-resolution source files can exceed that ceiling during decode, even if the output is downscaled. The engine should auto-retry in single-thread mode; if this message persists after that retry, the file itself is too large even for the single-thread core's memory limit.",
    };
  }
  if (m.includes("out of memory") || m.includes("allocate memory")) {
    return {
      label: "WASM memory limit",
      hint: "The encode ran out of allocatable WebAssembly memory — common on mobile devices, or with very large source files even in single-thread mode.",
    };
  }
  if (m.includes("securitypolicyviolation") || m.includes("content security policy") || m.includes("csp")) {
    return {
      label: "CSP blocking a worker or wasm resource",
      hint: "Check Firebase Hosting's response headers for a Content-Security-Policy that might be blocking worker-src or wasm-unsafe-eval.",
    };
  }

  return {
    label: "Unclassified error",
    hint: "No known pattern matched — check the raw message and the environment snapshot below for clues.",
  };
}