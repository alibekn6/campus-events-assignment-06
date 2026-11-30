Implement the "Seat request" feature in the existing app in
<repo>/code-based (work only inside this folder, plus the answer file named at the end).

Read first: ../docs/CONTRACT.md (the feature contract: inputs, output, sample data, rules in order, exact messages,
acceptance criteria AC1-AC6) and ../docs/TEST-CASES.md (common test cases T1-T10). The contract is fixed: do not
change the rules, the rule order or the message texts. If something in the contract is unclear, say so in your
answer instead of guessing silently.

What to build on top of the current starting version:
- A form: event (select), name (text input), seats (text input, so that wrong values can be typed), a
  "Request seats" button and a "Reset" button, a result box that shows the result code and the message,
  and the two existing tables, which update after every request.
- State lives only in memory of the open page (no localStorage, no network).
- `?event=E2` in the link preselects the event, as described in the contract (unknown ID: no event selected,
  the ID from the link is used for the request until the user chooses an event).

Structure (keep these responsibilities apart):
- src/validation.ts   input validation only: raw strings in, a typed valid request or a validation error out. No DOM.
- src/registration.ts core rules only: pure functions (state, valid request) -> (new state, result). No DOM, no text.
- src/messages.ts     user-facing texts for each result code.
- src/main.ts         DOM only: reads the form, calls the modules above, renders the result and the tables.

Fixed element ids (a shared browser test script uses them): #event, #name, #seats, #request, #reset,
#result-code, #result-message, #events-table (first column ID, fourth column seats left), #requests-table.

Tests (Vitest): unit tests for validation and for every rule, plus T1-T10 written as tests of the core logic.
Keep the existing tests passing.

Rules of work: no new dependencies; no innerHTML with data; do not use git; update README.md (what the feature
does, how to run, test and build). When done run npm test, npm run typecheck and npm run build.

Finally write your answer to <project>/evidence/answers/02-feature.md:
the files you created or changed with one line each, the design decisions you made, anything in the contract you
found unclear, and the exact tail of the test, typecheck and build output.
