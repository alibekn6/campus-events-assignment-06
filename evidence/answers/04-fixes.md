# 04 – Fixes applied to the code-based implementation

Scope: `repo/code-based` only, against `repo/docs/CONTRACT.md` version 2 (C1–C5). Rules, rule order and message
texts are unchanged. No git was used and no dependency was added (`package.json` and `package-lock.json` are unchanged).
Not applied, as agreed: R7, R8, R9, R11, R12, R13.

Environment: Node.js v26.0.0, npm 11.12.1, Vitest 5.1.0, Vite 8.3.8, TypeScript 6.0.3.

## Summary

| Fix | Finding / clarification | Files | Main tests |
|---|---|---|---|
| 1 | C1 | `src/validation.ts` | `validation.test.ts` "C1: …", `main.test.ts` "names with whitespace (C1)" |
| 2 | C2, C3 | `src/validation.ts`, `src/main.ts` | `main.test.ts` "link parameter …", "Reset (C3)" |
| 3 | C5, R1, R10 | `src/validation.ts`, `src/messages.ts`, `src/main.ts` | `main.test.ts` "C5: …" (3 tests), `validation.test.ts` "parseLinkEvent" |
| 4 | R2 | `index.html`, `src/main.ts` | `main.test.ts` "page start" (3 tests) |
| 5 | R5, R6, C4 | `src/main.ts` | `main.test.ts` "unexpected failures (C4)" (3 tests) |
| 6 | R14 | `vite.config.ts` | checked in `dist/index.html` after `npm run build`, dev server checked by hand |
| 7 | R3, R4 | `src/main.test.ts`, `README.md` | T1–T10 through the form + mutation check below |

Test count: 81 before, **110** now. All pass.

## Fix 1 (C1): every run of whitespace becomes one space

- **Changed:** `src/validation.ts`, `cleanName`. Old version: `raw.trim().replace(/ {2,}/g, ' ')`. New version:
  `raw.replace(/\s+/gu, ' ').trim()`. JavaScript `\s` matches spaces, tabs, line breaks, the no-break space U+00A0
  and the other Unicode space characters. The comment on `ValidRequest.name` was updated too. `nameKey` uses
  `cleanName`, so duplicate detection follows the same cleaning.
- **Tests:**
  - `validation.test.ts`: tab, no-break space and a mix of `\n \r\n\t ` all clean to `Dana Akhmetova`.
    `validateRequest` with `Dana\tAkhmetova` returns the valid name `Dana Akhmetova`. `nameKey` handles the no-break space.
  - `main.test.ts`: through the form, a name with a tab, with a no-break space, and with a line break plus spaces
    each gets `CONFIRMED` with the message for `Dana Akhmetova`. The new table row shows `Dana Akhmetova`.
    `Dana\tAkhmetova` sent after `Dana Akhmetova` gets `DUPLICATE`.

## Fix 2 (C2, C3): default event E1, unknown link ID, Reset

- **Changed:**
  - `src/validation.ts`, `parseLinkEvent(search, knownIds, defaultId)`. It returns
    `{ selectedId, notFound }`:
    - no parameter, or an empty one: `defaultId`
    - a known ID: that ID
    - anything else: `selectedId: null`, `notFound: true`
  - `src/main.ts`, `start()`:
    - New constant `DEFAULT_EVENT_ID = 'E1'`.
    - The selection is applied from `parseLinkEvent`. When nothing is selected, the request is sent with the
      select's empty value, so rule 3 gives `UNKNOWN_EVENT` until the user chooses an event.
    - The old `linkEventId` fallback (the raw link value used as the event ID) is removed.
  - Reset handler: restores the sample data, clears the result box, and clears `#name` and `#seats`. It does not
    touch `#event`.
- **Tests (`main.test.ts`):**
  - No `?event=`: E1 is selected, there is no note, and a request without choosing gets `CONFIRMED` for E1.
  - `?event=E2` preselects E2.
  - `?event=E9`:
    - Nothing is selected, and two requests get `UNKNOWN_EVENT`.
    - After E2 is chosen, the request gets `CONFIRMED` and the note is hidden.
    - After Reset, the selection is still empty and a request still gets `UNKNOWN_EVENT`.
  - Reset clears the result, the name and the seats fields. The selected E3 stays selected, and the E2 seats and
    the waiting list are restored.
  - Same sequence after Reset gives the same answers (AC6).
  - Unit tests in `validation.test.ts` cover all `parseLinkEvent` cases.

## Fix 3 (C5, R1, R10): the value of `?event=` is never displayed or kept

- **Changed:**
  - `src/messages.ts`: `linkNote(eventId)` is replaced by the constant
    `LINK_NOT_FOUND_NOTE = 'The event in the link was not found. Choose an event from the list.'`.
  - `src/validation.ts`, `parseLinkEvent`: it no longer returns the raw value.
  - `src/main.ts`: it writes the fixed note with `textContent` and hides the note when the user changes the event.
  - No variable in `main.ts` holds the link value.
- **Tests (`main.test.ts`):**
  - `?event=E9`: the note text is exactly the fixed text, and `E9` appears nowhere in the page text.
  - `?event=<img src=x onerror=alert(1)><b id="injected">x</b>`:
    - No `<img>` and no `#injected` are created, and the note has no child elements.
    - `onerror` appears neither in `body.textContent` nor in `body.innerHTML`.
    - A request still gets `UNKNOWN_EVENT`.
  - The R10 spoofing text (`… pay 5000 KZT at evil.example`) is not shown.
  - `validation.test.ts`: the `parseLinkEvent` result for a markup value does not contain it.

## Fix 4 (R2): no native submit before or without the script

- **Changed:**
  - `index.html`: `#request` and `#reset` are rendered `disabled`. The `name` attributes of `#event`, `#name` and
    `#seats` are removed. A short HTML comment explains why.
  - `src/main.ts`:
    - `start()` enables both buttons as its last step.
    - The call is now `try { start(); } catch (err) { … }`. The catch writes `ERROR` and
      `Something went wrong. Your request was not saved.` into `#result-code` / `#result-message` when those
      elements exist. The buttons stay disabled.
- **Tests (`main.test.ts`, "page start"):**
  - The raw `index.html` has both buttons disabled and no `name` attribute on the three fields.
  - After `start()` both buttons are enabled and the sample data is drawn: seats left E1 3, E2 2, E3 10, E4 0,
    2 request rows.
  - With `#events` removed from the shell, `start()` throws. The result box shows `ERROR` and the message, and
    both buttons stay disabled.
- **Not tested:** a real browser with the script blocked. The native-submit behaviour itself is browser behaviour.
  jsdom only lets me check the attributes that prevent it.

## Fix 5 (R5, R6, C4): state is replaced last; failures show ERROR and the old tables

- **Changed (`src/main.ts`):**
  - `renderEvents` / `renderRequests` became `eventsTable(...)` / `requestsContent(...)`. They build elements and
    do not touch the page.
  - The new `renderTables(state)` builds both tables first and then puts them into the page.
  - Submit handler order:
    1. `submitRequest` (rules and message)
    2. `renderTables(next)`
    3. `showResult(...)`
    4. `state = next`, last
  - Reset order:
    1. `initialState()`
    2. `renderTables(fresh)`
    3. clear the result
    4. clear the name and seats fields
    5. `state = fresh`, last
  - Both handlers catch any error and call the new `showFailure(err)`. It logs the error, draws the tables again
    from the kept `state` (a second failure there is caught and logged), and shows `ERROR` with the contract message.
- **Tests (`main.test.ts`, "unexpected failures (C4)"):**
  - **Failure inside the rules:** `submitRequest` is mocked to throw. The page shows `ERROR` and the message, and
    E1 seats left and the row count are unchanged.
  - **Failure after the rules have run (new, R5):**
    - Setup: confirm `E2, Timur Bekov, 2`. Then the next `document.createElement('table')` is made to throw, and
      `E2, Aliya Nurlan, 1` is sent. The rules accept this request as WAITLISTED; drawing the tables then fails.
    - Expected and observed: `ERROR` + message, E2 seats left 0, waiting list `0 / 1`, 3 rows.
    - Sending the same request again gives `WAITLISTED` number 1 (not `DUPLICATE`), so the request was really
      not saved.
  - **Failure during Reset:** after T1, the next table creation is made to throw and Reset is clicked. The page
    shows `ERROR`, E1 seats left stays 1 and there are still 3 rows. A repeat of T1 gives `DUPLICATE`, so the old
    state was kept.

## Fix 6 (R14): Content-Security-Policy in the production build only

- **Changed (`vite.config.ts`):**
  - New plugin `contentSecurityPolicy()`, named `campus-events-csp`, with `apply: 'build'`.
  - Its `transformIndexHtml(html)` inserts the tag below `<meta charset="UTF-8" />`. If that line is missing, the
    build fails rather than ship without a CSP. The tag is
    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">`.
  - I used a string insert instead of Vite's tag descriptor, because the descriptor wrote the quotes as `&#39;`.
- **Checked:**
  - **Build output:** `dist/index.html` line 5 is exactly the tag above. The built page has no inline `<script>`,
    no `<style>` and no `style=` attributes. The built JS has no `eval`, `new Function` or `.style.`. So the policy
    does not block the page's own script or CSS.
  - **Dev server:** I started `vite` on port 5199. `GET /` returned the page **without** the CSP meta, and
    `GET /src/main.ts` returned 200. Then I stopped the server.
- **Not done:** I did not load the built page in a real browser to watch the CSP console. There is no automated
  test for the plugin; it is checked with `grep` on `dist/index.html`.

## Fix 7 (R3, R4): tests through the page, README

- **Changed (`src/main.test.ts`, rewritten):**
  - **T1–T10:** each case from `docs/TEST-CASES.md` runs through the form, starting from a fresh page or after the
    previous cases in its chain. Each case checks the code and the message in the result box, the "Seats left" of
    the event in the Events table, and the number of rows in the Requests table.
    - T4 and T5 also check the waiting-list column (`1 / 1`), and T4 checks the "Waitlisted" status cell.
    - T6 runs all four seat values.
    - T8 runs all three names.
    - T10 opens with `?event=E9`, then Reset, then T1.
  - **Other page tests:** the fix 1–5 tests above, plus a valid name with an apostrophe (`O'Brien`), which must
    appear as text with no child elements in the result and the table.
  - **Source scan:** `import.meta.glob` reads every non-test `src/*.ts` as raw text and fails on `innerHTML`,
    `outerHTML`, `insertAdjacentHTML` or `document.write`. This scan is needed for the "innerHTML in the link note"
    mutation. The note is now a fixed text, so writing it with `innerHTML` gives exactly the same page, and no
    behaviour test can tell the difference. A comment in `main.ts` that contained the word was reworded.
- **Changed (`README.md`):**
  - Feature text updated for C1–C5, the disabled buttons and the CSP.
  - The Test section now lists exactly what `npm test` covers, and what it does not: a real browser, the CSP in
    the build, layout widths, and the Playwright runner `tests-common/run_common_tests.py`.
  - The Files section is updated.
- **Mutation check:** run on a copy in a scratch folder outside the repo (`node_modules` symlinked). For each
  mutation, one change was made in the copy and the whole `npx vitest run` was run:

| Mutation (scratch copy) | Result | Failing test(s) |
|---|---|---|
| Link note written with `innerHTML` instead of `textContent` | 1 failed / 109 passed | source scan (production sources never write markup) |
| Link note also shows the raw `?event=` value | 3 failed | the three C5 tests |
| Result message via `innerHTML` (old M1) | 1 failed | source scan |
| Table cells via `innerHTML` (old M3) | 1 failed | source scan |
| `state = next` before rendering in submit (old M4) | 1 failed | failure after the rules have run |
| `state = fresh` before rendering in Reset | 1 failed | failure during Reset |
| Reset does not clear name and seats | 1 failed | Reset (C3) |
| Wrong "Seats left" for E3 (old M6) | 2 failed | T9, start() renders the sample data |
| Old name cleaning (spaces only) | 5 failed | C1 unit and page tests |
| E1 not selected without `?event=` | 1 failed | C2 default |
| `#request` not disabled in `index.html` | 2 failed | both "page start" button tests |
| Submit errors not caught (`catch` removed) | 2 failed | both submit failure tests |

All three mutations named in the task now fail at least one test: the link note via `innerHTML`, the wrong
"Seats left" for E3, and state saved before a failure.

## What I could not do / notes

- Everything was tested in jsdom and the Vite dev server (HTTP only). I did not use a real browser, and I did not
  run `tests-common/run_common_tests.py` (Playwright). I read that runner: it waits for `#request` to be visible
  and uses `page.click`, which waits for the button to be enabled, so the disabled-until-start buttons should not
  break it. I did not run it to confirm.
- `src/seatRequest.test.ts` still runs T1–T10 against the pure `submitRequest` as well. I did not change it.
- `dist/` was rebuilt by `npm run build` (it is in `.gitignore`).

## Output tails

`npm test`:

```
 Test Files  5 passed (5)
      Tests  110 passed (110)
   Start at  18:20:58
   Duration  744ms (environment 82%, transform 8%, tests 7%, import 2%, worker 1%)

npm test exit: 0
```

`npm run typecheck`:

```
> campus-events@0.1.0 typecheck
> tsc --noEmit

npm run typecheck exit: 0
```

`npm run build`:

```
> campus-events@0.1.0 build
> tsc --noEmit && vite build

vite v8.3.8 building client environment for production...
transforming...
✓ 10 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                 2.50 kB │ gzip: 0.93 kB
dist/assets/index-DB5YxIjk.css  2.44 kB │ gzip: 1.00 kB
dist/assets/index-BlE9eNsn.js   6.87 kB │ gzip: 2.64 kB

✓ built in 31ms
npm run build exit: 0
```

`dist/index.html`, line 5:

```
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">
```
