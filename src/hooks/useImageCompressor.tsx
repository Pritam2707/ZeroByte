// hooks/useImageCompressor.ts
import { useState, useCallback } from "react";
import { decode as decodeJpeg } from "@jsquash/jpeg";
import { decode as decodePng } from "@jsquash/png";
import { encode as encodeJpeg } from "@jsquash/jpeg";
import { encode as encodeWebp } from "@jsquash/webp";
import { encode as encodeAvif } from "@jsquash/avif";
import resize from "@jsquash/resize";
import { useProjectHistory } from "./useProjectHistory";

export type ImageFormat = "jpeg" | "webp" | "avif";

export interface CompressOptions {
  format: ImageFormat;
  quality: number;        // 0–100, matches your quality slider
  maxWidth?: number;       // omit to keep original dimensions
  maxHeight?: number;
}

export interface CompressResult {
  blob: Blob;
  originalSize: number;
  outputSize: number;
  width: number;
  height: number;
}

interface UseImageCompressorResult {
  compressing: boolean;
  progress: number;       // per-file, since batches are common here
  currentFile: number;
  totalFiles: number;
  error: Error | null;
  compressOne: (file: File, opts: CompressOptions) => Promise<CompressResult | null>;
  compressBatch: (files: File[], opts: CompressOptions) => Promise<CompressResult[]>;
}

async function decodeImage(file: File): Promise<ImageData> {
  const buffer = await file.arrayBuffer();
  if (file.type === "image/png") return decodePng(buffer);
  if (file.type === "image/jpeg" || file.type === "image/jpg") return decodeJpeg(buffer);

  // Fallback for formats jsquash doesn't decode natively (e.g. existing WebP/AVIF input)
  const bitmap = await createImageBitmap(file);
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0);
  return ctx.getImageData(0, 0, bitmap.width, bitmap.height);
}

async function encodeImage(imageData: ImageData, opts: CompressOptions): Promise<Uint8Array> {
  switch (opts.format) {
    case "jpeg":
      return new Uint8Array(await encodeJpeg(imageData, { quality: opts.quality }));
    case "webp":
      return new Uint8Array(await encodeWebp(imageData, { quality: opts.quality }));
    case "avif":
      return new Uint8Array(await encodeAvif(imageData, { quality: opts.quality }));
  }
}

export function useImageCompressor(): UseImageCompressorResult {
  const { addEntry } = useProjectHistory();
  const [compressing, setCompressing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentFile, setCurrentFile] = useState(0);
  const [totalFiles, setTotalFiles] = useState(0);
  const [error, setError] = useState<Error | null>(null);

  const compressOne = useCallback(
    async (file: File, opts: CompressOptions, isBatchContext = false): Promise<CompressResult | null> => {
      try {
        let imageData = await decodeImage(file);

        if (opts.maxWidth || opts.maxHeight) {
          const ratio = Math.min(
            (opts.maxWidth ?? imageData.width) / imageData.width,
            (opts.maxHeight ?? imageData.height) / imageData.height,
            1 // never upscale
          );
          if (ratio < 1) {
            imageData = await resize(imageData, {
              width: Math.round(imageData.width * ratio),
              height: Math.round(imageData.height * ratio),
            });
          }
        }

        const encoded = await encodeImage(imageData, opts);
        const mime = opts.format === "jpeg" ? "image/jpeg" : opts.format === "webp" ? "image/webp" : "image/avif";
        const blob = new Blob([encoded.buffer as ArrayBuffer], { type: mime });

        // Trigger history update only if handled standalone (otherwise batch writes inside its own loop context)
        if (!isBatchContext) {
          void addEntry({
            id: crypto.randomUUID(),
            name: file.name,
            tool: "image",
            originalSize: file.size,
            outputSize: blob.size,
            createdAt: Date.now(),
            status: "done"
          });
        }

        return {
          blob,
          originalSize: file.size,
          outputSize: blob.size,
          width: imageData.width,
          height: imageData.height,
        };
      } catch (err) {
        const structuralError = err instanceof Error ? err : new Error(String(err));
        if (!isBatchContext) {
          setError(structuralError);
          void addEntry({
            id: crypto.randomUUID(),
            name: file.name,
            tool: "image",
            originalSize: file.size,
            outputSize: null,
            createdAt: Date.now(),
            status: "failed"
          });
        }
        return null;
      }
    },
    [addEntry]
  );

  const compressBatch = useCallback(
    async (files: File[], opts: CompressOptions): Promise<CompressResult[]> => {
      setCompressing(true);
      setError(null);
      setTotalFiles(files.length);
      setCurrentFile(0);
      setProgress(0);

      const results: CompressResult[] = [];
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const result = await compressOne(file, opts, true);
        
        if (result) {
          results.push(result);
          void addEntry({
            id: crypto.randomUUID(),
            name: file.name,
            tool: "image",
            originalSize: file.size,
            outputSize: result.outputSize,
            createdAt: Date.now(),
            status: "done"
          });
        } else {
          void addEntry({
            id: crypto.randomUUID(),
            name: file.name,
            tool: "image",
            originalSize: file.size,
            outputSize: null,
            createdAt: Date.now(),
            status: "failed"
          });
        }

        setCurrentFile(i + 1);
        setProgress(Math.round(((i + 1) / files.length) * 100));
      }

      setCompressing(false);
      return results;
    },
    [compressOne, addEntry]
  );

  return { compressing, progress, currentFile, totalFiles, error, compressOne, compressBatch };
}