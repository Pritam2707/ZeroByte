// types/settings.type.ts

export interface AppSettings {
  general: {
    theme: "dark" | "oled" | "system";
    defaultQuality: "low" | "balanced" | "high";
    keepOriginals: boolean;
    autoClearCache: boolean;
    saveLocation: "downloads" | "ask";
    analyticsEnabled: boolean;
    hapticsEnabled: boolean; // 👈 Track global mobile vibrations
  };
  ffmpeg: {
    threads: number;
    autoMutePreview: boolean; // 👈 Dynamic media player profile selector
  };
  image: {
    fallbackFormat: "jpg" | "png" | "webp";
    preserveMetadata: boolean;
  };
  pdf: {
    rasterizeThreshold: number;
    compressImages: boolean;
  };
}

export const DEFAULT_SETTINGS: AppSettings = {
  general: {
    theme: "dark",
    defaultQuality: "balanced",
    keepOriginals: true,
    autoClearCache: true,
    saveLocation: "downloads",
    analyticsEnabled: false,
    hapticsEnabled: true,
  },
  ffmpeg: {
    threads: 2,
    autoMutePreview: true,
  },
  image: {
    fallbackFormat: "webp",
    preserveMetadata: false,
  },
  pdf: {
    rasterizeThreshold: 15,
    compressImages: true,
  },
};