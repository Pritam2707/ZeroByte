import type { JSX } from "react/jsx-runtime";
import { useState } from "react";
import { Link } from "react-router";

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
      answer: "No. Every tool runs fully in your browser using WebAssembly builds of ffmpeg, image codecs, and pdf-lib. Nothing leaves your device during processing."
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
      id: "personal_question",
      question: "How are you?",
      answer: "I am fine thank you."
    }
  ];

  const toggleAccordion = (id: string) => {
    setOpenId(openId === id ? null : id);
  };

  return (
    <div className="w-full text-text-hi p-6 border border-border h-full overflow-y-auto bg-bg-surface">

      <div className="w-full flex justify-between mt-4 items-center  pb-5">
        <div>
          <div className="text-xs font-medium text-primary tracking-wide uppercase mb-1">
            <Link to="/" replace className="opacity-80">Home</Link>  <span className="mx-1 text-text-hi">&rsaquo;</span> <span className=" font-semibold">Help</span>
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Help &amp; FAQ</h1>
        </div>
      </div>

      {/* Accordion Group Section */}
      <div className="space-y-3">
        <div className="flex-1 text-xs font-bold text-slate-500 tracking-wider uppercase pl-1 mb-2">
          Frequently asked
        </div>

        {faqData.map((item) => {
          const isOpen = openId === item.id;

          return (
            <div
              key={item.id}
              className="rounded-xl border border-slate-800/80 bg-slate-900/40 overflow-hidden backdrop-blur-sm transition-all duration-200"
            >
              <button
                className="w-full flex justify-between items-center p-4 text-left text-sm font-semibold text-white hover:bg-slate-800/30 transition-colors focus:outline-none"
                onClick={() => toggleAccordion(item.id)}
              >
                <span>{item.question}</span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={`w-4 h-4 text-slate-500 transition-transform duration-200 ${isOpen ? 'rotate-180 text-slate-400' : ''}`}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7"></path>
                </svg>
              </button>

              {/* Animated Expansion Content Panel */}
              <div className={`transition-all duration-200 ease-in-out ${isOpen ? 'max-h-40 border-t border-slate-800/40' : 'max-h-0 opacity-0 pointer-events-none'}`}>
                <p className="p-4 text-sm text-slate-400 leading-relaxed bg-slate-900/20">
                  {item.answer}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Still Stuck Support Card Footer */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/30 flex flex-col p-5 space-y-3 mt-4">
        <div className="text-xs font-bold text-slate-500 tracking-wider uppercase">
          Still stuck?
        </div>
        <p className="text-sm text-slate-400 leading-normal">
          Send a note and we'll get back within a day — no ticket number required.
        </p>

        <a
          href="mailto:priyamgamer0@gmail.com?subject=ZeroByte%20Support%20Request&body=Hi%20there,%20I%20have%20a%20question..."
          className="mx-auto py-2.5 px-4 rounded-lg bg-transparent border border-border hover:border-slate-700 text-sm font-medium text-white hover:bg-slate-800/40 transition-all duration-150 shadow-sm">
          Contact support
        </a>
      </div>
    </div>
  );
}