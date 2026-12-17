# Spark Lab

A laptop-first web app for learning electronics, from first circuit to Arduino and Raspberry Pi projects.

This first version has:

- **Home**, with the next lesson or project and a Simulate / Build for real switch.
- **Learning path**: six levels; Level 1 content is live, the rest is listed as coming soon.
- **Theory: Ohm's law**, with voltage and resistance sliders and a three-question quiz.
- **Project: Blink an LED**, a six-step walkthrough with an in-browser simulator. The sketch is editable: the simulator runs a small subset of Arduino code (`pinMode`, `digitalWrite`, `delay`, integer constants) and highlights the line being run.
- **Parts and glossary**, searchable and filterable.

Progress is saved in the browser (localStorage). There are no accounts or server.

## Run it

```bash
npm install
npm run dev     # open the printed localhost URL
npm test        # simulator tests
npm run build   # static site in dist/
```

## Workbench

Every project has a **Build it yourself** view, and `/workbench` is a free bench with challenges (including a transistor switch). Pick a part on the left, click holes to plug it in, and the app checks the circuit by comparing which holes end up connected (`src/sim/build.ts`). Challenges live in `src/content/builds.ts`.
