Apply the accepted review fixes to the code-based implementation in
<repo>/code-based (work only inside this folder, plus the answer file
named at the end). Do not use git. Do not add dependencies.

Read first: ../docs/CONTRACT.md. It is now version 2: the section "Clarifications added in version 2" (C1-C5)
is new and is the reason for fixes 1-3. Rules, rule order and message texts did not change.
The review that these fixes come from is in <project>/evidence/answers/03-review.md
(findings R1-R14). Only the fixes listed here were accepted; do not apply the others.

Fixes:
1. (C1) Name cleaning: every run of whitespace (spaces, tabs, line breaks, no-break spaces) becomes one space.
   "Dana\tAkhmetova" and "Dana Akhmetova" must be accepted as "Dana Akhmetova".
2. (C2, C3) When the page opens without ?event=, E1 is selected. With an unknown ID in the link no event is
   selected and a request gives UNKNOWN_EVENT until the user chooses an event. Reset restores the sample data,
   clears the result and clears the name and seats fields; it does not change the selected event.
3. (C5, R1, R10) The value of ?event= must never be displayed. Show a fixed note instead:
   "The event in the link was not found. Choose an event from the list." Do not keep the raw link value at all.
4. (R2) Before the script has started, or if it fails to start, the form must not be able to submit natively and
   put the name into the URL: render both buttons disabled in index.html and enable them at the end of start();
   remove the name attributes of the form fields; if start() throws, show the contract failure message in the
   result box when that is possible.
5. (R5, R6, C4) Unexpected failures: do everything that can fail first (rules, message, rendering of the new tables
   and of the result) and replace the state last. If anything throws, show code ERROR with the contract message
   and render the tables from the old state. Same for Reset.
6. (R14) Content-Security-Policy for the production build only (the dev server must keep working): add a small
   Vite plugin in vite.config.ts that inserts into dist/index.html
   <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; base-uri 'none'; form-action 'none'">.
7. (R3, R4) Tests through the page (src/main.test.ts): run every case T1-T10 through the form and check the
   result box, the seats left in the events table and the number of rows in the requests table; add tests that
   markup in ?event= creates no element and is not shown, that a failure after the rules have run leaves the data
   and the tables unchanged, that the buttons are disabled before start, and for fixes 1-3. A deliberately broken
   renderer (innerHTML instead of textContent in the link note; a wrong "Seats left" for E3; state saved before a
   failure) must now make at least one test fail. Correct the README so that it says exactly what npm test covers.

Not accepted (leave as is): R7, R8, R9, R11, R12, R13 (R13 is solved in the contract, not in code).

When done run npm test, npm run typecheck and npm run build. Write your answer to
<project>/evidence/answers/04-fixes.md: for every fix the files and functions
changed and how you tested it, anything you could not do, and the exact tail of the test, typecheck and build output.
