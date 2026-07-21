// hooks/useSettings.ts
import { useState, useEffect, useCallback } from "react";
import { type AppSettings, DEFAULT_SETTINGS } from "../types/settings.type";

const STORAGE_KEY = "zerobyte:settings:v1";
const SYNC_EVENT_NAME = "zerobyte:settings:sync";

function loadSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;

    const parsed = JSON.parse(raw);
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

  useEffect(() => {
    function syncState() {
      const fresh = loadSettings();
      setSettings({ ...fresh });
    }

    function onStorage(e: StorageEvent) {
      if (e.key === STORAGE_KEY) syncState();
    }

    window.addEventListener("storage", onStorage);
    window.addEventListener(SYNC_EVENT_NAME, syncState); 
    
    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener(SYNC_EVENT_NAME, syncState);
    };
  }, []);

  const persistAndNotify = useCallback((nextSettings: AppSettings) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSettings));
      window.dispatchEvent(new Event(SYNC_EVENT_NAME));
    } catch (e) {
    }
  }, []);

  const updateGeneral = useCallback((patch: Partial<AppSettings["general"]>) => {
    setSettings((s) => {
      const next = { ...s, general: { ...s.general, ...patch } };
      persistAndNotify(next);
      return next;
    });
  }, [persistAndNotify]);

  const updateFFmpeg = useCallback((patch: Partial<AppSettings["ffmpeg"]>) => {
    setSettings((s) => {
      const next = { ...s, ffmpeg: { ...s.ffmpeg, ...patch } };
      persistAndNotify(next);
      return next;
    });
  }, [persistAndNotify]);

  const updateImage = useCallback((patch: Partial<AppSettings["image"]>) => {
    setSettings((s) => {
      const next = { ...s, image: { ...s.image, ...patch } };
      persistAndNotify(next);
      return next;
    });
  }, [persistAndNotify]);

  const updatePdf = useCallback((patch: Partial<AppSettings["pdf"]>) => {
    setSettings((s) => {
      const next = { ...s, pdf: { ...s.pdf, ...patch } };
      persistAndNotify(next);
      return next;
    });
  }, [persistAndNotify]);

  const resetAll = useCallback(() => {
    const next = DEFAULT_SETTINGS;
    setSettings(next);
    persistAndNotify(next);
  }, [persistAndNotify]);

  return { settings, updateGeneral, updateFFmpeg, updateImage, updatePdf, resetAll };
}