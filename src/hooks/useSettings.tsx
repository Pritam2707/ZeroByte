// useSettings.ts
import { useState, useEffect, useCallback } from "react";
import { type AppSettings, DEFAULT_SETTINGS } from "../types/settings.type";

const STORAGE_KEY = "zerobyte:settings:v1";

function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS; // SSR safety

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;

    const parsed = JSON.parse(raw);
    // shallow-merge with defaults so new settings fields added in later app
    // versions don't crash on an older stored blob missing those keys
    return {
      general: { ...DEFAULT_SETTINGS.general, ...parsed.general },
      ffmpeg: { ...DEFAULT_SETTINGS.ffmpeg, ...parsed.ffmpeg },
      image: { ...DEFAULT_SETTINGS.image, ...parsed.image },
      pdf: { ...DEFAULT_SETTINGS.pdf, ...parsed.pdf },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface UseSettingsResult {
  settings: AppSettings;
  updateGeneral: (patch: Partial<AppSettings["general"]>) => void;
  updateFFmpeg: (patch: Partial<AppSettings["ffmpeg"]>) => void;
  updateImage: (patch: Partial<AppSettings["image"]>) => void;
  updatePdf: (patch: Partial<AppSettings["pdf"]>) => void;
  resetAll: () => void;
}

export function useSettings(): UseSettingsResult {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  // persist on every change
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // storage full or blocked (private browsing) — fail silently, in-memory state still works
    }
  }, [settings]);

  // keep in sync across tabs — e.g. user opens two PixelConvert tabs and changes quality in one
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY) setSettings(loadSettings());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const updateGeneral = useCallback(
    (patch: Partial<AppSettings["general"]>) =>
      setSettings((s) => ({ ...s, general: { ...s.general, ...patch } })),
    []
  );
  const updateFFmpeg = useCallback(
    (patch: Partial<AppSettings["ffmpeg"]>) =>
      setSettings((s) => ({ ...s, ffmpeg: { ...s.ffmpeg, ...patch } })),
    []
  );
  const updateImage = useCallback(
    (patch: Partial<AppSettings["image"]>) =>
      setSettings((s) => ({ ...s, image: { ...s.image, ...patch } })),
    []
  );
  const updatePdf = useCallback(
    (patch: Partial<AppSettings["pdf"]>) =>
      setSettings((s) => ({ ...s, pdf: { ...s.pdf, ...patch } })),
    []
  );
  const resetAll = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  return { settings, updateGeneral, updateFFmpeg, updateImage, updatePdf, resetAll };
}