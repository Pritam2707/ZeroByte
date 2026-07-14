// settings.types.ts
export interface FFmpegSettings {
  multiThreaded: boolean;
  defaultCodec: "av1" | "vp9" | "h264";
  defaultQuality: "low" | "balanced" | "high";
}

export interface ImageSettings {
  defaultFormat: "webp" | "avif" | "jpeg";
  defaultQuality: number; // 0–100
}

export interface PdfSettings {
  defaultDpi: 150 | 300;
  stripMetadata: boolean;
  flattenForms: boolean;
}

export interface GeneralSettings {
  autoClearCache: boolean;
  saveLocation: "downloads" | "prompt";
  analyticsEnabled: boolean;
}

export interface AppSettings {
  general: GeneralSettings;
  ffmpeg: FFmpegSettings;
  image: ImageSettings;
  pdf: PdfSettings;
}

export const DEFAULT_SETTINGS: AppSettings = {
  general: {
    autoClearCache: true,
    saveLocation: "downloads",
    analyticsEnabled: false,
  },
  ffmpeg: {
    multiThreaded: true,
    defaultCodec: "av1",
    defaultQuality: "balanced",
  },
  image: {
    defaultFormat: "webp",
    defaultQuality: 78,
  },
  pdf: {
    defaultDpi: 150,
    stripMetadata: true,
    flattenForms: true,
  },
};