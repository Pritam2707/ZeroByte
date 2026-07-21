import type { JSX } from "react/jsx-runtime";
import { useState } from "react";
import Breadcrumb from "../components/BreadCrumb";

interface FAQItem {
  id: string;
  question: string;
  answer: string;
}

export default function Help(): JSX.Element {
  const [openId, setOpenId] = useState<string | null>("privacy");

const faqData: FAQItem[] = [
    {
      id: "privacy",
      question: "Do my files get uploaded anywhere?",
      answer: "No. Every tool runs fully in your browser using WebAssembly builds of FFmpeg, image codecs, and pdf-lib. Nothing leaves your device during processing."
    },
    {
      id: "speed",
      question: "Why is Video Cutter instant but Transcoder isn't?",
      answer: "Video Cutter uses a 'stream copy' method that trims video containers without touching the underlying video packets. Transcoding requires unpacking, decoding every single frame, re-encoding it into a new format, and packaging it back up—which is highly CPU-intensive inside a browser sandbox."
    },
    {
      id: "size",
      question: "What's the largest file I can process?",
      answer: "Because processing happens entirely within your browser's memory, the limit is bound by your device's available system RAM and browser memory constraints. Generally, files up to 2GB process perfectly smoothly on modern machines."
    },
    {
      id: "batch",
      question: "Can I batch-process multiple files at once?",
      answer: "Yes! You can drop multiple files onto our batch tools. They will be processed sequentially using a pool queue worker to keep your browser tab responsive without crashing your CPU threads."
    },
    {
      id: "formats",
      question: "Why are some codecs like HEVC, VP9, or MP3 not showing up?",
      answer: "Standard official distributions of FFmpeg for WebAssembly do not pack heavy external, non-free proprietary licensing wrappers like libx265 or libvpx inside their runtime packages. To prevent client-side engine heap overflows and fatal crashes, we restrict choices strictly to natively supported universal blocks: H.264 video, and AAC or uncompressed PCM (WAV) audio layouts."
    },
    {
      id: "audio-preview-errors",
      question: "Why am I getting a warning about blocked audio on the cutters?",
      answer: "Modern browsers enforce strict security rules that block web audio from playing automatically without direct user interaction first. If you run into an audio preview block, simply click or drag the timeline handles on the canvas waveform to grant the browser authorization to activate the live audio track."
    },
    {
      id: "sync-tabs",
      question: "Will my theme and settings match if I open multiple dashboard tabs?",
      answer: "Yes! The application runs an active Event Broadcast network tied directly to your device's localStorage and state layout layers. Changing a configuration preset or picking a color theme (like Dracula or OLED Black) will push a shallow-copy redraw frame across all secondary active tab contexts instantaneously without requiring manual page refreshes."
    },
    {
      id: "pdf-selectable",
      question: "Does compressing a PDF ruin or wipe away selectable text?",
      answer: "No, thanks to our dynamic text thresholding engine. The system automatically inspects every page layer before running compression operations. Pages that primarily contain selectable text are safely passed through without being rasterized into static images, keeping your text crisp, copyable, and completely readable."
    },
    {
      id: "multithreading",
      question: "How does multi-threaded encoding work inside a browser?",
      answer: "We use a multi-threaded WebAssembly build of FFmpeg (`@ffmpeg/core-mt`) paired with HTML5 Web Workers and `SharedArrayBuffer` structures. This allows the compiler to split complex tasks like keyframe analysis or audio filtering across multiple physical CPU cores, drastically cutting down processing times compared to standard single-threaded web runtimes."
    },
    {
      id: "memory-leaks",
      question: "Will processing large files slow down my browser over time?",
      answer: "No. The system is designed with aggressive lifecycle garbage disposal loops. Every time a file is imported or converted, its corresponding `blob:` object URL is explicitly revoked out of memory (`URL.revokeObjectURL`) as soon as the component unmounts or a new file is loaded. This prevents long-term browser heap memory accumulation and keeps your dashboard lightweight."
    },
    {
      id: "offline-use",
      question: "Can I use these optimization tools completely offline?",
      answer: "Yes. Once the core engine assets (like the large WebAssembly binaries) are cached by your browser during the initial boot sequence, the entire media execution environment runs locally. Because the processing is completely independent of external APIs or network endpoints, you can trim, compress, and transcode media without an active internet connection."
    },
    {
      id: "waveform-accuracy",
      question: "How does the audio cutter extract real waveforms without a server?",
      answer: "Instead of relying on approximate server-side metadata or fake graphics, our tool reads the file locally into a temporary web buffer using the native browser Web Audio API. It decodes the raw audio array channel data directly into an `AudioContext` and samples down the raw amplitude peaks to render a geometrically accurate, interactive representation of your specific audio tracks."
    },
    {
      id: "mobile-limits",
      question: "Can I use these compression utilities on a mobile browser?",
      answer: "Yes, though performance is heavily dependent on the device. While standard image compression and basic audio cutting run seamlessly on mobile viewports, high-resolution video transcoding or processing heavy multi-page PDFs can occasionally bump against mobile Safari or Chrome memory allocation guards (`OOM`), resulting in automatic tab reloads if system RAM runs low."
    },
    {
      id: "file-size-growth",
      question: "Why did my file size occasionally get larger after transcoding?",
      answer: "This happens when you take a video file that is already heavily compressed with an advanced or aggressive encoder (like a highly optimized H.265 or AV1 file) and transcode it down into a universally compatible H.264 wrapper using high-quality CRF settings. The universal decoder priority leans heavily toward playback fluidness and core hardware compatibility over microscopic block distribution."
    }
  ];

  const toggleAccordion = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <div className="w-full text-text-hi p-6 border border-border h-full overflow-y-auto bg-bg-surface">

      <Breadcrumb page="Help"/>

      <div className="space-y-3">
        <div className="flex-1 text-xs font-bold text-slate-500 tracking-wider uppercase pl-1 mb-2">
          Frequently asked
        </div>

        {faqData.map((item) => {
          const isOpen = openId === item.id;

          return (
            <div
              key={item.id}
              className="rounded-xl border border-border bg-bg-elevated overflow-hidden backdrop-blur-sm transition-all duration-200"
            >
              <button
                className="w-full flex justify-between items-center p-4 text-left text-sm font-semibold transition-colors focus:outline-none"
                onClick={() => toggleAccordion(item.id)}
              >
                <span>{item.question}</span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`w-4 h-4  transition-transform duration-200 ${isOpen ? 'rotate-180 ' : ''}`}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"></path>
                </svg>
              </button>

              <div className={`transition-all duration-200 ease-in-out ${isOpen ? 'max-h-40 border-t border-border' : 'max-h-0 opacity-0 pointer-events-none'}`}>
                <p className="p-4 text-sm leading-relaxed bg-elevated">
                  {item.answer}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl border border-border bg-bg-elevated flex flex-col p-5 space-y-3 mt-4">
        <div className="text-xs font-bold tracking-wider uppercase">
          Still stuck?
        </div>
        <p className="text-sm  leading-normal">
          Send a note and we'll get back within a day — no ticket number required.
        </p>

        <a
          href="mailto:priyamgamer0@gmail.com?subject=ZeroByte%20Support%20Request&body=Hi%20there,%20I%20have%20a%20question..."
          className="mx-auto py-2.5 px-4 rounded-lg bg-transparent border border-border text-sm font-medium  hover:bg-elevated/40 transition-all duration-150 shadow-sm">
          Contact support
        </a>
      </div>
    </div>
  );
}