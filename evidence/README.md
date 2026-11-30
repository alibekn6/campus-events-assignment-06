# Evidence

Everything here was produced by a command or a browser run; nothing was typed by hand.
Local folder paths are shortened: `<project>` is the working folder of the assignment, `<repo>` is this repository,
`<scratch>` is a temporary folder outside the repository.

| Folder or file | Content |
|---|---|
| `prompts/` | The four prompts given to the AI assistant's model (starting version, feature, read-only review, accepted fixes), word for word |
| `answers/` | The answers of the model to those prompts, word for word (`03-review.md` is the review with findings R1 to R14) |
| `runs/` | Saved output of commands: unit tests, type check, build, the common browser tests for both implementations, security scans, probes. Files with `v1` are from the version before the review, files with `final` from the final version |
| `ui/` | Screenshots made by the browser test script: `v1/` before the review, `final/` final code-based version at 1280 px and 390 px, `lowcode-*` the public low-code app, `verify/` the checks of the review findings |
| `lowcode/` | Screenshots of the Appsmith visual editor |
| `test-table.md` | The common test table, generated from the run files by `scripts/make_test_table.py` |
| `timing.log` | Clock times written by the `date` command during the work |
