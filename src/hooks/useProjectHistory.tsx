// useProjectHistory.ts
import { useState, useEffect, useCallback, useMemo } from "react";
import { get, set, del } from "idb-keyval";

export interface ProjectEntry {
  id: string;
  name: string;
  tool: "transcode" | "video-cutter" | "video-to-mp3" | "mp3-cutter" | "image" | "pdf";
  originalSize: number;
  outputSize: number | null;
  createdAt: number;
  status: "done" | "running" | "failed";
}

const HISTORY_KEY = "pixelconvert:history:v1";

export function useProjectHistory() {
  const [history, setHistory] = useState<ProjectEntry[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    get<ProjectEntry[]>(HISTORY_KEY).then((stored) => {
      setHistory(stored ?? []);
      setLoaded(true);
    });
  }, []);

  const addEntry = useCallback(async (entry: ProjectEntry) => {
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 500); // cap so it can't grow forever
      void set(HISTORY_KEY, next);
      return next;
    });
  }, []);

  const clearHistory = useCallback(async () => {
    setHistory([]);
    await del(HISTORY_KEY);
  }, []);

  // -------- Computed Metrics & Aggregates --------
  const stats = useMemo(() => {
    // Only compile stats for files that successfully finished processing
    const successfulEntries = history.filter(
      (entry) => entry.status === "done" && entry.outputSize !== null
    );

    let totalSpaceSaved = 0;
    let totalOriginalSizeForRatio = 0;

    successfulEntries.forEach((entry) => {
      const saved = entry.originalSize - (entry.outputSize ?? 0);
      // Even if a file grew slightly or changed containers, don't accumulate negative space saved
      if (saved > 0) {
        totalSpaceSaved += saved;
      }
      totalOriginalSizeForRatio += entry.originalSize;
    });

    // Calculate total average compression ratio: (Total Saved / Total Original) * 100
    const avgCompressionPct =
      totalOriginalSizeForRatio > 0
        ? Math.round((totalSpaceSaved / totalOriginalSizeForRatio) * 100)
        : 0;

    return {
      totalProcessed: successfulEntries.length,
      totalSpaceSaved, // unit value in bytes (format at UI layer as needed)
      avgCompressionPct,
    };
  }, [history]);

  return {
    history,
    loaded,
    addEntry,
    clearHistory,
    totalProcessed: stats.totalProcessed,
    totalSpaceSaved: stats.totalSpaceSaved,
    avgCompressionPct: stats.avgCompressionPct,
  };
}