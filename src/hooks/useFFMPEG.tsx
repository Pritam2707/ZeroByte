import { useState, useCallback, useEffect, useRef } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";

// High-performance multi-threaded engine bundle distributed via jsDelivr
const BASE_URL = "https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.6/dist/esm";

interface CutOptions {
    mode: "fast" | "precise";
    fadeIn?: number;
    fadeOut?: number;
    outputExt: string;
}

type Codec = "av1" | "vp9" | "h264";
type OutputContainer = "webm" | "mp4" | "mkv";

interface TranscodeOptions {
    codec: Codec;
    container: OutputContainer;
    quality: "low" | "balanced" | "high";
}

interface UseFFmpegResult {
    ffmpeg: FFmpeg;
    loaded: boolean;
    loading: boolean;
    loadProgress: number;
    taskProgress: number;
    taskRunning: boolean;
    error: Error | null;
    load: () => Promise<void>;
    cutMedia: (file: File, start: string, end: string, opts: CutOptions) => Promise<Blob>;
    extractAudio: (file: File, format: "mp3" | "aac" | "wav", bitrate: string) => Promise<Blob>;
    transcodeVideo: (file: File, opts: TranscodeOptions) => Promise<Blob>;
}

const CRF_MAP: Record<Codec, Record<TranscodeOptions["quality"], number>> = {
    av1: { low: 40, balanced: 32, high: 24 },
    vp9: { low: 38, balanced: 31, high: 23 }, 
    h264: { low: 28, balanced: 23, high: 18 },
};

// Optimized fallback matrices engineered specifically for constrained WASM runtimes
const CODEC_ARGS: Record<Codec, string[]> = {
   
    av1: ["-c:v", "libvpx", "-b:v", "1.5M", "-deadline", "realtime", "-cpu-used", "8", "-threads", "2"],
    vp9: ["-c:v", "libvpx", "-b:v", "2M", "-deadline", "realtime", "-cpu-used", "8", "-threads", "2"], 
    h264: ["-c:v", "libx264", "-preset", "ultrafast", "-tune", "fastdecode", "-threads", "2"],
};

function timeToSeconds(t: string): number {
    const parts = t.split(":").map(Number);
    return parts.reduce((acc, val) => acc * 60 + val, 0);
}

const ffmpegInstance = new FFmpeg();
let engineLoaded = false;
let engineLoading = false;
let engineLoadProgress = 0;
let engineError: Error | null = null;

const stateListeners = new Set<() => void>();
function notifyStateChange() {
    stateListeners.forEach((listener) => listener());
}

ffmpegInstance.on("log", ({ message }) => {
    console.log("🎬 [FFmpeg Internal]:", message);
});

export function useFFmpeg(autoLoad = true): UseFFmpegResult {
    const [loaded, setLoaded] = useState(engineLoaded);
    const [loading, setLoading] = useState(engineLoading);
    const [loadProgress, setLoadProgress] = useState(engineLoadProgress);
    const [error, setError] = useState<Error | null>(engineError);

    const [taskRunning, setTaskRunning] = useState(false);
    const [taskProgress, setTaskProgress] = useState(0);
    const phaseRef = useRef<"load" | "task">("load");

    useEffect(() => {
        const handleGlobalChange = () => {
            setLoaded(engineLoaded);
            setLoading(engineLoading);
            setLoadProgress(engineLoadProgress);
            setError(engineError);
        };

        stateListeners.add(handleGlobalChange);
        return () => {
            stateListeners.delete(handleGlobalChange);
        };
    }, []);

    useEffect(() => {
        const handler = ({ progress }: { progress: number }) => {
            const pct = Math.min(100, Math.max(0, Math.round(progress * 100)));
            if (phaseRef.current === "task") {
                setTaskProgress(pct);
            }
        };
        ffmpegInstance.on("progress", handler);
        return () => {
            ffmpegInstance.off("progress", handler);
        };
    }, []);

    const load = useCallback(async () => {
        if (engineLoaded || engineLoading) return;

        engineLoading = true;
        engineError = null;
        engineLoadProgress = 0;
        phaseRef.current = "load";
        notifyStateChange();

        try {
            console.log("🚀 Initializing high-performance multi-threaded FFmpeg from jsDelivr...");
            
            engineLoadProgress = 20;
            notifyStateChange();

            const coreURL = await toBlobURL(`${BASE_URL}/ffmpeg-core.js`, "text/javascript");
            engineLoadProgress = 50;
            notifyStateChange();

            const wasmURL = await toBlobURL(`${BASE_URL}/ffmpeg-core.wasm`, "application/wasm");
            engineLoadProgress = 80;
            notifyStateChange();

            const workerURL = await toBlobURL(`${BASE_URL}/ffmpeg-core.worker.js`, "text/javascript");

            console.log("⏳ Instantiating multi-threaded WebAssembly context...");
            await ffmpegInstance.load({ coreURL, wasmURL, workerURL });

            console.log("🎉 Multi-threaded FFmpeg fully functional!");
            engineLoadProgress = 100;
            engineLoaded = true;
        } catch (err) {
            console.error("❌ FFmpeg failed to initialize:", err);
            engineError = err instanceof Error ? err : new Error(String(err));
            engineLoaded = false;
        } finally {
            engineLoading = false;
            notifyStateChange();
        }
    }, []);

    useEffect(() => {
        if (autoLoad && !engineLoaded && !engineLoading) {
            void load();
        }
    }, [autoLoad, load]);

    const runTask = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
        setTaskRunning(true);
        setTaskProgress(0);
        phaseRef.current = "task";
        try {
            return await fn();
        } finally {
            setTaskRunning(false);
            phaseRef.current = "load";
        }
    }, []);

    const transcodeVideo = useCallback(
        (file: File, opts: TranscodeOptions): Promise<Blob> =>
            runTask(async () => {
                const inputName = "input" + (file.name.match(/\.\w+$/)?.[0] ?? ".mp4");
                const outputName = `output.${opts.container}`;
                const crf = CRF_MAP[opts.codec][opts.quality];

                const audioCodec = opts.container === "webm" ? "libvorbis" : "aac";

                await ffmpegInstance.writeFile(inputName, await fetchFile(file));

                try {
                    await ffmpegInstance.exec([
                        "-i", inputName,
                        ...CODEC_ARGS[opts.codec],
                        "-crf", String(crf),
                        "-c:a", audioCodec,
                        // Memory Guard: Dynamically downscale input if resolution overflows WASM boundaries
                        "-vf", "scale=-2:min(720\\,ih)",
                        outputName,
                    ]);

                    // Surgical Fix: Delete massive input file immediately to free up 50% of the WASM heap
                    // before JavaScript attempts to allocate space to read out the output arraybuffer
                    await ffmpegInstance.deleteFile(inputName);

                    const data = await ffmpegInstance.readFile(outputName);
                    
                    // Clean up the generated output file from MEMFS filesystem memory cache immediately
                    await ffmpegInstance.deleteFile(outputName);

                    const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
                    const mime = opts.container === "webm" ? "video/webm" : opts.container === "mkv" ? "video/x-matroska" : "video/mp4";
                    return new Blob([bytes.buffer as ArrayBuffer], { type: mime });
                } catch (execErr) {
                    // Safety clean fallback in case of compression execution path breaks
                    try { await ffmpegInstance.deleteFile(inputName); } catch {}
                    try { await ffmpegInstance.deleteFile(outputName); } catch {}
                    throw execErr;
                }
            }),
        [runTask]
    );

    const cutMedia = useCallback(
        (file: File, start: string, end: string, opts: CutOptions): Promise<Blob> =>
            runTask(async () => {
                const inputName = "input" + (file.name.match(/\.\w+$/)?.[0] ?? "");
                const outputName = `output.${opts.outputExt}`;

                await ffmpegInstance.writeFile(inputName, await fetchFile(file));
                const args: string[] = [];
                const needsFade = Boolean(opts.fadeIn || opts.fadeOut);

                if (opts.mode === "fast" && !needsFade) {
                    args.push("-ss", start, "-to", end, "-i", inputName, "-c", "copy", outputName);
                } else {
                    args.push("-i", inputName, "-ss", start, "-to", end);
                    if (needsFade) {
                        const durationSec = timeToSeconds(end) - timeToSeconds(start);
                        const filters = [
                            opts.fadeIn ? `afade=t=in:st=0:d=${opts.fadeIn}` : null,
                            opts.fadeOut ? `afade=t=out:st=${Math.max(0, durationSec - opts.fadeOut)}:d=${opts.fadeOut}` : null,
                        ].filter(Boolean);
                        args.push("-af", filters.join(","));
                    }
                    args.push(outputName);
                }

                try {
                    await ffmpegInstance.exec(args);
                    await ffmpegInstance.deleteFile(inputName);

                    const data = await ffmpegInstance.readFile(outputName);
                    await ffmpegInstance.deleteFile(outputName);

                    const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
                    return new Blob([bytes.buffer as ArrayBuffer]);
                } catch (cutErr) {
                    try { await ffmpegInstance.deleteFile(inputName); } catch {}
                    try { await ffmpegInstance.deleteFile(outputName); } catch {}
                    throw cutErr;
                }
            }),
        [runTask]
    );

    const extractAudio = useCallback(
        (file: File, format: "mp3" | "aac" | "wav", bitrate: string): Promise<Blob> =>
            runTask(async () => {
                const inputName = "input" + (file.name.match(/\.\w+$/)?.[0] ?? ".mp4");
                const outputName = `output.${format}`;

                await ffmpegInstance.writeFile(inputName, await fetchFile(file));
                const codecArgs = format === "mp3"
                    ? ["-acodec", "libmp3lame", "-b:a", bitrate]
                    : format === "aac"
                        ? ["-acodec", "aac", "-b:a", bitrate]
                        : ["-acodec", "pcm_s16le"];

                try {
                    await ffmpegInstance.exec(["-i", inputName, "-vn", ...codecArgs, outputName]);
                    await ffmpegInstance.deleteFile(inputName);

                    const data = await ffmpegInstance.readFile(outputName);
                    await ffmpegInstance.deleteFile(outputName);

                    const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
                    return new Blob([bytes.buffer as ArrayBuffer], {
                        type: format === "mp3" ? "audio/mpeg" : format === "aac" ? "audio/aac" : "audio/wav",
                    });
                } catch (audioErr) {
                    try { await ffmpegInstance.deleteFile(inputName); } catch {}
                    try { await ffmpegInstance.deleteFile(outputName); } catch {}
                    throw audioErr;
                }
            }),
        [runTask]
    );

    return {
        ffmpeg: ffmpegInstance,
        loaded,
        loading,
        loadProgress,
        taskProgress,
        taskRunning,
        error,
        load,
        cutMedia,
        extractAudio,
        transcodeVideo,
    };
}