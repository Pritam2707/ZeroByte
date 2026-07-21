<div align="center">

<img src="./docs/favicon.svg" alt="ZeroByte Logo" width="72" height="72"/>

# ⚡ ZeroByte

[https://zerobytes-5b925.web.app/](https://zerobytes-5b925.web.app/)

### **Compress, cut, and convert media — entirely in your browser.**
### *Nothing ever leaves your device.*

<p align="center">
  <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-34D8C4.svg?style=flat-square" alt="License"></a>
  <a href="#tech-stack"><img src="https://img.shields.io/badge/built%20with-React%20%2B%2520TypeScript-FF6A3D.svg?style=flat-square" alt="Tech Stack"></a>
  <a href="#how-it-works"><img src="https://img.shields.io/badge/runtime-100%25%20client--side-9B8CFF.svg?style=flat-square" alt="Client-Side"></a>
  <a href="#contributing"><img src="https://img.shields.io/badge/PRs-welcome-FFB648.svg?style=flat-square" alt="PRs Welcome"></a>
</p>

<sub>

[Report a Bug](../../issues) · [Request a Feature](../../issues)

</sub>

</div>

---

## 🎯 What is ZeroByte?

**ZeroByte** is a privacy-first, blazing-fast toolkit for compressing and editing media files—videos, audio, images, and PDFs—without ever uploading them to a remote server. 

Every single tool runs locally inside your browser tab using WebAssembly builds of `ffmpeg`, `pdf-lib`, and modern codecs like `mozjpeg`, `webp`, and `avif`. 

> **🛡️ Absolute Privacy Guarantee**  
> No accounts. No upload limits imposed by a backend. No *"we've deleted your files after 24 hours"* fine print—because your bytes never left your machine in the first place.

---

## ✨ Features

| Tool | What it does |
| :--- | :--- |
| 🎬 **Video Transcoder** | Re-encode video into MP4, MKV, WebM, or MOV (H.264 / VP9) tuned by a simple Low → Balanced → High quality slider |
| ✂️ **Video Cutter** | Trim clips with a draggable waveform & filmstrip preview — instant stream-copy cuts or frame-accurate re-encoded cuts |
| 🎵 **Video → MP3** | Strip video tracks and instantly export audio as MP3, AAC, or WAV |
| 🎧 **MP3 Cutter** | Trim audio with real waveform peaks, fade in/out, and a live looping preview player before export |
| 🖼️ **Image Compressor** | Batch-compress JPG, PNG, WebP, and AVIF with precise quality and resizing controls |
| 📄 **PDF Optimizer** | Shrink PDFs by stripping metadata, flattening forms, and downsampling embedded images (150/300 DPI) while leaving text untouched |

---

## 📸 Screenshots

<div align="center">

| Dashboard | Video Transcoder |
| :---: | :---: |
| ![Dashboard](image.png) | ![Video Transcoder](image-1.png) |

| Video Cutter | MP3 Cutter |
| :---: | :---: |
| ![Video Cutter](image-2.png) | ![MP3 Cutter](image-3.png) |

| Image Compressor | PDF Optimizer |
| :---: | :---: |
| ![Image Compressor](image-4.png) | ![PDF Optimizer](image-5.png) |

</div>

---

## 🔒 How It Works

All processing happens right inside your browser tab utilizing state-of-the-art WebAssembly architecture:

* **Video & Audio:** Powered by [`ffmpeg.wasm`](https://ffmpegwasm.netlify.app/), featuring seamless fallback from the multithreaded core to a single-threaded build on environments where `SharedArrayBuffer` isn't available.
* **Images:** Powered by [`@jsquash`](https://github.com/jamsinclair/jSquash) WASM codecs (mozjpeg, webp, avif).
* **PDFs:** Powered by [`pdf-lib`](https://pdf-lib.js.org/) for structure/metadata and [`pdfjs-dist`](https://mozilla.github.io/pdf.js/) for intelligent text-vs-scan detection.

> **💡 Zero Network Overhead:** The only network activity is fetching the open-source WebAssembly binaries on your very first load. After that, everything works completely offline.

---

## 🛠️ Tech Stack

<div align="center">

![React](https://img.shields.io/badge/React-171C24?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-171C24?style=for-the-badge&logo=typescript&logoColor=3178C6)
![Vite](https://img.shields.io/badge/Vite-171C24?style=for-the-badge&logo=vite&logoColor=FFD62E)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-171C24?style=for-the-badge&logo=tailwindcss&logoColor=38BDF8)
![WebAssembly](https://img.shields.io/badge/WebAssembly-171C24?style=for-the-badge&logo=webassembly&logoColor=654FF0)

</div>

* **Core:** React, TypeScript, Vite
* **Styling:** Tailwind CSS v4 (themed via CSS custom properties)
* **Engines:** `@ffmpeg/ffmpeg`, `pdf-lib`, `pdfjs-dist`, `@jsquash`

---

## 🚀 Getting Started

To get a local copy up and running, follow these simple steps:

```bash
# Clone the repository
git clone [https://github.com/](https://github.com/)<your-username>/zerobyte.git

# Navigate to the directory
cd zerobyte

# Install dependencies
npm install

# Start the development server
npm run dev

```

Open [http://localhost:5173](http://localhost:5173) in your browser.

> [!NOTE]
> **Header Requirements:** The multithreaded FFmpeg core requires `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` headers. The Vite dev server handles this automatically. If deploying to production, ensure your host provides these headers, or the app will automatically fall back to the single-threaded engine gracefully.

### Build for Production

```bash
npm run build

```


---

## 🗺️ Roadmap

* [ ] GIF export support for Video Cutter (two-pass palette-generation pipeline)
* [ ] Real keyframe snapping in Video Cutter's fast-cut mode
* [ ] Web Worker offload for heavy PDF rasterization tasks
* [ ] Shareable conversion preset configurations

---

## 🤝 Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## 📄 License

Distributed under the MIT License. See [`LICENSE`](https://www.google.com/search?q=./LICENSE) for more information.

---

*Built with a genuine dislike of uploading private files to strangers' servers.*