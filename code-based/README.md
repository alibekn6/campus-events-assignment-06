# Campus Events (code-based)

A small single-page web app for four fictional campus club events. It implements
the **Seat request** feature from `../docs/CONTRACT.md`.

## What the feature does

- Pick an event, type a name and the number of seats (1 to 3), press
  **Request seats**. The result box shows the result code and the message:
  `CONFIRMED`, `WAITLISTED` (with the position), or a rejection
  (`INVALID_NAME`, `INVALID_SEATS`, `UNKNOWN_EVENT`, `EVENT_CLOSED`,
  `DUPLICATE`, `EVENT_FULL`). The rules are checked in the contract order and the
  messages are exactly the contract texts.
- The Events table (ID, title, capacity, seats left, waiting list `used / limit`,
  registration) and the Requests table update after every request. A rejected
  request changes nothing.
- **Reset** restores the sample data and clears the result box.
- `?event=E2` in the link preselects E2. An ID that is not in the list (for
  example `?event=E9`) selects nothing; that ID is used for the request (giving
  `UNKNOWN_EVENT`) until the user chooses an event.
- State lives only in the memory of the open page: no localStorage, no network.
  Reloading the page starts again from the sample data.
- Typed text is only ever shown as plain text (`textContent`), never as markup.

Stack: Vite + TypeScript, no UI framework, no runtime dependencies. The page
makes no network calls.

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
npm test          # unit and DOM tests (Vitest + jsdom), including T1-T10
npm run typecheck # TypeScript type check only
```

## Build

```sh
npm run build     # type check + production build into dist/
npm run preview   # serve the built dist/ folder locally
```

The build uses relative paths (`base: './'`), so `dist/` works from any sub-path.

## Files

- `index.html`: page shell: the form (`#event`, `#name`, `#seats`, `#request`, `#reset`),
  the result box (`#result-code`, `#result-message`) and the two table containers
- `src/data.ts`: typed sample data, `seatsLeft(event, requests)` and `waitlistCount(event, requests)`
- `src/validation.ts`: input validation only (rules 1 and 2): raw strings in, a typed
  valid request (cleaned name, seats 1/2/3) or `INVALID_NAME` / `INVALID_SEATS` out;
  also reads the `?event=` link parameter
- `src/registration.ts`: core rules 3 to 8 as pure functions,
  `register(state, validRequest) -> { state, result }`; no DOM, no text
- `src/messages.ts`: the user-facing text for each result code (exact contract texts)
- `src/seatRequest.ts`: pure glue `submitRequest(state, rawInput) -> { state, output }`
  that runs validation, the rules and the messages and returns the contract output
  (`ok`, `code`, `message`, `seatsLeft`, `waitlistPosition`)
- `src/main.ts`: DOM only: reads the form, calls `submitRequest`, renders the result box
  and the tables (`#events-table`, `#requests-table`) with `createElement`/`textContent`
- `src/style.css`: plain CSS, system font, works from 390 px to 1280 px wide
- Tests: `src/data.test.ts` (sample data), `src/validation.test.ts` (rules 1-2, link parameter),
  `src/registration.test.ts` (rules 3-8 and their order), `src/seatRequest.test.ts`
  (T1-T10, output fields, AC6), `src/main.test.ts` (the page in jsdom: form, link, Reset,
  markup in the name, unexpected failure)
