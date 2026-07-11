import PWABadge from './PWABadge.tsx'
import './App.css'
import ScreenSizeTester from './components/ScreenSizeTester.tsx'
import Sidebar from './components/Sidebar.tsx'
import { Route, Routes } from 'react-router'
import HomeScreen from './Screens/HomeScreen.tsx'
import NotFound from './Screens/NotFound.tsx'

function App() {

  return (
    <>
      <div className='bg-bg-canvas  w-screen h-screen flex'>
        <ScreenSizeTester />
        <Sidebar/>
        
        <div className='h-screen  w-full '>
          <Routes>
        <Route path="/" element={<HomeScreen />} />
       
        <Route path="*" element={<NotFound />} />
      </Routes>
          
        </div>
      </div>
      <PWABadge />
    </>
  )
}

export default App
