import { HashRouter, Route, Routes, Link, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import Layout from './components/Layout'
import Home from './pages/Home'
import Path from './pages/Path'
import OhmsLaw from './pages/OhmsLaw'
import ProjectRoute from './pages/ProjectPage'
import Glossary from './pages/Glossary'
import BreadboardLesson from './pages/BreadboardLesson'
import SeriesParallel from './pages/SeriesParallel'
import DigitalPins from './pages/DigitalPins'
import Pullups from './pages/Pullups'
import Pwm from './pages/Pwm'
import WorkbenchPage from './pages/WorkbenchPage'
import Dividers from './pages/Dividers'
import AnalogRead from './pages/AnalogRead'
import ArduinoVsPi from './pages/ArduinoVsPi'
import PythonGpio from './pages/PythonGpio'
import PiSerial from './pages/PiSerial'
import Transistors from './pages/Transistors'
import I2cSpi from './pages/I2cSpi'
import Datasheets from './pages/Datasheets'
import Interrupts from './pages/Interrupts'
import Library from './pages/Library'
import WifiBoards from './pages/WifiBoards'
import MotorPower from './pages/MotorPower'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

function NotFound() {
  return (
    <div className="page narrow">
      <h1>Page not found</h1>
      <Link to="/">Go home</Link>
    </div>
  )
}

export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="path" element={<Path />} />
          <Route path="theory" element={<Library key="lessons" kind="lessons" />} />
          <Route path="projects" element={<Library key="projects" kind="projects" />} />
          <Route path="theory/ohms-law" element={<OhmsLaw />} />
          <Route path="theory/breadboard" element={<BreadboardLesson />} />
          <Route path="theory/series-parallel" element={<SeriesParallel />} />
          <Route path="theory/digital-pins" element={<DigitalPins />} />
          <Route path="theory/pullups" element={<Pullups />} />
          <Route path="theory/pwm" element={<Pwm />} />
          <Route path="theory/dividers" element={<Dividers />} />
          <Route path="theory/analog-read" element={<AnalogRead />} />
          <Route path="theory/transistors" element={<Transistors />} />
          <Route path="theory/i2c-spi" element={<I2cSpi />} />
          <Route path="theory/datasheets" element={<Datasheets />} />
          <Route path="theory/interrupts" element={<Interrupts />} />
          <Route path="theory/wifi-boards" element={<WifiBoards />} />
          <Route path="theory/motor-power" element={<MotorPower />} />
          <Route path="pi/arduino-vs-pi" element={<ArduinoVsPi />} />
          <Route path="pi/python-gpio" element={<PythonGpio />} />
          <Route path="pi/serial" element={<PiSerial />} />
          <Route path="projects/:id" element={<ProjectRoute />} />
          <Route path="workbench" element={<WorkbenchPage />} />
          <Route path="glossary" element={<Glossary />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
