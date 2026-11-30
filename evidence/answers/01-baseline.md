# Baseline: Campus Events starting version (code-based)

Folder: `<repo>/code-based`

The page lists the four fictional sample events and the two requests that exist at the start. As asked, there is no seat request form, no rules and no Reset button.

`npm install`, `npm test` and `npm run build` all succeeded: 8 of 8 tests pass and `npm audit` found 0 vulnerabilities.

## Versions used

- Node.js 26.0.0
- npm 11.12.1
- Dev dependencies (exact versions; no runtime dependencies): vite 8.3.8, typescript 6.0.3, vitest 5.1.0, jsdom 31.0.1. These were chosen because each was released at least two weeks ago. TypeScript stays on 6 rather than 7.0.2 because 7 is a major new release.

## Files created

- `package.json`: the five scripts (dev, build = `tsc --noEmit && vite build`, preview, test, typecheck), exact dev dependency versions, no runtime dependencies.
- `package-lock.json`: lockfile made by `npm install`, ready to commit.
- `vite.config.ts`: sets `base: './'` and uses jsdom as the test environment.
- `tsconfig.json`: strict settings, no output files, includes the `vite/client` types.
- `index.html`: page with a title, a line saying the data is fictional, and an Events section and a Requests section.
- `src/data.ts`: typed `CampusEvent`/`SeatRequest`, the four events and two starting requests, `seatsLeft(event, requests)`, and a helper `waitlistCount` for the "used / limit" column.
- `src/main.ts`: builds both tables with `createElement`/`textContent` only; there is no `innerHTML` anywhere in `src`.
- `src/style.css`: plain CSS with the system font; on narrow screens a wide table scrolls inside its own box, not the whole page.
- `src/data.test.ts`: 8 tests covering event IDs and order, only E3 closed, the starting requests, seats left (E1=3, E2=2, E3=10, E4=0), and that waitlisted requests and other events are not counted.
- `README.md`: what it is, requirements (Node 26.0.0, npm 11.12.1), and the install, run, test and build commands.
- `.gitignore`: ignores `node_modules/` and `dist/`. This was added without being asked; it doesn't run git.
- `dist/`: build output (`index.html` and `assets/`).

## `npm test` tail

```
 RUN  v5.1.0 <repo>/code-based


 Test Files  1 passed (1)
      Tests  8 passed (8)
   Start at  17:45:38
   Duration  503ms (environment 91%, transform 6%, import 2%, tests 1%, worker 1%)
```

## `npm run build` tail

```
vite v8.3.8 building client environment for production...
transforming...
✓ 6 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                 0.88 kB │ gzip: 0.42 kB
dist/assets/index-BMSvAzwt.css  0.94 kB │ gzip: 0.53 kB
dist/assets/index-B2NKln4B.js   2.57 kB │ gzip: 1.12 kB

✓ built in 630ms
```

The built `dist/index.html` links its script and stylesheet with relative paths (`./assets/...`).

## Rendered page (checked in jsdom)

```
ID | Event | Capacity | Seats left | Waiting list | Registration
E1 | Robotics Workshop | 5 | 3 | 0 / 2 | Open
E2 | Career Talk: First Internship | 2 | 2 | 0 / 1 | Open
E3 | Board Games Night | 10 | 10 | 0 / 2 | Closed
E4 | Photo Walk | 3 | 0 | 0 / 0 | Open
# | Event | Name | Seats | Status
1 | E1 Robotics Workshop | Aigerim Sadykova | 2 | Confirmed
2 | E4 Photo Walk | Nurlan Zhaksybekov | 3 | Confirmed
```

## Notes

- git was not used.
- One empty file was written by mistake outside `code-based/` (in the system temp folder) and deleted straight away.
