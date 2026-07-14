// pages/PdfOptimizer.tsx
import type { JSX } from "react/jsx-runtime";
import { useState, useMemo } from "react";
import {
  DocumentArrowUpIcon,
  ChevronDownIcon,
  DocumentIcon,
} from "@heroicons/react/24/outline";
import { usePdfOptimizer } from "../hooks/usePDFOptimizer";
import { usePdfImageCompressor, type PdfDpiPreset } from "../hooks/usePdfImageCompressor";
import Breadcrumb from "../components/BreadCrumb";

type DpiChoice = 150 | 300 | "off";
type Status = "done" | "live";

interface RecentItem {
  name: string;
  meta: string;
  status: Status;
}

const INITIAL_RECENT: RecentItem[] = [
  { name: "annual_report.pdf", meta: "18.4 MB → 3.1 MB", status: "done" },
  { name: "scanned_notes.pdf", meta: "42.0 MB → 6.8 MB", status: "done" },
];



function Dropzone({
  onFile,
  fileName,
}: {
  onFile: (file: File) => void;
  fileName?: string;
}): JSX.Element {
  return (
    <label className="flex flex-1 flex-col items-center gap-3 text-center p-10 rounded-xl border border-dashed border-border cursor-pointer">
      <input
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
      <div className="p-3 rounded-lg bg-bg-surface border border-border-soft w-fit">
        <DocumentArrowUpIcon className="w-5 h-5 text-text-mid" />
      </div>
      <span className="text-md font-semibold text-text-hi font-body">
        {fileName ?? "Drop a PDF to optimize"}
      </span>
      <span className="text-sm text-text-low font-mono">
        Scans, reports, exports — up to 200 pages
      </span>
      <span className="mt-2 px-5 py-2 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90">
        Choose file
      </span>
    </label>
  );
}

function RecentRow({ item }: { item: RecentItem }): JSX.Element {
  return (
    <div className="flex items-center gap-3 py-3 border-b border-border-soft last:border-none">
      <div className="p-2 rounded-lg bg-bg-surface border border-border-soft">
        <DocumentIcon className={"w-4 h-4 " + (item.status === "done" ? "text-teal" : "text-amber")} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-text-hi truncate">{item.name}</div>
        <div className="text-xs font-mono text-text-low">{item.meta}</div>
      </div>
      <span
        className={
          "text-xs font-mono px-2.5 py-1 rounded-full whitespace-nowrap " +
          (item.status === "done" ? "bg-teal/10 text-teal" : "bg-amber/10 text-amber")
        }
      >
        {item.status === "done" ? "done" : "running"}
      </span>
    </div>
  );
}

function RecentlyOptimized({ items }: { items: RecentItem[] }): JSX.Element {
  return (
    <div className="flex flex-1 flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
      <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-1">
        Recently optimized
      </span>
      {items.length === 0 && (
        <span className="text-xs text-text-low font-mono py-3">No files optimized yet</span>
      )}
      {items.map((item) => (
        <RecentRow key={item.name} item={item} />
      ))}
    </div>
  );
}

function SqueezeGauge({ from, to }: { from: string; to: string | null }): JSX.Element {
  const bars = [95, 80, 88, 16, 12, 14];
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

function DpiChips({
  active,
  onSelect,
}: {
  active: DpiChoice;
  onSelect: (d: DpiChoice) => void;
}): JSX.Element {
  const options: { key: DpiChoice; label: string }[] = [
    { key: 150, label: "150 dpi" },
    { key: 300, label: "300 dpi" },
    { key: "off", label: "Off" },
  ];
  return (
    <div className="flex gap-2">
      {options.map((o) => (
        <button
          key={o.label}
          onClick={() => onSelect(o.key)}
          className={
            "flex-1 text-center py-1.5 rounded-lg border font-mono text-xs " +
            (o.key === active ? "bg-teal/10 border-teal/40 text-teal" : "border-border text-text-mid")
          }
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }): JSX.Element {
  return (
    <button
      onClick={onClick}
      className={
        "w-9 h-5 rounded-full relative transition-colors flex-shrink-0 " +
        (on ? "bg-primary/15 border border-primary/40" : "bg-border border border-border")
      }
    >
      <span
        className={
          "absolute top-0.5 w-4 h-4 rounded-full transition-all " +
          (on ? "left-4 bg-primary" : "left-0.5 bg-text-mid")
        }
      />
    </button>
  );
}

export default function PdfOptimizerPage(): JSX.Element {
  const metaOptimizer = usePdfOptimizer();
  const imageCompressor = usePdfImageCompressor();

  const [file, setFile] = useState<File | null>(null);
  const [dpi, setDpi] = useState<DpiChoice>(150);
  const [compressionLevel, setCompressionLevel] = useState("Aggressive");
  const [flattenForms, setFlattenForms] = useState(true);
  const [stripMetadata, setStripMetadata] = useState(true);
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>(INITIAL_RECENT);
  const [error, setError] = useState<string | null>(null);

  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);

  const isProcessing = metaOptimizer.optimizing || imageCompressor.compressing;
  const progress = dpi === "off" ? metaOptimizer.progress : imageCompressor.progress;

  // Aggressive/Balanced/Minimal only affects jpegQuality on the rasterized-page
  // path (dpi !== "off") — the metadata-only path has no image work to tune.
  const JPEG_QUALITY_MAP: Record<string, number> = {
    Aggressive: 0.6,
    Balanced: 0.72,
    Minimal: 0.85,
  };

  async function handleOptimize() {
    if (!file) return;
    setError(null);
    setOutputBlob(null);

    setRecent((prev) => [{ name: file.name, meta: "estimating…", status: "live" }, ...prev]);

    try {
      const blob =
        dpi === "off"
          ? await metaOptimizer.optimize(file, { stripMetadata, flattenForms })
          : await imageCompressor.compress(
              file,
              dpi as PdfDpiPreset,
              JPEG_QUALITY_MAP[compressionLevel] ?? 0.72,
              stripMetadata,
              flattenForms
            );

      if (!blob) throw new Error("Optimization returned no output");
      setOutputBlob(blob);

      setRecent((prev) =>
        prev.map((item) =>
          item.name === file.name && item.status === "live"
            ? {
                name: item.name,
                meta: `${(file.size / 1024 / 1024).toFixed(1)} MB → ${(blob.size / 1024 / 1024).toFixed(1)} MB`,
                status: "done",
              }
            : item
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Optimization failed");
      setRecent((prev) => prev.filter((item) => !(item.name === file.name && item.status === "live")));
    }
  }

  return (
    <div className="w-full h-full overflow-y-scroll bg-bg-surface p-6">
      <Breadcrumb page="Pdf Optimizer"/>

      <div className="flex flex-col lg:flex-row gap-4 mt-4">
        <div className="flex flex-col flex-1 gap-4">
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <Dropzone onFile={setFile} fileName={file?.name} />
          </div>
          <RecentlyOptimized items={recent} />
        </div>

        <div className="flex flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border w-full lg:w-80">
          <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-3">
            Optimization panel
          </span>

          <SqueezeGauge
            from={file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : "—"}
            to={outputBlob ? `≈ ${(outputBlob.size / 1024 / 1024).toFixed(1)} MB` : null}
          />

          <div className="flex flex-col gap-4 mt-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Image downsampling</span>
              <DpiChips active={dpi} onSelect={setDpi} />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">
                Compression level
                {dpi === "off" && (
                  <span className="text-text-low"> (no effect — metadata-only mode)</span>
                )}
              </span>
              <Select
                value={compressionLevel}
                options={["Aggressive", "Balanced", "Minimal"]}
                onChange={setCompressionLevel}
              />
            </div>

            <div className="flex flex-col gap-3">
              <span className="text-xs text-text-mid">Options</span>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-hi">Flatten form fields</span>
                <Toggle on={flattenForms} onClick={() => setFlattenForms((v) => !v)} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-text-hi">Strip metadata</span>
                <Toggle on={stripMetadata} onClick={() => setStripMetadata((v) => !v)} />
              </div>
            </div>

            <button
              onClick={handleOptimize}
              disabled={!file || isProcessing}
              className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {isProcessing ? `Optimizing… ${progress}%` : "Optimize PDF"}
            </button>

            {error && <span className="text-xs text-red-400 font-mono">{error}</span>}

            {outputUrl && (
              <a
                href={outputUrl}
                download={`${file?.name.replace(/\.pdf$/i, "")}_optimized.pdf`}
                className="text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20"
              >
                Download result
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}