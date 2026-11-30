# Campus Events (code-based)

A small single-page web app for four fictional campus club events. It implements
the **Seat request** feature from `../docs/CONTRACT.md` (version 2, including clarifications C1-C5).

## What the feature does

- Pick an event, type a name and the number of seats (1 to 3), press
  **Request seats**. The result box shows the result code and the message:
  `CONFIRMED`, `WAITLISTED` (with the position), or a rejection
  (`INVALID_NAME`, `INVALID_SEATS`, `UNKNOWN_EVENT`, `EVENT_CLOSED`,
  `DUPLICATE`, `EVENT_FULL`). The rules are checked in the contract order and the
  messages are exactly the contract texts. A name is cleaned before the check:
  every run of whitespace (spaces, tabs, line breaks, no-break spaces) becomes one
  space, so `Dana<Tab>Akhmetova` is accepted as `Dana Akhmetova` (C1).
- The Events table (ID, title, capacity, seats left, waiting list `used / limit`,
  registration) and the Requests table update after every request. A rejected
  request changes nothing.
- **Reset** restores the sample data, clears the result box and clears the name
  and seats fields. It does not change the selected event (C3).
- Without `?event=` the page selects E1 (C2). `?event=E2` in the link preselects
  E2. Any other value (for example `?event=E9`) selects nothing, so a request gives
  `UNKNOWN_EVENT` until the user chooses an event. The value from the link is
  never shown and not kept; the page shows the fixed note "The event in the link
  was not found. Choose an event from the list." (C5).
- An unexpected failure shows the code `ERROR` and the message `Something went
  wrong. Your request was not saved.`; the data and the tables stay as they were
  (C4). The new state is stored only after the rules, the message, the new tables
  and the result box have all been produced; the same holds for Reset.
- Both buttons are disabled in `index.html` and are enabled at the end of
  `start()`, and the form fields have no `name` attribute, so the form cannot be
  submitted natively (which would put the name into the URL) before the script
  runs or if it fails to start. If `start()` fails, the result box shows the
  failure message.
- State lives only in the memory of the open page: no localStorage, no network.
  Reloading the page starts again from the sample data.
- Typed text is only ever shown as plain text (`textContent`), never as markup.

Stack: Vite + TypeScript, no UI framework, no runtime dependencies. The page
makes no network calls. The production build (`dist/index.html`) carries a
Content-Security-Policy `<meta>` (`default-src 'none'; script-src 'self';
style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'`), added by a
small plugin in `vite.config.ts`. The dev server does not get it, so hot reload keeps working.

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
npm test          # unit tests and page tests (Vitest + jsdom)
npm run typecheck # TypeScript type check only
```

What `npm test` covers:

- Unit tests of the modules: sample data, validation (rules 1-2, name cleaning,
  the `?event=` parameter), the core rules 3-8 and their order, the texts, and
  T1-T10 against the pure `submitRequest` function (all output fields).
- Page tests (`src/main.test.ts`, the real `index.html` and `main.ts` in jsdom):
  every case T1-T10 from `../docs/TEST-CASES.md` is run through the form. Each one
  checks the code and the message in the result box, the "Seats left" column of the
  Events table and the number of rows in the Requests table (T4/T5 also check the
  waiting-list column). The page tests also cover the default event, `?event=E2`,
  unknown and markup/spoofing values in `?event=` (no element created, the value
  is never shown), names with tabs and no-break spaces, Reset (data, result,
  fields, selected event, AC6), the disabled buttons before start and a failing
  start, failures inside the rules, failures after the rules have run (while the
  tables are drawn) and during Reset, and a scan of the production sources for
  `innerHTML`, `outerHTML`, `insertAdjacentHTML` and `document.write`.

What `npm test` does not cover: a real browser (jsdom only), the Content-Security-Policy
in the build (check `dist/index.html` after `npm run build`), layout widths, and the
Playwright runner `../tests-common/run_common_tests.py` (run separately).

## Build

```sh
npm run build     # type check + production build into dist/
npm run preview   # serve the built dist/ folder locally
```

The build uses relative paths (`base: './'`), so `dist/` works from any sub-path.

## Files

- `index.html`: page shell: the form (`#event`, `#name`, `#seats`, `#request`, `#reset`;
  fields without `name`, buttons disabled until the script starts), the link note
  (`#link-note`), the result box (`#result-code`, `#result-message`) and the two table containers
- `vite.config.ts`: Vite/Vitest settings and the build-only Content-Security-Policy plugin
- `src/data.ts`: typed sample data, `seatsLeft(event, requests)` and `waitlistCount(event, requests)`
- `src/validation.ts`: input validation only (rules 1 and 2): raw strings in, a typed
  valid request (cleaned name, seats 1/2/3) or `INVALID_NAME` / `INVALID_SEATS` out;
  also reads the `?event=` link parameter (`parseLinkEvent`: the event to select, or
  "not found"; the raw value is not returned)
- `src/registration.ts`: core rules 3 to 8 as pure functions,
  `register(state, validRequest) -> { state, result }`; no DOM, no text
- `src/messages.ts`: the user-facing text for each result code (exact contract texts),
  the failure code and message, and the fixed link note
- `src/seatRequest.ts`: pure glue `submitRequest(state, rawInput) -> { state, output }`
  that runs validation, the rules and the messages and returns the contract output
  (`ok`, `code`, `message`, `seatsLeft`, `waitlistPosition`)
- `src/main.ts`: DOM only: reads the form, calls `submitRequest`, renders the result box
  and the tables (`#events-table`, `#requests-table`) with `createElement`/`textContent`;
  stores the new state last and shows `ERROR` on an unexpected failure
- `src/style.css`: plain CSS, system font, works from 390 px to 1280 px wide
- Tests: `src/data.test.ts` (sample data), `src/validation.test.ts` (rules 1-2, link parameter),
  `src/registration.test.ts` (rules 3-8 and their order), `src/seatRequest.test.ts`
  (T1-T10, output fields, AC6), `src/main.test.ts` (the page in jsdom: T1-T10 through the form,
  link parameter, names with whitespace, Reset, failures, disabled buttons, source scan)
