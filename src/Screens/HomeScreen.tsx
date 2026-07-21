import type { JSX } from "react/jsx-runtime";
import Greeting from "../components/Greeting";
import { 
  DocumentArrowDownIcon, 
  MusicalNoteIcon, 
  PhotoIcon, 
  ScissorsIcon, 
  SpeakerWaveIcon, 
  VideoCameraIcon,
  CheckCircleIcon,
  XCircleIcon,
  ArrowPathIcon
} from "@heroicons/react/24/outline";
import { Link } from "react-router";
import { useProjectHistory } from "../hooks/useProjectHistory";

// Helper to format raw bytes into human-readable strings
function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

interface CardPropsOne {
  largeText: string;
  smallText: string;
  loading?: boolean;
}

const CardTypeOne = ({ largeText, smallText, loading }: CardPropsOne): JSX.Element => {
  return (
    <div className="flex flex-1 flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border min-w-[120px]">
      {loading ? (
        <div className="h-8 w-16 bg-bg-surface animate-pulse rounded mb-1" />
      ) : (
        <span className="text-md md:text-3xl font-bold text-text-hi font-display">{largeText}</span>
      )}
      <span className="text-sm text-text-mid font-body">{smallText}</span>
    </div>
  );
};

interface CardPropsTwo {
  largeText: string;
  smallText: string;
  icon: React.ComponentType<{ className?: string }>;
  iconClassName?: string;
}

const CardTypeTwo = ({ largeText, smallText, icon: Icon, iconClassName }: CardPropsTwo): JSX.Element => {
  const linkTarget = "/" + largeText.replace(/\s+/g, "").toLocaleLowerCase();
  
  return (
    <Link 
      className="flex flex-1 items-center justify-between p-4 rounded-xl bg-bg-elevated outline-1 outline-border gap-4 hover:bg-bg-surface/50 transition-colors"
      to={linkTarget}
    >
      <div className="flex flex-col">
        <div className="p-2 rounded-lg bg-bg-surface border border-border-soft mb-2 w-fit">
          <Icon className={"w-6 h-6 " + iconClassName} />
        </div>
        <span className="text-md font-bold text-text-hi font-display">{largeText}</span>
        <span className="text-sm text-text-mid font-body mt-1">{smallText}</span>
      </div>
    </Link>
  );
};

export default function HomeScreen(): JSX.Element {
  const { 
    history, 
    loaded, 
    totalProcessed, 
    totalSpaceSaved, 
    avgCompressionPct 
  } = useProjectHistory();

  return (
    <div className="w-full h-full overflow-y-scroll bg-bg-surface p-6">
      <nav className="text-text-mid text-md flex flex-col my-4">
        <span className="text-primary text-xs font-mono tracking-wider">HOME</span>
        <Greeting />
      </nav>

      {/* Aggregate Metrics Panel Layout */}
      <div className="flex w-full flex-wrap gap-4 my-8">
        <CardTypeOne 
          largeText={String(totalProcessed)} 
          smallText="files processed" 
          loading={!loaded} 
        />
        <CardTypeOne 
          largeText={formatBytes(totalSpaceSaved)} 
          smallText="space saved" 
          loading={!loaded} 
        />
        <CardTypeOne 
          largeText={`${avgCompressionPct}%`} 
          smallText="avg. reduction" 
          loading={!loaded} 
        />
      </div>

      <div className="text-text-mid text-md flex flex-col my-4">
        <span className="text-primary font-mono text-xs tracking-wider">TOOLS</span>
      </div>

      {/* Grid Router Options */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3 w-full gap-4 my-8">
        <CardTypeTwo
          largeText="Video Transcoder"
          smallText="Re-encode and shrink video files(Experimental)"
          icon={VideoCameraIcon}
          iconClassName="text-primary"
        />
        <CardTypeTwo
          largeText="Video Cutter"
          smallText="Trim clips without re-encoding"
          icon={ScissorsIcon}
          iconClassName="text-violet"
        />
        <CardTypeTwo
          largeText="Video to MP3"
          smallText="Extract audio from any video track"
          icon={MusicalNoteIcon}
          iconClassName="text-teal"
        />
        <CardTypeTwo
          largeText="MP3 Cutter"
          smallText="Trim and fade audio tracks smoothly"
          icon={SpeakerWaveIcon}
          iconClassName="text-amber"
        />
        <CardTypeTwo
          largeText="Image Compressor"
          smallText="Batch shrink JPG, PNG, and WebP assets"
          icon={PhotoIcon}
          iconClassName="text-text-hi"
        />
        <CardTypeTwo
          largeText="PDF Optimizer"
          smallText="Compress structural documents and scans"
          icon={DocumentArrowDownIcon}
          iconClassName="text-violet"
        />
      </div>

      {/* Recent Activity Real-time Pipeline Feed */}
      <div className="text-text-mid text-md flex flex-col mt-8 mb-4">
        <span className="text-primary font-mono text-xs tracking-wider">RECENT ACTIVITY</span>
      </div>

      <div className="w-full bg-bg-elevated outline-1 outline-border rounded-xl divide-y divide-border/40 overflow-hidden">
        {!loaded ? (
          <div className="p-8 text-center text-sm font-mono text-text-low animate-pulse">
            Syncing project history repository...
          </div>
        ) : history.length === 0 ? (
          <div className="p-8 text-center text-sm font-mono text-text-low">
            No active entries processed yet. Tools execution details will gather here.
          </div>
        ) : (
          /* 👇 FIXED: Expanded slice range to show the recent 10 actions */
          history.slice(0, 10).map((entry) => {
            const StatusIcon = entry.status === "done" 
              ? CheckCircleIcon 
              : entry.status === "failed" 
              ? XCircleIcon 
              : ArrowPathIcon;

            const statusColors = entry.status === "done"
              ? "text-teal"
              : entry.status === "failed"
              ? "text-red-400"
              : "text-primary animate-spin";

            // Calculation checks to distinguish plain extractions/cuts vs pure shrink reductions
            const spaceSaved = entry.outputSize ? entry.originalSize - entry.outputSize : 0;
            const reductionPct = spaceSaved > 0 ? Math.round((spaceSaved / entry.originalSize) * 100) : 0;

            return (
              <div key={entry.id} className="flex items-center justify-between p-4 gap-4 bg-bg-elevated/40">
                <div className="flex items-center gap-3 min-w-0">
                  <StatusIcon className={`w-5 h-5 flex-shrink-0 ${statusColors}`} />
                  <div className="flex flex-col min-w-0">
                    <span className="text-sm font-semibold text-text-hi truncate">{entry.name}</span>
                    <span className="text-xs text-text-low font-mono mt-0.5 uppercase tracking-wide">
                      {entry.tool.replace("-", " ")} • {new Date(entry.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {entry.status === "done" && entry.outputSize && (
                  <div className="text-right flex-shrink-0 font-mono text-xs">
                    <div className="text-text-hi font-bold">{formatBytes(entry.outputSize)}</div>
                    {/* 👇 Show reduction metrics only if a compression savings gap actually occurred */}
                    {reductionPct > 0 ? (
                      <div className="text-teal text-[10px] font-bold">-{reductionPct}%</div>
                    ) : (
                      <div className="text-text-low text-[10px]">Processed</div>
                    )}
                  </div>
                )}
                
                {entry.status === "failed" && (
                  <div className="text-right flex-shrink-0 font-mono text-xs text-red-400">
                    Error
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}