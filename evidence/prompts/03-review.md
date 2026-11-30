Review the code-based implementation of the "Seat request" feature. This is a REVIEW ONLY task.

Hard rule: do not change, create, move or delete anything inside <repo>.
No automatic fixes, no formatting, no git commands that change state, no npm install. You may read files and run
read-only commands (npm test, npm run typecheck, npm audit, git status, git diff, grep). The only file you write is
your answer file named at the end.

Scope: <repo>/code-based (source, tests, config, README).
Specification: ../docs/CONTRACT.md and ../docs/TEST-CASES.md. The contract is the source of truth for behaviour.

Review these five dimensions and say for each whether you found anything:
1. Correctness: does the code do what the contract says, including rule order, exact messages, edge cases of name
   and seats, `?event=` handling, state after rejected requests, Reset?
2. Security: input and output handling, XSS or injection paths, URL parameter handling, dependencies, secrets,
   anything that would matter if the page were published on a public URL.
3. Maintainability: structure, duplication, naming, dead code, coupling between validation, rules, texts and DOM.
4. Testing: what the tests really cover, what they miss, tests that could pass while the feature is broken.
5. Failure handling: what the user sees when something unexpected happens; does the data stay consistent?

Output: a numbered list of candidate findings (as many as you really have, at least five if you can support them;
do not pad the list). For every finding give:
- ID (R1, R2, ...), dimension, severity (high / medium / low)
- exact location: file and line numbers
- what is wrong and why it matters
- how to check it: a concrete input and the wrong output, or the exact test that would fail
- suggested fix, described in words or a short snippet (do NOT apply it)
- your confidence (high / medium / low) and whether you ran something to confirm it or only read the code

Also list what you checked and found to be fine, and anything you could not verify.

Write the whole answer to <project>/evidence/answers/03-review.md and finish
by running `git -C <repo> status --short` and pasting its output at the
end of that file (it must show no changes).
