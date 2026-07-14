import PWABadge from './PWABadge.tsx'
import './App.css'
import ScreenSizeTester from './components/ScreenSizeTester.tsx'
import Sidebar from './components/Sidebar.tsx'
import { Route, Routes } from 'react-router'
import HomeScreen from './Screens/HomeScreen.tsx'
import NotFound from './Screens/NotFound.tsx'
import Dock from './components/Dock.tsx'
import { useGlobalHaptics } from './hooks/useGlobalHaptics.tsx'
import Help from './Screens/Help.tsx'
import Projects from './Screens/Projects.tsx'
import Settings from './Screens/Settings.tsx'
import VideoTranscoder from './Screens/VideoTranscoder.tsx'
import ImageCompressor from './Screens/ImageCompressor.tsx'
import Mp3Cutter from './Screens/Mp3Cutter.tsx'
import PDFOptimizer from './Screens/PDFOptimizer.tsx'
import VideoCutter from './Screens/VideoCutter.tsx'
import VideoToMp3 from './Screens/VideoToMp3.tsx'
import Logo from "./assets/svgviewer-output.svg"

function App() {
  useGlobalHaptics();
  return (
    <div className='flex bg-bg-canvas  w-screen h-dvh flex-col md:flex-row overflow-hidden'>
      <ScreenSizeTester />
      <Sidebar />

    {/* Fix 1: Make this parent container a flex column, absolute height limit */}
<div className="flex-1 w-full h-full flex flex-col min-h-0">
  
  <div className="block md:hidden h-16 bg-bg-surface shrink-0">
    <img src={Logo} alt="Logo" className="h-16" />
  </div>
  

  <div className="flex-1 w-full overflow-y-auto">
    <Routes>
      <Route path="/" element={<HomeScreen />} />
      <Route path="/help" element={<Help />} />
      <Route path="/projects" element={<Projects />} />
      <Route path="/settings" element={<Settings />} />

      <Route path="/videotranscoder" element={<VideoTranscoder />} />
      <Route path="/videocutter" element={<VideoCutter />} />
      <Route path="/videotomp3" element={<VideoToMp3 />} />
      <Route path="/mp3cutter" element={<Mp3Cutter />} />
      <Route path="/imagecompressor" element={<ImageCompressor />} />
      <Route path="/pdfoptimizer" element={<PDFOptimizer />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  </div>

</div>


      <Dock />
      <PWABadge />

    </div>
  )
}

export default App
