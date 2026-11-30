# Campus Events: seat request (Assignment #06)

**Student:** Anuarbek Alibek, ID 24B031648 · **Course:** AI-Driven Software Engineering (KBTU) · **Assignment:** #06

One small feature, *Seat request* for campus club events, built twice from the same contract:
once in source code (TypeScript) and once in a low-code builder (Appsmith). The report with the test table,
the comparison, the code review log and the security checks is in [`report/`](report/).

## Versions of the code (initial and final)

Every version is a Git tag. Each row has a link to browse the files, a link to download them and a running copy.

| Version | Tag | Browse the code | Download | Running copy |
|---|---|---|---|---|
| **Initial version**: the starting app, a page that only lists events. No seat request feature yet | `v0-baseline` | [files](https://github.com/alibekn6/campus-events-assignment-06/tree/v0-baseline) | [zip](https://github.com/alibekn6/campus-events-assignment-06/archive/refs/tags/v0-baseline.zip) | [open](https://alibekn6.github.io/campus-events-assignment-06/v0-baseline/) |
| **Feature as first generated**, before the code review | `v1-feature` | [files](https://github.com/alibekn6/campus-events-assignment-06/tree/v1-feature) | [zip](https://github.com/alibekn6/campus-events-assignment-06/archive/refs/tags/v1-feature.zip) | [open](https://alibekn6.github.io/campus-events-assignment-06/v1-feature/) |
| **Final version**, after the review fixes | `v2-final` | [files](https://github.com/alibekn6/campus-events-assignment-06/tree/v2-final) | [zip](https://github.com/alibekn6/campus-events-assignment-06/archive/refs/tags/v2-final.zip) | [open](https://alibekn6.github.io/campus-events-assignment-06/) |

What changed between the versions:

- [initial → final (`v0-baseline...v2-final`)](https://github.com/alibekn6/campus-events-assignment-06/compare/v0-baseline...v2-final): the whole feature
- [initial → first generated (`v0-baseline...v1-feature`)](https://github.com/alibekn6/campus-events-assignment-06/compare/v0-baseline...v1-feature): the feature as generated
- [first generated → final (`v1-feature...v2-final`)](https://github.com/alibekn6/campus-events-assignment-06/compare/v1-feature...v2-final): the fixes made after the review

The same three versions can be checked from a clone:

```sh
git clone https://github.com/alibekn6/campus-events-assignment-06.git
cd campus-events-assignment-06
git checkout v0-baseline   # initial version
git checkout v2-final      # final version
git diff v0-baseline v2-final --stat
```

## Live demos

- Code-based, final version: https://alibekn6.github.io/campus-events-assignment-06/
- Low-code (Appsmith, public, no login): https://app.appsmith.com/app/campus-events-low-code-seat-request/page1-6b0d6fdd90278fc74c68d85e

## What is in this repository

| Folder | Content |
|---|---|
| [`docs/`](docs/) | [`CONTRACT.md`](docs/CONTRACT.md): the feature contract (inputs, outputs, rules, messages, acceptance criteria). [`TEST-CASES.md`](docs/TEST-CASES.md): the common test cases T1 to T10 |
| [`code-based/`](code-based/) | The code-based implementation: Vite + TypeScript, no runtime dependencies, unit tests with Vitest |
| [`low-code/`](low-code/) | The Appsmith application export (`appsmith-export.json`), the source of its JS object and notes on platform restrictions |
| [`tests-common/`](tests-common/) | One browser test script that runs T1 to T10 against either implementation |
| [`evidence/`](evidence/) | Saved command output, screenshots, the prompts given to the AI assistant and its answers |
| [`scripts/`](scripts/) | The scripts that produced the evidence (security checks, mutation check, probes) |
| [`report/`](report/) | The report (PDF) |

## Run the code-based version

Requirements: Node.js 26 (built and tested with Node.js 26.0.0, npm 11.12.1; the test tools also accept Node.js 22.22.2+ and 24.15+, which was not tried here).

```sh
cd code-based
npm ci
npm run dev        # development server, prints the local address
npm test           # unit tests and page tests (Vitest + jsdom)
npm run typecheck  # TypeScript check
npm run build      # production build in dist/
npm run preview    # serves dist/ on http://localhost:4173
```

## Run the common browser tests (T1 to T10)

Requirements: Python 3 with Playwright (`pip install playwright && playwright install chromium`).

```sh
# code-based (start "npm run preview" first)
python3 tests-common/run_common_tests.py code http://localhost:4173/ screenshots
# low-code (the public Appsmith app)
python3 tests-common/run_common_tests.py lowcode "https://app.appsmith.com/app/campus-events-low-code-seat-request/page1-6b0d6fdd90278fc74c68d85e" screenshots
```

All data in this project is fictional. There are no keys, passwords or personal data in the repository.
