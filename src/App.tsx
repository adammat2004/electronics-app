import { HashRouter, Route, Routes, Link, useLocation } from 'react-router-dom'
import { lazy, useEffect } from 'react'
import Layout from './components/Layout'
import Home from './pages/Home'
import './workshop.css'

const Path = lazy(() => import('./pages/Path'))
const OhmsLaw = lazy(() => import('./pages/OhmsLaw'))
const ProjectRoute = lazy(() => import('./pages/ProjectPage'))
const Glossary = lazy(() => import('./pages/Glossary'))
const BreadboardLesson = lazy(() => import('./pages/BreadboardLesson'))
const SeriesParallel = lazy(() => import('./pages/SeriesParallel'))
const DigitalPins = lazy(() => import('./pages/DigitalPins'))
const Pullups = lazy(() => import('./pages/Pullups'))
const Pwm = lazy(() => import('./pages/Pwm'))
const WorkbenchPage = lazy(() => import('./pages/WorkbenchPage'))
const Dividers = lazy(() => import('./pages/Dividers'))
const AnalogRead = lazy(() => import('./pages/AnalogRead'))
const ArduinoVsPi = lazy(() => import('./pages/ArduinoVsPi'))
const PythonGpio = lazy(() => import('./pages/PythonGpio'))
const PiSerial = lazy(() => import('./pages/PiSerial'))
const Transistors = lazy(() => import('./pages/Transistors'))
const I2cSpi = lazy(() => import('./pages/I2cSpi'))
const Datasheets = lazy(() => import('./pages/Datasheets'))
const Interrupts = lazy(() => import('./pages/Interrupts'))
const Library = lazy(() => import('./pages/Library'))
const WifiBoards = lazy(() => import('./pages/WifiBoards'))
const MotorPower = lazy(() => import('./pages/MotorPower'))
const Binary = lazy(() => import('./pages/Binary'))
const LogicGates = lazy(() => import('./pages/LogicGates'))
const Millis = lazy(() => import('./pages/Millis'))
const Power = lazy(() => import('./pages/Power'))
const Capacitors = lazy(() => import('./pages/Capacitors'))

const Flashlight = lazy(() => import('./labs/Flashlight'))
const FilterLab = lazy(() => import('./labs/FilterLab'))
const Vision = lazy(() => import('./labs/Vision'))
const LogicLab = lazy(() => import('./labs/LogicLab'))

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
          <Route path="theory/binary" element={<Binary />} />
          <Route path="theory/logic-gates" element={<LogicGates />} />
          <Route path="theory/millis" element={<Millis />} />
          <Route path="theory/power" element={<Power />} />
          <Route path="theory/capacitors" element={<Capacitors />} />
          <Route path="pi/arduino-vs-pi" element={<ArduinoVsPi />} />
          <Route path="pi/python-gpio" element={<PythonGpio />} />
          <Route path="pi/serial" element={<PiSerial />} />
          <Route path="projects/flashlight" element={<Flashlight />} />
          <Route path="projects/active-filter" element={<FilterLab />} />
          <Route path="projects/vision-tracker" element={<Vision />} />
          <Route path="projects/logic-lab" element={<LogicLab />} />
          <Route path="projects/:id" element={<ProjectRoute />} />
          <Route path="workbench" element={<WorkbenchPage />} />
          <Route path="glossary" element={<Glossary />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
