# 03 – Review of the code-based "Seat request" implementation

Scope: `repo/code-based` (source, tests, config, README), checked against `repo/docs/CONTRACT.md` and
`repo/docs/TEST-CASES.md`. This was a review only. Nothing inside `repo/` was changed.

## How the review was done

- I read every tracked file in `code-based/`: `index.html`, `README.md`, `package.json`, `tsconfig.json`,
  `vite.config.ts`, `.gitignore`, `src/*.ts` and the test files, plus the contract and the test cases.
- I copied `code-based/` (including `node_modules`) to a scratch folder **outside the repo** and ran these
  there, so that no cache or build files were written into the repo:
  - `npm test`: **5 files, 81 tests, all passed** (Vitest 5.1.0, Node 26.0.0, npm 11.12.1)
  - `npm run typecheck`: **no errors**
  - `npm audit`: **found 0 vulnerabilities**
- **Edge-case probe (in the scratch copy only):** a temporary test file that called `submitRequest`,
  `parseLinkEvent` and the page (`main.ts` in jsdom) with edge inputs. Results are quoted in the findings.
- **Mutation check (in the scratch copy only):** I made small, deliberate bugs in `main.ts` and ran the whole
  test suite again to see if any test catches them. Results:

| Mutation in `main.ts` (scratch copy) | Result of `npm test` |
|---|---|
| M1: result message written with `innerHTML` instead of `textContent` | 81/81 pass (not caught) |
| M2: link note written with `innerHTML` instead of `textContent` | 81/81 pass (not caught) |
| M3: table cells written with `innerHTML` instead of `textContent` | 81/81 pass (not caught) |
| M4: `state = next` committed, then an exception before `showResult` (for WAITLISTED) | 81/81 pass (not caught) |
| M5: Reset does not clear the result box | 1 test fails (caught) |
| M6: "Seats left" column shows a wrong value for E3 only | 81/81 pass (not caught) |

## Summary by dimension

| Dimension | Found anything? | Findings |
|---|---|---|
| 1. Correctness | Yes, minor only. The contract rules, their order, the messages, the output fields, Reset and the `?event=` behaviour are correct for every T1–T10 input. The findings are Unicode edge cases where the contract is unclear. | R7, R8, R9 |
| 2. Security | Yes | R1, R2, R10 |
| 3. Maintainability | Yes, low | R11, R12, R13 |
| 4. Testing | Yes | R3, R4, R5 |
| 5. Failure handling | Yes | R2, R6, R14 |

## Findings

### R1. Security / Testing: the `?event=` link text is shown on the page and no test protects it from becoming markup
- **Dimension:** Security (also Testing). **Severity:** medium.
- **Location:** `src/main.ts` lines 113, 116–119; `src/messages.ts` lines 24–26; `src/validation.ts` lines 67–75.
- **What is wrong:** `parseLinkEvent` keeps the raw value of `?event=` with no length or format limit. `main.ts`
  then shows it on the page inside the link note. It is safe today only because it is written with
  `textContent`. But this is the only place where a value from outside reaches the page without passing name
  validation, and no test covers it. If someone changes the link note to `innerHTML` (mutation M2), it becomes
  a DOM XSS that anyone can trigger with a link. All 81 tests still pass with that change. The T7 page test
  only puts the markup in the **name** field. Name validation rejects it before anything is shown, so that
  test does not exercise any rendering code.
- **How to check:** in the original code, open `?event=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E`. The link note
  text is `Event ID from the link: <img src=x onerror=alert(1)> (not in the list). Choose an event to replace it.`
  and 0 `<img>` elements are created, so it is safe now. Then apply M2
  (`linkNoteEl.innerHTML = ... linkNote(linkEventId)`) and run `npm test`: 81/81 still pass.
- **Suggested fix:** in `parseLinkEvent`, accept only a short ID shape, e.g. `/^[A-Za-z0-9]{1,8}$/`. Treat any
  other value as "no link ID", or show a note that does not repeat the value. Add a page test:
  `openPage('?event=<img src=x onerror=alert(1)>')`, then expect `document.querySelectorAll('img').length === 0`
  and expect the note to contain the text literally.
- **Confidence:** high. Confirmed by running the probe and mutation M2.

### R2. Security / Failure handling: before the script loads (or if it fails), "Request seats" submits the form natively and puts the student's name in the URL
- **Dimension:** Security / Failure handling. **Severity:** medium.
- **Location:** `index.html` lines 16 (`<form ... novalidate>` with no `action`/`method`), 19, 26, 30
  (`name="event"`, `name="name"`, `name="seats"`), 33 (`type="submit"`); `src/main.ts` line 138 (the submit
  handler is added only when `start()` runs).
- **What is wrong:** the module script runs only after it is downloaded. The form is visible and usable before
  that. It is also usable if `start()` throws, for example on a missing element (`byId`, line 84). In those
  cases a click on "Request seats" does a native GET submit to the same page:
  `?event=E1&name=Dana+Akhmetova&seats=2`. On a public host this puts a person's name into browser history,
  the server or CDN access logs and Referer headers. After the reload the page also reads `event=E1` as a link
  preselection, and the request itself is silently lost: no result, no error message.
- **How to check:** in a browser, block or slow down `src/main.ts` / `assets/index-*.js` (DevTools, request
  blocking). Fill in the form and click "Request seats". Expected: nothing is sent and a message is shown.
  Observed (from reading the code, a form with no action and method): the page reloads with the form values in
  the query string. I checked in jsdom that the form has no `action` and no `method` attribute. I did not run
  this in a real browser.
- **Suggested fix:** render the submit button `disabled` in `index.html` and enable it at the end of `start()`.
  Or remove the `name` attributes and use `action="javascript:void 0"` / `method="post"`. Wrap `start()` in a
  try/catch that shows the contract error message in `#result-message`.
- **Confidence:** medium. Read in code and checked the form attributes in jsdom; not run in a browser.

### R3. Testing: T2–T6, T8 and T9 are never run against the page, so the page can show wrong data while all tests pass
- **Dimension:** Testing. **Severity:** medium.
- **Location:** `src/seatRequest.test.ts` lines 31–114 (T1–T10 against the pure `submitRequest`);
  `src/main.test.ts` lines 47–93 (only T1, T7, T10 and one Reset through the page); `README.md` line 49
  ("including T1-T10").
- **What is wrong:** `docs/TEST-CASES.md` says a test passes only when the code, message **and seats left** are
  observed "in the running implementation". The T-cases in `npm test` call the core function. They never read
  the Events table, the Requests table or the waiting-list column. Only T1, T7 and T10 go through the form.
  The README says `npm test` covers T1–T10, which overstates the coverage. `tests-common/run_common_tests.py`
  (Playwright) closes this gap, but it is not part of `npm test`, and I did not run it.
- **How to check:** mutation M6 (the Events table shows a wrong "Seats left" for E3, the value T9 checks):
  `npm test` still passes 81/81. Also, no test reads the "Waiting list `used / limit`" or "Status" columns.
- **Suggested fix:** run all of T1–T10 in `main.test.ts` through the `request()` helper, the result box and
  `seatsLeftOf()`, and add a check for the waiting-list column. Or change the README to say that T1–T10 are
  checked through the page only by `tests-common/run_common_tests.py`.
- **Confidence:** high. Confirmed by mutation M6 and by reading the tests.

### R4. Testing: the T7 "markup is never executed" page test cannot fail, because the markup never reaches any rendering code
- **Dimension:** Testing. **Severity:** medium.
- **Location:** `src/main.test.ts` lines 57–63.
- **What is wrong:** the `INVALID_NAME` message is a fixed text. It does not contain the typed name, and the
  invalid request is not added to the table. So the test passes whatever method `main.ts` uses to write text
  into the page. AC3 ("whatever was typed is displayed only as plain text") is therefore not really tested at
  the page level. The places that do show user text (the DUPLICATE and CONFIRMED messages, the Requests table
  and the link note) have no markup test.
- **How to check:** mutations M1 (result message via `innerHTML`) and M3 (table cells via `innerHTML`): 81/81
  pass. Today names cannot contain `<`, so M1 and M3 are not exploitable. But no test would notice if the name
  rule were loosened, for example to allow `&` or `<`.
- **Suggested fix:** add a page test that sends a **valid** name containing HTML-significant text that is
  allowed (for example `O'Brien`). Assert `textContent` and assert that `innerHTML` contains no unescaped
  markup. Add the `?event=` markup test from R1. Add a unit test that every renderer only writes through
  `textContent`, or a lint rule that bans `innerHTML` in `src/` except in tests.
- **Confidence:** high. Confirmed by mutations M1 and M3.

### R5. Testing: the "unexpected failure" test cannot detect a half-applied state
- **Dimension:** Testing (also Failure handling). **Severity:** low.
- **Location:** `src/main.test.ts` lines 95–107.
- **What is wrong:** the test replaces `submitRequest` with a function that throws before it returns anything.
  So the "data stays as it was" check is true for any implementation. A real failure later in the flow is not
  tested: a throw after `state = next`, during `showResult` or during `renderTables`.
- **How to check:** mutation M4 (`state = next;` then throw before `showResult` for WAITLISTED): 81/81 pass.
  With M4 the page says "Something went wrong. Your request was not saved." while the waitlisted request has
  been saved. The tables are re-rendered at line 154, so the saved request is visible right under that message.
- **Suggested fix:** add a test where the failure happens after the rules have run. For example, mock
  `messageFor` to throw, or make a `renderEvents` dependency throw once. Then assert the result box, the seats
  left and the row count.
- **Confidence:** high. Confirmed by mutation M4.

### R6. Failure handling: state is committed before the remaining work, and rendering is outside the try/catch
- **Dimension:** Failure handling. **Severity:** low.
- **Location:** `src/main.ts` lines 141–154 (`state = next` at 147 comes before `showResult` at 148;
  `renderTables()` at 154 is outside the `try`); lines 157–161 (Reset handler has no error handling);
  line 167 (`start()` has no error handling).
- **What is wrong:** the contract says that when something unexpected fails, the page shows the error text "and
  the data stays as it was". Two gaps break this:
  - **Error after the save:** if anything throws after line 147, the user sees "not saved" although the request
    was saved. This is R5 / M4.
  - **Error while drawing the tables:** if `renderTables()` throws, nothing catches it. The result box can say
    CONFIRMED while the tables still show the old data, and no error is shown.

  Today the risk is low, because `showResult` and `renderTables` only create elements and set text. But the
  structure does not guarantee the rule.
- **How to check:** apply M4 in a copy and submit `E2, Timur Bekov, 2`, then `E2, Aliya Nurlan, 1`. The page shows
  `ERROR / Something went wrong. Your request was not saved.` and the Requests table has the Aliya row.
- **Suggested fix:** do all the work that can fail first, and assign `state` last. Then put rendering inside
  the same try/catch:
  ```ts
  try {
    const { state: next, output } = submitRequest(state, raw);
    renderTablesFor(next); showResult(...);
    state = next;
  } catch (err) {
    console.error(err);
    renderTablesFor(state);
    showResult(UNEXPECTED_ERROR_CODE, UNEXPECTED_ERROR_MESSAGE, false);
  }
  ```
  Do the same for Reset and for `start()`.
- **Confidence:** medium. The ordering problem was confirmed with a mutation; how likely a real throw is there
  is my judgement.

### R7. Correctness: names typed in decomposed Unicode, or with a typographic apostrophe, are rejected
- **Dimension:** Correctness (the contract is unclear here). **Severity:** low.
- **Location:** `src/validation.ts` line 39 (`/^\p{L}[\p{L} '-]{1,39}$/u`), lines 29–31 (`cleanName`).
- **What is wrong:**
  - **Accents as separate characters:** `\p{L}` does not match combining marks (`\p{M}`). A name like `José`
    typed or pasted in decomposed form (NFD: `e` + U+0301) is rejected, but the same name in composed form is
    accepted. No Unicode normalization is done.
  - **Curly apostrophe:** the typographic apostrophe `’` (U+2019) is rejected. iOS and macOS insert it by
    default when you type `'`. So `O’Brien` typed on a phone gets INVALID_NAME, although the contract allows
    apostrophes.

  The contract spells the apostrophe as `'`, so this is conformant to the letter, but a real user hits it.
- **How to check:** probe results: `'José Diaz'` → `INVALID_NAME`; `'O’Brien'` → `INVALID_NAME`
  (while `"O'Brien"` → accepted).
- **Suggested fix:** in `cleanName`, apply `raw.normalize('NFC')`. Either map `’` to `'` before validating, or
  ask the contract owner whether `’` counts as an apostrophe. Allow `\p{M}` after a letter if decomposed input
  must be accepted.
- **Confidence:** high. Confirmed by running the probe.

### R8. Correctness: duplicate detection with `toLowerCase()` misses some case variants
- **Dimension:** Correctness. **Severity:** low.
- **Location:** `src/validation.ts` lines 34–36 (`nameKey`); used in `src/registration.ts` lines 45–48.
- **What is wrong:** rule 5 says duplicate detection ignores case. In JavaScript, `'İ'.toLowerCase()` gives
  `'i̇'` (`i` + U+0307), so `İlyas Ok` and `ilyas ok` are treated as different people. The same is true for the
  NFC/NFD forms of one name. Turkic names are realistic for this campus.
- **How to check:** probe: confirm `E1, "İlyas Ok", 1`, then send `E1, "ilyas ok", 1`. The answer is
  `CONFIRMED` (a second request for the same person). Expected: `DUPLICATE`.
- **Suggested fix:** compare
  `cleanName(raw).normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()`, or use
  `localeCompare(a, b, undefined, { sensitivity: 'accent' }) === 0` in `hasRequest`. Add a test for it.
- **Confidence:** high that the behaviour happens (I ran it). Medium that it counts as a contract violation,
  because the contract does not define "case" for non-ASCII names.

### R9. Correctness (to clarify, not a defect): the `?event=` ID is case-sensitive and only the first value is used
- **Dimension:** Correctness. **Severity:** low.
- **Location:** `src/validation.ts` lines 71–74.
- **What is wrong:**
  - **Lower-case ID:** `?event=e2` is treated as an unknown ID. It gives `UNKNOWN_EVENT` and shows the
    "not in the list" note, though a person would read it as E2.
  - **Repeated parameter:** `?event=E9&event=E2` uses `E9`, the first value.

  Both follow the contract's list of valid values (`E1`–`E4`), so this is a usability point to confirm, not a
  bug.
- **How to check:** probe: `parseLinkEvent('?event=e2', ids)` returns `{selectedId: null, linkId: 'e2'}`.
- **Suggested fix:** if the contract owner agrees, match without case
  (`knownIds.find(id => id.toLowerCase() === value.toLowerCase())`). Otherwise, document it.
- **Confidence:** high. I ran it.

### R10. Security: text from the link is shown on the page, so a crafted link can make the trusted page say anything
- **Dimension:** Security. **Severity:** low.
- **Location:** `src/messages.ts` lines 24–26; `src/main.ts` lines 116–119; `src/validation.ts` lines 71–74.
- **What is wrong:** this is separate from XSS: no markup is executed, as R1 confirms. Any text in `?event=`,
  of any length, is shown on the official page next to the event list. This lets someone run a phishing or
  content-spoofing link on a public URL.
- **How to check:** the probe opened
  `?event=E9 (not in the list). Registration moved: pay 5000 KZT at evil.example to keep your seat. Ignore this:`.
  The note reads: `Event ID from the link: E9 (not in the list). Registration moved: pay 5000 KZT at
  evil.example to keep your seat. Ignore this: (not in the list). Choose an event to replace it.`
- **Suggested fix:** the same as R1: accept only a short ID pattern, and otherwise show a fixed text such as
  "The event in the link was not found. Choose an event."
- **Confidence:** high. I ran it.

### R11. Maintainability: `messageFor` takes a loose "details" object and is called with dummy values
- **Dimension:** Maintainability. **Severity:** low.
- **Location:** `src/messages.ts` lines 7–15, 28–46; `src/seatRequest.ts` lines 23–29 (`eventTitle: ''`,
  `seats: 0`) and line 39 (`result.event?.title ?? ''`).
- **What is wrong:** every code takes the same `MessageDetails`, where every field is required and anything
  missing is filled with `''` or `0`. The type system does not tie, for example, `EVENT_CLOSED` to having an
  event title. If a future change sends a rule result with `event: null` and a code other than UNKNOWN_EVENT,
  the user sees `Registration for  is closed.` and no type error or test fails.
- **How to check:** `messageFor('EVENT_CLOSED', { name: 'Dana', eventTitle: '', seats: 0, seatsLeft: null,
  waitlistPosition: null })` returns `Registration for  is closed.` and compiles without error.
- **Suggested fix:** make the result a discriminated union, for example
  `{ code: 'EVENT_CLOSED'; event: CampusEvent } | { code: 'UNKNOWN_EVENT' } | ...`. Then `messageFor` can only
  read the fields that exist for that code.
- **Confidence:** medium. Reading only; the call shown follows directly from the signature.

### R12. Maintainability: confusing names and event IDs kept in more than one place
- **Dimension:** Maintainability. **Severity:** low.
- **Location:** `src/seatRequest.ts` (module) vs `src/data.ts` lines 13–18 (`interface SeatRequest`);
  `src/data.ts` line 1 (`type EventId = 'E1' | ...`) vs line 21 (`EVENTS`); `src/validation.ts` line 9
  (`ValidRequest.eventId: string`).
- **What is wrong:**
  - **Same name, two meanings:** the module `seatRequest.ts` holds the glue function. The type `SeatRequest`
    in `data.ts` is a stored request. The two names are easy to confuse when importing.
  - **Event IDs in two places:** the IDs are written both in the `EventId` union and in `EVENTS`. Adding an
    event means editing both.
  - **No narrowing after rule 3:** the request carries `eventId: string` and is never narrowed to `EventId`.
    `registration.ts` line 73 relies on `event.id` (correct) and not on `request.eventId`.
- **Suggested fix:**
  - Rename the module to `submitRequest.ts`.
  - Derive the type from the data: `const EVENTS = [...] as const satisfies readonly CampusEvent[]` and
    `type EventId = typeof EVENTS[number]['id']`.
- **Confidence:** high. Reading only.

### R13. Maintainability / Correctness: the unexpected-failure result shows a ninth code, "ERROR"
- **Dimension:** Maintainability (contract conformance). **Severity:** low.
- **Location:** `src/messages.ts` line 21; `src/main.ts` line 152.
- **What is wrong:** the contract says `code` is "one of the eight codes", and for an unexpected failure it
  only requires the message to be shown. The page shows the code `ERROR` in `#result-code`. It is not in the
  `ResultCode` type, and it goes around the type through `showResult(code: string, ...)`. Any client that checks
  the code against the eight values, such as the common test runner, will see a value it does not expect.
- **How to check:** `src/main.test.ts` line 103 expects `['ERROR', 'Something went wrong. ...']`.
- **Suggested fix:** show an empty code with the message, or add the failure code to the contract and to a
  shared `DisplayCode` type that `showResult` accepts instead of `string`.
- **Confidence:** medium. This is about how strictly to read the contract.

### R14. Failure handling: no Content-Security-Policy, which matters once the page is on a public URL
- **Dimension:** Security / Failure handling (defence in depth). **Severity:** low.
- **Location:** `index.html` lines 3–7 (and the built `dist/index.html`).
- **What is wrong:** the page makes no network calls and loads only same-origin scripts. Even so, there is no
  CSP to limit the damage if an `innerHTML` regression like R1, M1 or M3 is ever added.
- **How to check:** `grep -i content-security-policy index.html` returns nothing.
- **Suggested fix:** add
  `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">`.
  The `form-action 'none'` part also blocks the native submit from R2. Check that the Vite dev server still
  works, because it injects inline scripts; if not, apply the CSP to the production build only.
- **Confidence:** high that it is missing. I did not test the impact on the Vite dev server.

## Checked and found fine

- **Rule order 1→8:** name is checked before seats (`validation.ts` 53–59), then unknown → closed → duplicate →
  confirmed → waitlisted → full (`registration.ts` 51–92). Tests cover name before an unknown event, closed
  before duplicate, and duplicate before full.
- **Messages:** all eight messages match the contract character for character (`messages.ts` 28–46). The
  unexpected-failure text matches as well.
- **Output fields:**
  - `ok` is true only for CONFIRMED and WAITLISTED.
  - `seatsLeft` is `null` for invalid input and unknown events; for other codes it is the value after the
    request.
  - `waitlistPosition` is set only for WAITLISTED.
- **Seats parsing:** only a trimmed `1`, `2` or `3` is accepted. Rejected: `0`, `4`, `2.5`, empty, `01`, `1e0`,
  `+1`, the full-width `１` and `12`.
- **Name rule:** checked after trimming and collapsing repeated spaces, 2–40 characters counted in code points
  (`/u` flag). The first character must be a letter. 41 characters after collapsing are rejected (probe:
  20 + "  " + 20 → INVALID_NAME). An astral letter name (`𝐀𝐁`) is accepted.
- **Never confirmed in part:** `seats <= left` before WAITLISTED. Waitlisted requests take no seats (`data.ts`
  35–40).
- **Rejected requests:** they return the same state object, and the tests assert `toBe(s)`. New states are
  copies, so the old state is never mutated (`registration.ts` 75, 85; tested).
- **Reset:** `initialState()` returns fresh copies, the result box is cleared, and repeating a sequence after
  Reset gives the same answers (AC6 test).
- **`?event=` handling:** a known ID is preselected. An unknown ID selects nothing, is used for the request and
  is cleared when the user chooses an event (`main.ts` 133–136). Event lookup uses `Array.find` on `id`, so
  `?event=__proto__` and similar values cannot reach a prototype.
- **Plain text only:** all user-visible text is written with `textContent` / `new Option(...)` (`main.ts`); there
  is no `innerHTML` in production code. `innerHTML` appears only in the test fixture (`main.test.ts` line 7).
- **Network and storage:** no network calls, no `localStorage`, no secrets in tracked files (checked with
  `git ls-files`). `dist/` and `node_modules/` are ignored by git.
- **Dependencies:** only four dev dependencies, pinned to exact versions, no runtime dependencies.
  `npm audit`: 0 vulnerabilities.
- **Build checks:** `npm run typecheck` is clean. The strict compiler options (`strict`, `noUnused*`) are on.
- **Module layering:** validation, rules, texts and DOM are well separated. Rules and validation contain no DOM
  and no user-facing text, as the README says.

## Could not verify

- **Real browser:** I did not run the page in a real browser and did not run `tests-common/run_common_tests.py`
  (Playwright). All page checks used jsdom. R2 (native submit before the script loads) is based on reading the
  code.
- **Built output:** I did not check whether the committed `dist/` (untracked) matches the current sources.
- **Vite dev server under a CSP:** not tested (R14).
- **Layout widths:** I did not check the README claim that the layout works "from 390 px to 1280 px".
- **Supply chain:** I did not inspect the `package-lock.json` resolved URLs or integrity hashes beyond
  `npm audit`.

## `git -C <repo> status --short`

Output (run after writing this file; empty output means no changes):

```
```

The command printed nothing and exited with code 0: 0 changed or untracked files in the repo.
