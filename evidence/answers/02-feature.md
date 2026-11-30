# Feature: Seat request (code-based)

Folder: `<repo>/code-based`

The feature is built as `../docs/CONTRACT.md` describes. The rules, the rule order and the message texts are copied from the contract without changes. No dependencies were added, git was not used, and there is no `innerHTML` in the app code.

Results: `npm test` passes 81 of 81 tests in 5 files, including the 8 existing ones. `npm run typecheck` reports no errors and `npm run build` succeeds.

## Files created or changed

- `index.html` (changed): adds the form with `#event` (a select with a disabled "Choose an event" placeholder), `#name`, `#seats` (a text input), `#request` and `#reset`, a result box with `#result-code` and `#result-message` (`role="status"`), and a note shown when the link has an unknown event ID.
- `src/validation.ts` (new): rules 1 and 2 only. `cleanName`, `nameKey`, `isValidName`, `parseSeats`, and `validateRequest(raw)`, which returns `{ok: true, request}` or `{ok: false, code}`. It also has `parseLinkEvent(search, ids)` for `?event=`.
- `src/registration.ts` (new): rules 3 to 8 as pure functions. `register(state, validRequest)` returns `{state, result}`, and `initialState()` returns fresh copies of the sample data. It has no DOM and no text, and a rejected request returns the same state object.
- `src/messages.ts` (new): `messageFor(code, details)` with the eight contract texts, the unexpected-failure text, and the link note text.
- `src/seatRequest.ts` (new): pure glue. `submitRequest(state, raw)` runs validation, then `register`, then `messageFor`, and returns the contract output (`ok`, `code`, `message`, `seatsLeft`, `waitlistPosition`).
- `src/main.ts` (changed): DOM only. It reads the form, calls `submitRequest`, renders the result box and both tables (now with the ids `#events-table` and `#requests-table`), and handles Reset, the link parameter and unexpected errors.
- `src/style.css` (changed): styles for the form, the buttons and the result box (a green or red edge for accepted or rejected). The form becomes one column below 640 px.
- `src/validation.test.ts` (new): name and seats boundaries, rule 1 checked before rule 2, the event ID not checked here, and the link parameter.
- `src/registration.test.ts` (new): one or more tests for each of rules 3 to 8, the order between rules (4 before 5, 5 before 8), no partial confirmation, waiting list positions, and no mutation of the old state.
- `src/seatRequest.test.ts` (new): T1 to T10 run on the core logic with the exact code, message and seats left, plus tests for the `ok` and `seatsLeft = null` fields, rule order across modules, and AC6 (the same answers after Reset).
- `src/main.test.ts` (new): the real page in jsdom. Covers T1 through the form, T7 (no `<img>` element is created), `?event=E2`, T10 with `?event=E9`, Reset, and an unexpected failure that shows the contract message and keeps the data.
- `README.md` (changed): what the feature does, the file responsibilities and the test files. The run, test and build commands are unchanged.

## Design decisions

- **Layering.** `validation` covers rules 1 and 2, then `registration` covers rules 3 to 8, then `messages` turns the result into text. A small pure module, `seatRequest.ts`, connects the three, so the full contract output (with message) can be tested without the DOM, and `main.ts` only handles the DOM. The event ID passes through validation unchecked because the contract checks it in rule 3, after name and seats. So `E9` with the name `A` gives `INVALID_NAME`.
- **Immutable state.** `register` returns a new state, and `main.ts` replaces its state only after a call succeeds. If the rule code throws, the old data stays as it was, and the page shows `Something went wrong. Your request was not saved.`
- **Seats left on rejections.** It is the event's current seats left for `EVENT_CLOSED`, `DUPLICATE`, `WAITLISTED` and `EVENT_FULL`, and `null` for `INVALID_*` and `UNKNOWN_EVENT`, as the Output table says.
- **Name check.** After cleaning, the name must match `^\p{L}[\p{L} '-]{1,39}$` (Unicode). This gives 2 to 40 characters, a letter first, then letters, spaces, `-` or `'`. Kazakh and Russian letters are accepted.
- **Duplicates.** Names are compared after cleaning and lower-casing, and only within the same event. Every stored request is confirmed or waitlisted, because rejected ones are never stored.
- **Link parameter.** A known ID is selected. An unknown ID leaves the disabled placeholder selected, is kept as the "link event ID", and is shown in a note under the select. Choosing an event from the list drops it. Reset does not drop it, because Reset restores data, not the form.
- **Reset.** Restores the sample data and clears the result box. The typed name and seats stay in the form, so the same request can be sent again (AC6).
- **The form is not cleared after a request,** so T6 (several seat values in a row) is easy to run.
- **Safe rendering.** The requests table is always present, even when it is empty, because the shared browser script counts its rows. All text goes in through `textContent` or `new Option(text, value)`.
- **Unexpected failure code.** The result box shows the code `ERROR` with the contract message (see below).

## Unclear points in the contract (what I chose)

1. **Code for an unexpected failure.** The contract gives the message but no code, and `code` is "one of the eight codes". I show `ERROR` in `#result-code`.
2. **No event selected and no link ID.** The contract does not say what the select shows when the page opens without `?event=`. I show a disabled "Choose an event" placeholder. Requesting with nothing selected sends an empty ID, which gives `UNKNOWN_EVENT` ("Choose an event from the list"). Preselecting E1 would also fit the contract.
3. **Does Reset clear the link event ID or the form?** The contract only says Reset "restores the sample data". I keep the form fields and the link ID, and clear only the result box.
4. **"Collapsing repeated spaces".** I read this literally: only runs of space characters are collapsed. Trimming removes all whitespace at the ends, but a tab or newline inside the name is not turned into a space, so the name is invalid.
5. **"Letters".** The contract does not say whether only Latin letters count. I accept any Unicode letter (`\p{L}`). Accent marks typed as separate characters (`\p{M}`) are not letters, so such a name is rejected.
6. **"2 to 40 characters"** is counted in Unicode code points, not UTF-16 units.
7. **Case of the link ID.** `?event=e2` is not treated as E2, because the match is exact. So it counts as an unknown ID and gives `UNKNOWN_EVENT`.
8. **Name in the `DUPLICATE` message.** The message uses the newly typed cleaned name, not the stored one. T2 confirms this: `dana AKHMETOVA already has a request for Robotics Workshop.`
9. **`EVENT_CLOSED` on an event with no requests.** Seats left is reported as capacity minus confirmed seats, so E3 gives 10. This matches T9.

## Not run here

The shared browser script `repo/tests-common/run_common_tests.py` was not run: Python Playwright is not installed on this machine. T1–T10 are covered by `src/seatRequest.test.ts` (core logic) and partly by `src/main.test.ts` (page in jsdom, same element ids the script uses).

## `npm test` tail

```
 RUN  v5.1.0 <repo>/code-based


 Test Files  5 passed (5)
      Tests  81 passed (81)
   Start at  18:08:52
   Duration  755ms (environment 93%, tests 4%, import 2%, transform 1%, worker 1%)
```

## `npm run typecheck` tail

```
> campus-events@0.1.0 typecheck
> tsc --noEmit

```

(exit code 0, no errors)

## `npm run build` tail

```
> tsc --noEmit && vite build

vite v8.3.8 building client environment for production...
transforming...
✓ 10 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                 2.15 kB │ gzip: 0.76 kB
dist/assets/index-DB5YxIjk.css  2.44 kB │ gzip: 1.00 kB
dist/assets/index-CzX7qOO_.js   6.61 kB │ gzip: 2.59 kB

✓ built in 49ms
```
