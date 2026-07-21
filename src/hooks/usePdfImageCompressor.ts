// hooks/usePdfImageCompressor.ts
import { useState, useCallback } from "react";
import { PDFDocument } from "pdf-lib";
import * as pdfjsLib from "pdfjs-dist";
import { useProjectHistory } from "./useProjectHistory";
import { useSettings } from "./useSettings";

pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;

export type PdfDpiPreset = 150 | 300;

interface UsePdfImageCompressorResult {
  compressing: boolean;
  progress: number;
  currentPage: number;
  totalPages: number;
  rasterizedCount: number; 
  copiedCount: number;      
  error: Error | null;
  originalSize: number | null;
  outputSize: number | null;
  compress: (
    file: File,
    dpi: PdfDpiPreset,
    jpegQuality?: number,
    stripMetadata?: boolean,
    flattenForms?: boolean
  ) => Promise<Blob | null>;
}

// Global baseline maps matching quality configuration tokens to precise compression coefficients
const QUALITY_MAP = {
  low: 0.50,
  balanced: 0.72,
  high: 0.88,
};

export function usePdfImageCompressor(): UsePdfImageCompressorResult {
  const { addEntry } = useProjectHistory();
  const { settings } = useSettings(); // 👈 Hooked global app settings state

  const [compressing, setCompressing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [rasterizedCount, setRasterizedCount] = useState(0);
  const [copiedCount, setCopiedCount] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [outputSize, setOutputSize] = useState<number | null>(null);

  const compress = useCallback(
    async (
      file: File,
      dpi: PdfDpiPreset,
      jpegQuality?:number,
      stripMetadata?: boolean,
      flattenForms = true 
    ): Promise<Blob | null> => {
      setCompressing(true);
      setError(null);
      setProgress(0);
      setCurrentPage(0);
      setRasterizedCount(0);
      setCopiedCount(0);
      setOriginalSize(file.size);
      setOutputSize(null);

      try {
        const appDefaultQualityToken = settings.general?.defaultQuality || "balanced";
        const computedQuality = jpegQuality ?? QUALITY_MAP[appDefaultQualityToken];

        const textItemThreshold = settings.pdf?.rasterizeThreshold ?? 8;

        const shouldStripMetadata = stripMetadata ?? !(settings.image?.preserveMetadata ?? false);

        const sourceBytes = await file.arrayBuffer();

        const pdfjsDoc = await pdfjsLib.getDocument({ data: sourceBytes.slice(0) }).promise;
        const sourceLibDoc = await PDFDocument.load(sourceBytes.slice(0));

        if (flattenForms || settings.pdf?.compressImages) {
          try {
            sourceLibDoc.getForm().flatten();
          } catch {
       
          }
        }

        const outDoc = await PDFDocument.create();
        if (shouldStripMetadata) {
          outDoc.setTitle("");
          outDoc.setAuthor("");
          outDoc.setSubject("");
          outDoc.setProducer("");
          outDoc.setCreator("");
        }

        const pageCount = pdfjsDoc.numPages;
        setTotalPages(pageCount);

        const scale = dpi / 72;
        let rasterized = 0;
        let copied = 0;

        for (let i = 1; i <= pageCount; i++) {
          const pdfjsPage = await pdfjsDoc.getPage(i);
          const textContent = await pdfjsPage.getTextContent();
          
          const isTextPage = textContent.items.length > textItemThreshold;

          if (isTextPage) {
            const [copiedPage] = await outDoc.copyPages(sourceLibDoc, [i - 1]);
            outDoc.addPage(copiedPage);
            copied++;
          } else {
            const viewport = pdfjsPage.getViewport({ scale });
            const canvas = document.createElement("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            const ctx = canvas.getContext("2d");
            if (!ctx) throw new Error("Canvas 2D context unavailable");

            await pdfjsPage.render({ canvasContext: ctx, viewport, canvas }).promise;

            const jpegBlob: Blob = await new Promise((resolve, reject) => {
              canvas.toBlob(
                (b) => (b ? resolve(b) : reject(new Error("Canvas toBlob failed"))),
                "image/jpeg",
                computedQuality
              );
            });
            const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
            const embeddedImg = await outDoc.embedJpg(jpegBytes);

            const originalViewport = pdfjsPage.getViewport({ scale: 1 });
            const outPage = outDoc.addPage([originalViewport.width, originalViewport.height]);
            outPage.drawImage(embeddedImg, {
              x: 0,
              y: 0,
              width: originalViewport.width,
              height: originalViewport.height,
            });

            canvas.width = 0;
            canvas.height = 0;
            rasterized++;
          }

          setCurrentPage(i);
          setProgress(Math.round((i / pageCount) * 100));
        }

        setRasterizedCount(rasterized);
        setCopiedCount(copied);

        const outBytes = await outDoc.save({ useObjectStreams: true });
        const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: "application/pdf" });
        setOutputSize(blob.size);

        void addEntry({
          id: crypto.randomUUID(),
          name: file.name,
          tool: "pdf",
          originalSize: file.size,
          outputSize: blob.size,
          createdAt: Date.now(),
          status: "done"
        });

        return blob;
      } catch (err) {
        const e = err instanceof Error ? err : new Error(String(err));
        setError(e);

        void addEntry({
          id: crypto.randomUUID(),
          name: file.name,
          tool: "pdf",
          originalSize: file.size,
          outputSize: null,
          createdAt: Date.now(),
          status: "failed"
        });

        return null;
      } finally {
        setCompressing(false);
      }
    },
    [addEntry, settings]
  );

  return {
    compressing,
    progress,
    currentPage,
    totalPages,
    rasterizedCount,
    copiedCount,
    error,
    originalSize,
    outputSize,
    compress,
  };
}