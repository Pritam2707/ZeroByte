import { useState, useCallback, useEffect, useRef } from "react";
import { FFmpeg } from "@ffmpeg/ffmpeg";
import { fetchFile, toBlobURL } from "@ffmpeg/util";
import { useSettings } from "./useSettings";
import { useProjectHistory } from "./useProjectHistory";
import { createLogger } from "../utils/Logger";

const log = createLogger("useFFmpeg");

const BASE_URL_MT = "https://cdn.jsdelivr.net/npm/@ffmpeg/core-mt@0.12.6/dist/esm";
const BASE_URL_ST = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm";

const MT_SIZE_THRESHOLD_BYTES = 150 * 1024 * 1024; // 150MB — tune based on real-world failures

interface CutOptions {
    mode: "fast" | "precise";
    fadeIn?: number;
    fadeOut?: number;
    outputExt: string;
}

type Codec = "h264" | "vp9";
type OutputContainer = "mp4" | "mkv" | "webm" | "mov";
type AudioFormat = "aac" | "wav" | "mp3";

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
    usingMultithread: boolean;
    degradedThisSession: boolean; // true once we've had to fall back mid-session
    load: () => Promise<void>;
    cutMedia: (file: File, start: string, end: string, opts: CutOptions) => Promise<Blob>;
    extractAudio: (file: File, format: AudioFormat, bitrate: string) => Promise<Blob>;
    transcodeVideo: (file: File, opts: TranscodeOptions) => Promise<Blob>;
}

const CRF_MAP: Record<Codec, Record<TranscodeOptions["quality"], number>> = {
    h264: { low: 28, balanced: 23, high: 18 },
    vp9: { low: 36, balanced: 31, high: 24 },
};

const MIME_MAP: Record<OutputContainer, string> = {
    mp4: "video/mp4",
    mkv: "video/x-matroska",
    webm: "video/webm",
    mov: "video/quicktime",
};

const AUDIO_MIME_MAP: Record<AudioFormat, string> = {
    aac: "audio/aac",
    wav: "audio/wav",
    mp3: "audio/mpeg",
};

function timeToSeconds(t: string): number {
    const parts = t.split(":").map(Number);
    return parts.reduce((acc, val) => acc * 60 + val, 0);
}

function canUseMultithread(): boolean {
    if (typeof window === "undefined") return false;
    if (!window.crossOriginIsolated) return false;
    if (typeof SharedArrayBuffer === "undefined") return false;
    try {
        new SharedArrayBuffer(1);
        return true;
    } catch {
        return false;
    }
}

function isSharedMemoryCapError(err: unknown): boolean {
    const message = err instanceof Error ? err.message : String(err);
    return message.toLowerCase().includes("memory access out of bounds");
}

// -------- mutable, replaceable engine state --------
// A `const` singleton can't be swapped to a different core build once
// loaded. This wraps it in a mutable module-level reference so we can
// terminate a failed multithreaded instance and rebuild fresh on the
// single-thread core mid-session, then retry the operation that failed.

let ffmpegInstance = new FFmpeg();
let engineLoaded = false;
let engineLoading = false;
let engineLoadProgress = 0;
let engineError: Error | null = null;
let usingMultithreadGlobal = false;
let degradedThisSessionGlobal = false;

const stateListeners = new Set<() => void>();
function notifyStateChange() {
    stateListeners.forEach((listener) => listener());
}

function attachInstanceLogging(instance: FFmpeg) {
    instance.on("log", ({ message }) => {
        console.log("🎬 [FFmpeg Internal]:", message);
    });
}
attachInstanceLogging(ffmpegInstance);

async function loadCore(instance: FFmpeg, baseUrl: string, withWorker: boolean): Promise<void> {
    engineLoadProgress = 20;
    notifyStateChange();

    const coreURL = await toBlobURL(`${baseUrl}/ffmpeg-core.js`, "text/javascript");
    engineLoadProgress = 50;
    notifyStateChange();

    const wasmURL = await toBlobURL(`${baseUrl}/ffmpeg-core.wasm`, "application/wasm");
    engineLoadProgress = 80;
    notifyStateChange();

    if (withWorker) {
        const workerURL = await toBlobURL(`${baseUrl}/ffmpeg-core.worker.js`, "text/javascript");
        await instance.load({ coreURL, wasmURL, workerURL });
    } else {
        await instance.load({ coreURL, wasmURL });
    }
}

// Tears down the current (presumably multithreaded, presumably wedged)
// instance and replaces it with a fresh single-thread one. Returns the new
// instance so callers can retry their operation against it directly rather
// than relying on a stale closure over the old one.
async function degradeToSingleThread(): Promise<FFmpeg> {
    log.warn("Degrading to single-thread core after shared-memory-cap failure");

    try {
        ffmpegInstance.terminate();
    } catch (err) {
        log.warn("Error terminating previous instance (non-fatal):", err);
    }

    const fresh = new FFmpeg();
    attachInstanceLogging(fresh);
    await loadCore(fresh, BASE_URL_ST, false);

    ffmpegInstance = fresh;
    usingMultithreadGlobal = false;
    degradedThisSessionGlobal = true;
    notifyStateChange();

    return fresh;
}

export function useFFmpeg(autoLoad = true): UseFFmpegResult {
    const { settings } = useSettings();
    const { addEntry } = useProjectHistory();

    const [loaded, setLoaded] = useState(engineLoaded);
    const [loading, setLoading] = useState(engineLoading);
    const [loadProgress, setLoadProgress] = useState(engineLoadProgress);
    const [error, setError] = useState<Error | null>(engineError);
    const [usingMultithread, setUsingMultithread] = useState(usingMultithreadGlobal);
    const [degradedThisSession, setDegradedThisSession] = useState(degradedThisSessionGlobal);

    const [taskRunning, setTaskRunning] = useState(false);
    const [taskProgress, setTaskProgress] = useState(0);
    const phaseRef = useRef<"load" | "task">("load");

    const threads = usingMultithreadGlobal
        ? settings.ffmpeg?.threads
            ? String(settings.ffmpeg.threads)
            : String(Math.min(4, navigator.hardwareConcurrency || 2))
        : "1";

    const getCodecArgs = useCallback(
        (codec: Codec): string[] => {
            if (codec === "vp9") {
                return ["-c:v", "libvpx-vp9", "-b:v", "0", "-threads", threads];
            }
            return ["-c:v", "libx264", "-preset", "ultrafast", "-tune", "fastdecode", "-threads", threads];
        },
        [threads]
    );

    useEffect(() => {
        const handleGlobalChange = () => {
            setLoaded(engineLoaded);
            setLoading(engineLoading);
            setLoadProgress(engineLoadProgress);
            setError(engineError);
            setUsingMultithread(usingMultithreadGlobal);
            setDegradedThisSession(degradedThisSessionGlobal);
        };
        stateListeners.add(handleGlobalChange);
        return () => { stateListeners.delete(handleGlobalChange); };
    }, []);

    // Progress listener re-attaches whenever the underlying instance is
    // swapped out (degradeToSingleThread creates a new FFmpeg()) — this
    // effect re-runs because `usingMultithread` changes when that happens.
    useEffect(() => {
        const handler = ({ progress }: { progress: number }) => {
            const pct = Math.min(100, Math.max(0, Math.round(progress * 100)));
            if (phaseRef.current === "task") {
                setTaskProgress(pct);
            }
        };
        ffmpegInstance.on("progress", handler);
        return () => { ffmpegInstance.off("progress", handler); };
    }, [usingMultithread]);

    const load = useCallback(async (preferSingleThread = false) => {
        if (engineLoaded || engineLoading) return;

        engineLoading = true;
        engineError = null;
        engineLoadProgress = 0;
        phaseRef.current = "load";
        notifyStateChange();

        const mtCapable = !preferSingleThread && canUseMultithread();
        log.group("Engine load starting", () => {
            console.log({ mtCapable, preferSingleThread, hardwareConcurrency: navigator.hardwareConcurrency });
        });

        try {
            if (mtCapable) {
                try {
                    await Promise.race([
                        loadCore(ffmpegInstance, BASE_URL_MT, true),
                        new Promise((_, reject) =>
                            setTimeout(() => reject(new Error("multithreaded load timed out")), 15000)
                        ),
                    ]);
                    usingMultithreadGlobal = true;
                    log.info("Multithreaded core loaded successfully");
                } catch (mtErr) {
                    log.warn("Multithreaded core failed, falling back to single-thread:", mtErr);
                    await loadCore(ffmpegInstance, BASE_URL_ST, false);
                    usingMultithreadGlobal = false;
                }
            } else {
                log.info("Loading single-thread core directly", { reason: preferSingleThread ? "large file pre-check" : "environment not MT-capable" });
                await loadCore(ffmpegInstance, BASE_URL_ST, false);
                usingMultithreadGlobal = false;
            }

            engineLoadProgress = 100;
            engineLoaded = true;
        } catch (err) {
            engineError = err instanceof Error ? err : new Error(String(err));
            engineLoaded = false;
            log.error("Engine load failed entirely:", engineError);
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

    // Wraps a single exec attempt with automatic single-thread retry if the
    // shared-memory ceiling was hit. `execFn` receives the FFmpeg instance to
    // run against, since after a degrade that instance is a *different*
    // object than the one the caller originally had a reference to.
    const execWithMemoryFallback = useCallback(
        async <T,>(execFn: (instance: FFmpeg) => Promise<T>): Promise<T> => {
            try {
                return await execFn(ffmpegInstance);
            } catch (err) {
                if (isSharedMemoryCapError(err) && usingMultithreadGlobal) {
                    log.warn("Shared-memory cap hit mid-task — degrading and retrying once");
                    const freshInstance = await degradeToSingleThread();
                    // one retry only — if single-thread ALSO hits this, the
                    // file genuinely exceeds what's processable here, and
                    // that real error should surface rather than loop forever
                    return await execFn(freshInstance);
                }
                throw err;
            }
        },
        []
    );

    const transcodeVideo = useCallback(
        (file: File, opts: TranscodeOptions): Promise<Blob> =>
            runTask(async () => {
                // Pre-emptive: large files are the classic trigger for the
                // shared-memory ceiling, so skip straight to single-thread
                // for them instead of loading MT just to fail and retry.
                if (usingMultithreadGlobal && file.size > MT_SIZE_THRESHOLD_BYTES) {
                    log.info(`File is ${(file.size / 1024 / 1024).toFixed(0)}MB — pre-emptively degrading to single-thread before this task`);
                    await degradeToSingleThread();
                }

                const inputName = "input" + (file.name.match(/\.\w+$/)?.[0] ?? ".mp4");
                const outputName = `output.${opts.container}`;

                const targetQuality = opts.quality || settings.general?.defaultQuality || "balanced";
                const crf = CRF_MAP[opts.codec][targetQuality as TranscodeOptions["quality"]] ?? 23;
                const audioCodec = opts.container === "webm" ? "libopus" : "aac";

                return execWithMemoryFallback(async (instance) => {
                    await instance.writeFile(inputName, await fetchFile(file));

                    try {
                        await instance.exec([
                            "-i", inputName,
                            ...getCodecArgs(opts.codec),
                            "-crf", String(crf),
                            "-c:a", audioCodec,
                            "-vf", "scale=-2:min(720\\,ih)",
                            outputName,
                        ]);

                        await instance.deleteFile(inputName);
                        const data = await instance.readFile(outputName);
                        await instance.deleteFile(outputName);

                        const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
                        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: MIME_MAP[opts.container] });

                        void addEntry({
                            id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
                            name: file.name,
                            tool: "transcode",
                            originalSize: file.size,
                            outputSize: blob.size,
                            createdAt: Date.now(),
                            status: "done",
                        });

                        return blob;
                    } catch (execErr) {
                        try { await instance.deleteFile(inputName); } catch {}
                        try { await instance.deleteFile(outputName); } catch {}

                        void addEntry({
                            id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
                            name: file.name,
                            tool: "transcode",
                            originalSize: file.size,
                            outputSize: null,
                            createdAt: Date.now(),
                            status: "failed",
                        });
                        throw execErr;
                    }
                });
            }),
        [runTask, addEntry, getCodecArgs, execWithMemoryFallback, settings.general?.defaultQuality]
    );

    const cutMedia = useCallback(
        (file: File, start: string, end: string, opts: CutOptions): Promise<Blob> =>
            runTask(async () => {
                if (usingMultithreadGlobal && file.size > MT_SIZE_THRESHOLD_BYTES) {
                    await degradeToSingleThread();
                }

                const inputName = "input" + (file.name.match(/\.\w+$/)?.[0] ?? "");
                const outputName = `output.${opts.outputExt}`;

                return execWithMemoryFallback(async (instance) => {
                    await instance.writeFile(inputName, await fetchFile(file));
                    const args: string[] = [];
                    const needsFade = Boolean(opts.fadeIn || opts.fadeOut);

                    if (opts.mode === "fast" && !needsFade) {
                        args.push("-ss", start, "-to", end, "-i", inputName, "-c:v", "copy", "-c:a", "copy", outputName);
                    } else {
                        args.push("-i", inputName, "-ss", start, "-to", end, "-c:v", "libx264", "-preset", "ultrafast", "-c:a", "aac");
                        if (needsFade) {
                            const durationSec = timeToSeconds(end) - timeToSeconds(start);
                            const filters = [
                                opts.fadeIn ? `afade=t=in:st=0:d=${opts.fadeIn}` : null,
                                opts.fadeOut ? `afade=t=out:st=${Math.max(0, durationSec - opts.fadeOut)}:d=${opts.fadeOut}` : null,
                            ].filter(Boolean);
                            args.push("-af", filters.join(","));
                        }
                        args.push("-threads", threads, outputName);
                    }

                    try {
                        await instance.exec(args);
                        await instance.deleteFile(inputName);

                        const data = await instance.readFile(outputName);
                        await instance.deleteFile(outputName);

                        const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
                        const blob = new Blob([bytes.buffer as ArrayBuffer]);

                        void addEntry({
                            id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
                            name: file.name,
                            tool: "video-cutter",
                            originalSize: file.size,
                            outputSize: blob.size,
                            createdAt: Date.now(),
                            status: "done",
                        });

                        return blob;
                    } catch (cutErr) {
                        try { await instance.deleteFile(inputName); } catch {}
                        try { await instance.deleteFile(outputName); } catch {}

                        void addEntry({
                            id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
                            name: file.name,
                            tool: "video-cutter",
                            originalSize: file.size,
                            outputSize: null,
                            createdAt: Date.now(),
                            status: "failed",
                        });
                        throw cutErr;
                    }
                });
            }),
        [runTask, addEntry, threads, execWithMemoryFallback]
    );

    const extractAudio = useCallback(
        (file: File, format: AudioFormat, bitrate: string): Promise<Blob> =>
            runTask(async () => {
                if (usingMultithreadGlobal && file.size > MT_SIZE_THRESHOLD_BYTES) {
                    await degradeToSingleThread();
                }

                const inputName = "input" + (file.name.match(/\.\w+$/)?.[0] ?? ".mp4");
                const outputName = `output.${format}`;

                return execWithMemoryFallback(async (instance) => {
                    await instance.writeFile(inputName, await fetchFile(file));

                    let codecArgs: string[];
                    switch (format) {
                        case "aac":
                            codecArgs = ["-acodec", "aac", "-b:a", bitrate];
                            break;
                        case "mp3":
                            codecArgs = ["-acodec", "libmp3lame", "-b:a", bitrate];
                            break;
                        case "wav":
                        default:
                            codecArgs = ["-acodec", "pcm_s16le"];
                            break;
                    }

                    try {
                        await instance.exec(["-i", inputName, "-vn", ...codecArgs, "-threads", threads, outputName]);
                        await instance.deleteFile(inputName);

                        const data = await instance.readFile(outputName);
                        await instance.deleteFile(outputName);

                        const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
                        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: AUDIO_MIME_MAP[format] });

                        void addEntry({
                            id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
                            name: file.name,
                            tool: "video-to-mp3",
                            originalSize: file.size,
                            outputSize: blob.size,
                            createdAt: Date.now(),
                            status: "done",
                        });

                        return blob;
                    } catch (audioErr) {
                        try { await instance.deleteFile(inputName); } catch {}
                        try { await instance.deleteFile(outputName); } catch {}

                        void addEntry({
                            id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
                            name: file.name,
                            tool: "video-to-mp3",
                            originalSize: file.size,
                            outputSize: null,
                            createdAt: Date.now(),
                            status: "failed",
                        });
                        throw audioErr;
                    }
                });
            }),
        [runTask, addEntry, threads, execWithMemoryFallback]
    );

    return {
        ffmpeg: ffmpegInstance,
        loaded,
        loading,
        loadProgress,
        taskProgress,
        taskRunning,
        error,
        usingMultithread,
        degradedThisSession,
        load,
        cutMedia,
        extractAudio,
        transcodeVideo,
    };
}