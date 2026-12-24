# Spark Lab

Spark Lab teaches electronics and programming through 62 guided projects and 97 interactive lessons. Learners can complete all 388 project steps in a browser. Every Arduino and Raspberry Pi project ends with coding challenges, the last of which is a whole program written from nothing.

Everything sits in 11 courses, and each lesson and project belongs to exactly one of them. A path is a route through those courses. Every path starts with Foundations, goes through the shared courses it needs, and ends in a speciality: technician, electrical, embedded systems, robotics, connected devices, edge AI, or signals and radio. Finish a course on one path and it's finished on all of them. A separate route covers the full course.

## Run locally

Use Node.js 24 and npm. From the project root run

```sh
npm ci
npm run dev
```

Open the URL Vite prints. The app uses hash routing and can be served as static files from `dist/` after a production build.

## Try it

- Open `#/paths`, choose a path and make it yours. The dashboard then shows your next lesson or project.
- Never programmed before? Start at `#/theory/code-first-program` for Arduino C++ or `#/theory/python-basics` for Python. Write code in the page, run it and get it checked.
- Log in to a pretend Raspberry Pi at `#/projects/pi-server`, sort screws from washers at `#/projects/sorting-camera`, design a chip at `#/projects/chip-designer`, or keep a drone level at `#/projects/drone-hover`.
- Diagnose broken circuits with a virtual multimeter at `#/projects/fault-finder`, or design a supply at `#/projects/power-supply`.
- Route a two-layer circuit board at `#/projects/circuit-board`, tune a control loop at `#/projects/steady-arm`, or program a rover that explores a room at `#/projects/rover`.
- Start at `#/projects/blink-led`. Identify LED polarity, follow the wiring guide or use the prepared circuit, run the sketch, then edit its timing. The project toolbar can hide navigation on laptops. Escape restores it.
- Finish a project’s own steps to reach its challenges. Press Run and your code is tried in several situations, such as a held button or a cold room. Any code that does the job passes.
- Try `#/projects/flashlight` to investigate parallel branches and current without programming.
- Open `#/workbench` for free building, component measurements and 14 wiring challenges. Select a part and tap the holes, or drag with a mouse. Select an existing part to edit it. Use R to rotate, Delete to remove and Escape to clear a selection. Use Undo and Redo to revisit edits.
- Open `#/workbench?circuit=divider` to measure A0. Select a resistor, change its resistance, then probe another hole. Use `#/workbench?circuit=led-test` to drive D13 and compare currents.
- Compare the two oscilloscope traces at `#/projects/active-filter`. Add a load, then see how a buffer changes the response.
- At `#/projects/vision-tracker`, adjust a colour mask, reject small detections, program a GPIO indicator and download the resulting Raspberry Pi script.

## Scope

Progress, bookmarks, sketches, experiment settings and circuits are saved in local storage on the current browser and origin. Clearing site data removes these saves. There is no account or cloud sync.

The Arduino and Python interpreters implement the subset used in the lessons. They simulate hardware and web requests locally. The app does not upload sketches to physical boards. The vision project processes generated frames locally and requires no camera permission.

The meter models ideal DC sources, resistive networks and approximate forward drops. The scope models steady-state signals and an ideal buffer. These teaching models cannot certify physical wiring or component ratings. Use the project’s **Build for real** guide and check the specific hardware before connecting power. Project cover illustrations are decorative. The interactive diagrams show the intended connections.

## Development

```sh
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Playwright builds and previews the app on port 5182. The browser suite covers all project walkthroughs, the learning paths, the coding, circuit, power, bench and control lessons, layout checks at multiple widths, selected accessibility checks, saved progress, workbench scrolling and measurements.

- `src/content/path.ts` defines the lessons, the projects and the 11 courses that hold them, along with progress calculations. Put each new lesson or project in exactly one course. The tests fail if one is missing or appears twice.
- `src/content/tracks.ts` defines the paths as lists of courses. To teach the same thing on two paths, share the course. Don't copy the lesson.
- `src/components/Lesson.tsx` shows a lesson one step at a time. `lessonSteps.tsx` cuts a page into steps: each `h2` in a `Prose` starts a reading step, and each `TryIt` or coding exercise is a step of its own. Wrap an experiment that has its own component in `Activity`. Text without a heading at the very end appears when the lesson is complete.
- `src/components/LessonKit.tsx` contains the shared parts for experiments that must be completed.
- `src/content/coding/` contains the programming lessons and the projects that are all code. Each exercise has a starter, a solution and hidden checks. `coding.test.ts` proves the starter fails and the solution passes. `theory.ts` holds the exercises that sit inside theory lessons.
- `src/content/projects.ts`, `tasks.ts`, `builds.ts` and `wiring.ts` define programming projects, checks, circuits and guided placements. The projects that use extra kit parts, such as a relay or an OLED, are in `kitprojects.tsx`, `kitsketches.ts` and `kittasks.ts`.
- `src/content/challenges/` contains the coding challenges added to those projects. `src/sim/marker.ts` runs an answer on the project’s circuit, faster than real time, through scripted scenes of button presses, sensor readings and page visits, and looks only at what the pins, screens and messages did. `tasks.test.ts` proves each starter fails and each solution passes.
- `src/labs/` contains the projects with their own simulator, such as the flashlight, power supply, radio tuner and circuit board.
- `src/sim/` contains the interpreters, circuit checks, virtual instruments and image processing.
- `src/components/hardware/` contains the SVG hardware models and placement geometry.
- [Artwork notes](docs/artwork.md) record the cover illustration prompts.
