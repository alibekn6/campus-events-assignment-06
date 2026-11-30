Create the starting version of a small web app called "Campus Events" in the folder
<repo>/code-based (create it; work only inside this folder).

Read <repo>/docs/CONTRACT.md first, but build ONLY the starting point:
a single page that lists the four fictional sample events from the "Sample data" table (ID, event, capacity,
seats left, waiting list as "used / limit", registration open or closed) and, under it, the list of the requests
that exist at the start. Do NOT build the seat request form, the rules or the Reset button: that feature is added
in the next step and must not be in this version.

Stack and rules:
- Vite + TypeScript, no UI framework, no runtime dependencies. Dev dependencies only: vite, typescript, vitest, jsdom.
  Exact versions in package.json (no ^ or ~), commit-ready package-lock.json.
- npm scripts: dev, build (type check + vite build), preview, test (vitest run), typecheck (tsc --noEmit).
- vite.config.ts must set base: './' so the built page works from any sub-path.
- src/data.ts: typed sample data (events and starting requests) and a pure function seatsLeft(event, requests).
- src/main.ts: renders the two tables into index.html. Build the DOM with createElement/textContent only,
  never innerHTML with data.
- src/data.test.ts: a few unit tests for the sample data and seatsLeft (E1 = 3, E2 = 2, E3 = 10, E4 = 0).
- Plain, readable CSS in src/style.css (system font, works at 390 px and 1280 px width). No external fonts, CDNs or network calls.
- README.md in code-based/: what it is, requirements (Node version you used), install, run, test, build commands.
- Do not use git. Do not create files outside code-based/.

When done, run: npm install, npm test, npm run build. In your final answer list every file you created with one line
about it, and paste the exact tail of the test and build output.
