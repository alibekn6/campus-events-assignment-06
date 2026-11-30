# Campus Events (code-based, starting version)

A small single-page web app that lists four fictional campus club events and the
seat requests that exist at the start. For each event it shows the ID, title,
capacity, seats left, waiting list (`used / limit`) and whether registration is
open or closed. Below that is the list of requests.

This is the starting point only. The seat request form, the request rules and
the Reset button described in `../docs/CONTRACT.md` are added in the next step.

Stack: Vite + TypeScript, no UI framework, no runtime dependencies. All data is
in `src/data.ts`. The page makes no network calls.

## Requirements

- Node.js 26.0.0 (built and tested with this version) and npm 11.12.1

## Install

```sh
npm install
```

## Run (development server)

```sh
npm run dev
```

Open the URL that Vite prints (usually http://localhost:5173).

## Test

```sh
npm test          # unit tests (Vitest)
npm run typecheck # TypeScript type check only
```

## Build

```sh
npm run build     # type check + production build into dist/
npm run preview   # serve the built dist/ folder locally
```

The build uses relative paths (`base: './'`), so `dist/` works from any sub-path.

## Files

- `index.html`: page shell with the two table containers
- `src/data.ts`: typed sample data and the pure function `seatsLeft(event, requests)`
- `src/main.ts`: renders the events and requests tables (DOM built with `createElement`/`textContent`)
- `src/style.css`: plain CSS, system font, works from 390 px to 1280 px wide
- `src/data.test.ts`: unit tests for the sample data and `seatsLeft`
