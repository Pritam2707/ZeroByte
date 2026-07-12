import PWABadge from './PWABadge.tsx'
import './App.css'
import ScreenSizeTester from './components/ScreenSizeTester.tsx'
import Sidebar from './components/Sidebar.tsx'
import { Route, Routes } from 'react-router'
import HomeScreen from './Screens/HomeScreen.tsx'
import NotFound from './Screens/NotFound.tsx'
import Dock from './components/Dock.tsx'

function App() {

  return (
    <div className='flex bg-bg-canvas  w-screen h-dvh flex-col md:flex-row overflow-hidden'>
      <ScreenSizeTester />
      <Sidebar />

      <div className='flex-1  w-full overflow-y-auto '>
        <Routes>
          <Route path="/" element={<HomeScreen />} />
          <Route path="*" element={<NotFound />} />
        </Routes>

      </div>


      <Dock />
      <PWABadge />

    </div>
  )
}

export default App
