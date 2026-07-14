// usePdfOptimizer.ts
import { useState, useCallback } from "react";
import { PDFDocument } from "pdf-lib";

export interface PdfOptimizeOptions {
  stripMetadata?: boolean;
  flattenForms?: boolean;
}

interface UsePdfOptimizerResult {
  optimizing: boolean;
  progress: number; // coarse — pipeline-stage markers, not real byte progress
  error: Error | null;
  originalSize: number | null;
  outputSize: number | null;
  optimize: (file: File, options?: PdfOptimizeOptions) => Promise<Blob | null>;
}

export function usePdfOptimizer(): UsePdfOptimizerResult {
  const [optimizing, setOptimizing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<Error | null>(null);
  const [originalSize, setOriginalSize] = useState<number | null>(null);
  const [outputSize, setOutputSize] = useState<number | null>(null);

  const optimize = useCallback(
    async (file: File, options: PdfOptimizeOptions = {}): Promise<Blob | null> => {
      const { stripMetadata = true, flattenForms = true } = options;

      setOptimizing(true);
      setError(null);
      setProgress(0);
      setOriginalSize(file.size);
      setOutputSize(null);

      try {
        const bytes = await file.arrayBuffer();
        setProgress(20);

        const pdfDoc = await PDFDocument.load(bytes, {
          updateMetadata: false,
        });
        setProgress(45);

        if (stripMetadata) {
          pdfDoc.setTitle("");
          pdfDoc.setAuthor("");
          pdfDoc.setSubject("");
          pdfDoc.setKeywords([]);
          pdfDoc.setProducer("");
          pdfDoc.setCreator("");
        }
        setProgress(60);

        if (flattenForms) {
          try {
            const form = pdfDoc.getForm();
            form.flatten();
          } catch {
            // no form fields present — safe to ignore
          }
        }
        setProgress(80);

        const outBytes = await pdfDoc.save({
          useObjectStreams: true, // main real compression lever pdf-lib has
          addDefaultPage: false,
        });
        setProgress(100);

        const blob = new Blob([outBytes.buffer as ArrayBuffer], { type: "application/pdf" });
        setOutputSize(blob.size);
        return blob;
      } catch (err) {
        const e = err instanceof Error ? err : new Error(String(err));
        setError(e);
        return null;
      } finally {
        setOptimizing(false);
      }
    },
    []
  );

  return { optimizing, progress, error, originalSize, outputSize, optimize };
}