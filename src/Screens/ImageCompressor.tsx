// pages/ImageCompressor.tsx
import type { JSX } from "react/jsx-runtime";
import { useState, useMemo } from "react";
import {
  PhotoIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import { useImageCompressor, type ImageFormat, type CompressResult } from "../hooks/useImageCompressor";
import Breadcrumb from "../components/BreadCrumb";

type QueueStatus = "queued" | "live" | "done" | "failed";

interface QueueItem {
  file: File;
  status: QueueStatus;
  result?: CompressResult;
}

const RESIZE_OPTIONS: { label: string; maxWidth?: number; maxHeight?: number }[] = [
  { label: "Keep original dimensions" },
  { label: "Max 1920px (Landscape)", maxWidth: 1920, maxHeight: 1080 },
  { label: "Max 1280px (Landscape)", maxWidth: 1280, maxHeight: 720 },
  { label: "Max 800px", maxWidth: 800, maxHeight: 800 },
  { label: "Full HD Vertical", maxWidth: 1080, maxHeight: 1920 },
  { label: "HD Vertical", maxWidth: 720, maxHeight: 1280 },
];

function Dropzone({ onFiles }: { onFiles: (files: File[]) => void }): JSX.Element {
  return (
    <label className="flex flex-1 flex-col items-center gap-3 text-center p-10 rounded-xl border border-dashed border-border cursor-pointer">
      <input
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length) onFiles(files);
        }}
      />
      <div className="p-3 rounded-lg bg-bg-surface border border-border-soft w-fit">
        <PhotoIcon className="w-5 h-5 text-text-mid" />
      </div>
      <span className="text-md font-semibold text-text-hi font-body">Drop images to compress</span>
      <span className="text-sm text-text-low font-mono">
        JPG · PNG · WebP · AVIF — batch up to 50 files
      </span>
      <span className="mt-2 px-5 py-2 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90">
        Choose files
      </span>
    </label>
  );
}

function QueueRow({
  item,
  index,
  // currentIndex,
  total,
}: {
  item: QueueItem;
  index: number;
  currentIndex: number;
  total: number;
}): JSX.Element {
  const sizeText =
    item.status === "done" && item.result
      ? `${(item.result.originalSize / 1024 / 1024).toFixed(1)} MB → ${(item.result.outputSize / 1024).toFixed(0)} KB`
      : item.status === "failed"
      ? "failed"
      : item.status === "live"
      ? "compressing…"
      : "queued";

  return (
    <div className="flex items-center gap-3 py-3 border-b border-border-soft last:border-none">
      <div className="p-2 rounded-lg bg-bg-surface border border-border-soft">
        <PhotoIcon
          className={
            "w-4 h-4 " +
            (item.status === "done"
              ? "text-teal"
              : item.status === "live"
              ? "text-amber"
              : item.status === "failed"
              ? "text-red-400"
              : "text-text-low")
          }
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-text-hi truncate">{item.file.name}</div>
        <div className="text-xs font-mono text-text-low">{sizeText}</div>
      </div>
      <span
        className={
          "text-xs font-mono px-2.5 py-1 rounded-full whitespace-nowrap " +
          (item.status === "done"
            ? "bg-teal/10 text-teal"
            : item.status === "live"
            ? "bg-amber/10 text-amber"
            : item.status === "failed"
            ? "bg-red-400/10 text-red-400"
            : "bg-border text-text-low")
        }
      >
        {item.status === "live" ? `${index + 1} of ${total}` : item.status}
      </span>
    </div>
  );
}

function BatchQueue({ items, currentIndex, total }: { items: QueueItem[]; currentIndex: number; total: number }): JSX.Element {
  return (
    <div className="flex flex-1 flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
      <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-1">Batch queue</span>
      {items.length === 0 && (
        <span className="text-xs text-text-low font-mono py-3">No files added yet</span>
      )}
      {items.map((item, i) => (
        <QueueRow key={item.file.name + i} item={item} index={i} currentIndex={currentIndex} total={total} />
      ))}
    </div>
  );
}

function SqueezeGauge({ from, to }: { from: string; to: string | null }): JSX.Element {
  const bars = [70, 85, 60, 14, 18, 11];
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-bg-surface border border-border">
      <div className="flex flex-1 items-end gap-0.5 h-7">
        {bars.map((h, i) => (
          <div
            key={i}
            className={"flex-1 rounded-t-sm " + (i < 3 ? "bg-border" : "bg-primary")}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <div className="text-right font-mono text-xs whitespace-nowrap">
        <div className="text-text-low line-through">{from}</div>
        <div className="text-primary font-semibold mt-0.5">{to ?? "—"}</div>
      </div>
    </div>
  );
}

function Select({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
}): JSX.Element {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none w-full px-3 py-2 rounded-lg bg-bg-surface border border-border font-mono text-sm text-text-hi"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="w-3 h-3 text-text-low absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    </div>
  );
}

function FormatChips({
  active,
  onSelect,
}: {
  active: ImageFormat;
  onSelect: (f: ImageFormat) => void;
}): JSX.Element {
  const formats: { key: ImageFormat; label: string }[] = [
    { key: "webp", label: "WebP" },
    { key: "avif", label: "AVIF" },
    { key: "jpeg", label: "JPG" },
  ];
  return (
    <div className="flex gap-2">
      {formats.map((f) => (
        <button
          key={f.key}
          onClick={() => onSelect(f.key)}
          className={
            "flex-1 text-center py-1.5 rounded-lg border font-mono text-xs " +
            (f.key === active ? "bg-teal/10 border-teal/40 text-teal" : "border-border text-text-mid")
          }
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

function QualitySlider({ value, onChange }: { value: number; onChange: (v: number) => void }): JSX.Element {
  return (
    <div>
      <input
        type="range"
        min={1}
        max={100}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full appearance-none bg-transparent"
        style={{ accentColor: "rgb(var(--color-primary))" }}
      />
      <div className="relative h-1.5 rounded-full bg-border -mt-3 pointer-events-none">
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${value}%` }} />
      </div>
      <div className="flex justify-between text-[10px] font-mono text-text-low mt-1">
        <span>Small file</span>
        <span>Sharp</span>
      </div>
    </div>
  );
}

export default function ImageCompressorPage(): JSX.Element {
  const { compressBatch, compressing, currentFile, totalFiles } = useImageCompressor();

  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [format, setFormat] = useState<ImageFormat>("webp");
  const [quality, setQuality] = useState(78);
  const [resizeLabel, setResizeLabel] = useState(RESIZE_OPTIONS[0].label);
  const [error, setError] = useState<string | null>(null);

  const resizeOpt = RESIZE_OPTIONS.find((r) => r.label === resizeLabel) ?? RESIZE_OPTIONS[0];

  const totalOriginal = useMemo(
    () => queue.reduce((sum, q) => sum + q.file.size, 0),
    [queue]
  );
  const totalOutput = useMemo(
    () =>
      queue.reduce((sum, q) => (q.status === "done" && q.result ? sum + q.result.outputSize : sum), 0),
    [queue]
  );
  const anyDone = queue.some((q) => q.status === "done");

  function handleFiles(files: File[]) {
    setQueue((prev) => [...prev, ...files.map((file) => ({ file, status: "queued" as QueueStatus }))]);
  }

  async function handleCompressAll() {
    if (queue.length === 0) return;
    setError(null);

    const pending = queue.filter((q) => q.status === "queued" || q.status === "failed");
    setQueue((prev) =>
      prev.map((q) => (q.status === "queued" || q.status === "failed" ? { ...q, status: "live" } : q))
    );

    try {
      const results = await compressBatch(
        pending.map((q) => q.file),
        { format, quality, maxWidth: resizeOpt.maxWidth, maxHeight: resizeOpt.maxHeight }
      );

      setQueue((prev) => {
        const next = [...prev];
        let resultIdx = 0;
        for (let i = 0; i < next.length; i++) {
          if (next[i].status === "live") {
            const result = results[resultIdx++];
            next[i] = result
              ? { ...next[i], status: "done", result }
              : { ...next[i], status: "failed" };
          }
        }
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compression failed");
      setQueue((prev) => prev.map((q) => (q.status === "live" ? { ...q, status: "failed" } : q)));
    }
  }

  function handleDownloadAll() {
    queue.forEach((item) => {
      if (item.status !== "done" || !item.result) return;
      const url = URL.createObjectURL(item.result.blob);
      const a = document.createElement("a");
      a.href = url;
      const ext = format === "jpeg" ? "jpg" : format;
      a.download = item.file.name.replace(/\.\w+$/, `.${ext}`);
      a.click();
    });
  }

  return (
    <div className="w-full h-full overflow-y-scroll bg-bg-surface p-6">
      <Breadcrumb page="Image Compressor" />

      <div className="flex flex-col lg:flex-row gap-4 mt-4">
        <div className="flex flex-col flex-1 gap-4">
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <Dropzone onFiles={handleFiles} />
          </div>
          <BatchQueue items={queue} currentIndex={currentFile} total={totalFiles} />
        </div>

        <div className="flex flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border w-full lg:w-80">
          <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-3">
            Compression panel
          </span>

          <SqueezeGauge
            from={totalOriginal > 0 ? `${(totalOriginal / 1024 / 1024).toFixed(1)} MB` : "—"}
            to={anyDone ? `≈ ${(totalOutput / 1024).toFixed(0)} KB` : null}
          />

          <div className="flex flex-col gap-4 mt-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Output format</span>
              <FormatChips active={format} onSelect={setFormat} />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">
                Quality — <span className="text-primary font-mono">{quality}</span>
              </span>
              <QualitySlider value={quality} onChange={setQuality} />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Resize</span>
              <Select
                value={resizeLabel}
                options={RESIZE_OPTIONS.map((r) => r.label)}
                onChange={setResizeLabel}
              />
            </div>

            <button
              onClick={handleCompressAll}
              disabled={queue.length === 0 || compressing}
              className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {compressing ? `Compressing… ${currentFile} of ${totalFiles}` : "Compress all"}
            </button>

            {error && <span className="text-xs text-red-400 font-mono">{error}</span>}

            {anyDone && !compressing && (
              <button
                onClick={handleDownloadAll}
                className="text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20"
              >
                Download all
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}