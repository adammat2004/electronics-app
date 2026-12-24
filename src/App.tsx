import { HashRouter, Navigate, Route, Routes, Link, useLocation } from 'react-router-dom'
import { lazy, useEffect } from 'react'
import Layout from './components/Layout'
import Home from './pages/Home'
import { activeTrack, trackHref } from './content/tracks'
import { useProgress } from './state/progress'
import './workshop.css'
import './paths.css'

const Paths = lazy(() => import('./pages/Paths'))
const TrackRoute = lazy(() => import('./pages/TrackPage'))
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
const Schematics = lazy(() => import('./pages/Schematics'))
const Kirchhoff = lazy(() => import('./pages/Kirchhoff'))
const Thevenin = lazy(() => import('./pages/Thevenin'))
const Diodes = lazy(() => import('./pages/Diodes'))
const Zener = lazy(() => import('./pages/Zener'))
const Rectifiers = lazy(() => import('./pages/Rectifiers'))
const Batteries = lazy(() => import('./pages/Batteries'))
const Regulators = lazy(() => import('./pages/Regulators'))
const Multimeter = lazy(() => import('./pages/Multimeter'))
const Soldering = lazy(() => import('./pages/Soldering'))
const FaultFinding = lazy(() => import('./pages/FaultFinding'))
const BenchSafety = lazy(() => import('./pages/BenchSafety'))
const AcSignals = lazy(() => import('./pages/AcSignals'))
const Inductors = lazy(() => import('./pages/Inductors'))
const Impedance = lazy(() => import('./pages/Impedance'))
const Transformers = lazy(() => import('./pages/Transformers'))
const DistanceSensors = lazy(() => import('./pages/DistanceSensors'))
const Relays = lazy(() => import('./pages/Relays'))
const StepperMotors = lazy(() => import('./pages/StepperMotors'))
const HBridges = lazy(() => import('./pages/HBridges'))
const PixelDisplays = lazy(() => import('./pages/PixelDisplays'))
const OpAmps = lazy(() => import('./pages/OpAmps'))
const Comparators = lazy(() => import('./pages/Comparators'))
const Timer555Lesson = lazy(() => import('./pages/Timer555Lesson'))
const FlipFlops = lazy(() => import('./pages/FlipFlops'))
const Mosfets = lazy(() => import('./pages/Mosfets'))
const Feedback = lazy(() => import('./pages/Feedback'))
const PcbDesign = lazy(() => import('./pages/PcbDesign'))
const WebRequests = lazy(() => import('./pages/WebRequests'))

const CodeLesson = lazy(() => import('./pages/CodeLesson'))
const CodeProject = lazy(() => import('./pages/CodeProject'))
const Flashlight = lazy(() => import('./labs/Flashlight'))
const FilterLab = lazy(() => import('./labs/FilterLab'))
const Vision = lazy(() => import('./labs/Vision'))
const LogicLab = lazy(() => import('./labs/LogicLab'))
const CircuitAnalysis = lazy(() => import('./labs/CircuitAnalysis'))
const PowerSupply = lazy(() => import('./labs/PowerSupply'))
const PortablePower = lazy(() => import('./labs/PortablePower'))
const FaultFinder = lazy(() => import('./labs/FaultFinder'))
const PowerGrid = lazy(() => import('./labs/PowerGrid'))
const RadioTuner = lazy(() => import('./labs/RadioTuner'))
const Metronome = lazy(() => import('./labs/Metronome'))
const BitMemory = lazy(() => import('./labs/BitMemory'))
const SoundSwitch = lazy(() => import('./labs/SoundSwitch'))
const SteadyArm = lazy(() => import('./labs/SteadyArm'))
const CircuitBoard = lazy(() => import('./labs/CircuitBoard'))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** The path being followed, or the list if none is chosen yet. */
function MyPath() {
  const [p] = useProgress()
  return <Navigate to={trackHref(activeTrack(p))} replace />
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
          <Route path="path" element={<MyPath />} />
          <Route path="paths" element={<Paths />} />
          <Route path="paths/:id" element={<TrackRoute />} />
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
          <Route path="theory/schematics" element={<Schematics />} />
          <Route path="theory/kirchhoff" element={<Kirchhoff />} />
          <Route path="theory/thevenin" element={<Thevenin />} />
          <Route path="theory/diodes" element={<Diodes />} />
          <Route path="theory/zener" element={<Zener />} />
          <Route path="theory/rectifiers" element={<Rectifiers />} />
          <Route path="theory/batteries" element={<Batteries />} />
          <Route path="theory/regulators" element={<Regulators />} />
          <Route path="theory/multimeter" element={<Multimeter />} />
          <Route path="theory/soldering" element={<Soldering />} />
          <Route path="theory/fault-finding" element={<FaultFinding />} />
          <Route path="theory/bench-safety" element={<BenchSafety />} />
          <Route path="theory/ac-signals" element={<AcSignals />} />
          <Route path="theory/inductors" element={<Inductors />} />
          <Route path="theory/impedance" element={<Impedance />} />
          <Route path="theory/transformers" element={<Transformers />} />
          <Route path="theory/distance-sensors" element={<DistanceSensors />} />
          <Route path="theory/relays" element={<Relays />} />
          <Route path="theory/stepper-motors" element={<StepperMotors />} />
          <Route path="theory/h-bridges" element={<HBridges />} />
          <Route path="theory/pixel-displays" element={<PixelDisplays />} />
          <Route path="theory/op-amps" element={<OpAmps />} />
          <Route path="theory/comparators" element={<Comparators />} />
          <Route path="theory/timer-555" element={<Timer555Lesson />} />
          <Route path="theory/flip-flops" element={<FlipFlops />} />
          <Route path="theory/mosfets" element={<Mosfets />} />
          <Route path="theory/feedback" element={<Feedback />} />
          <Route path="theory/pcb-design" element={<PcbDesign />} />
          <Route path="theory/web-requests" element={<WebRequests />} />
          <Route path="theory/python-decisions" element={<Navigate to="/theory/python-loops" replace />} />
          <Route path="theory/:id" element={<CodeLesson />} />
          <Route path="pi/arduino-vs-pi" element={<ArduinoVsPi />} />
          <Route path="pi/python-gpio" element={<PythonGpio />} />
          <Route path="pi/serial" element={<PiSerial />} />
          <Route path="projects/flashlight" element={<Flashlight />} />
          <Route path="projects/active-filter" element={<FilterLab />} />
          <Route path="projects/vision-tracker" element={<Vision />} />
          <Route path="projects/logic-lab" element={<LogicLab />} />
          <Route path="projects/circuit-analysis" element={<CircuitAnalysis />} />
          <Route path="projects/power-supply" element={<PowerSupply />} />
          <Route path="projects/portable-power" element={<PortablePower />} />
          <Route path="projects/fault-finder" element={<FaultFinder />} />
          <Route path="projects/power-grid" element={<PowerGrid />} />
          <Route path="projects/radio-tuner" element={<RadioTuner />} />
          <Route path="projects/metronome" element={<Metronome />} />
          <Route path="projects/bit-memory" element={<BitMemory />} />
          <Route path="projects/sound-switch" element={<SoundSwitch />} />
          <Route path="projects/steady-arm" element={<SteadyArm />} />
          <Route path="projects/circuit-board" element={<CircuitBoard />} />
          {['launch-countdown', 'morse-lamp', 'guessing-game', 'sensor-log'].map(id => <Route key={id} path={`projects/${id}`} element={<CodeProject key={id} id={id} />} />)}
          <Route path="projects/:id" element={<ProjectRoute />} />
          <Route path="workbench" element={<WorkbenchPage />} />
          <Route path="glossary" element={<Glossary />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
