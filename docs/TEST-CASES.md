# Common test suite (T1 to T10)

Written before the two implementations were compared. The same inputs are used for the code-based page and the low-code app. "Start" says what state the test begins from.

| ID | Type | Start | Input (event, name, seats) | Expected code | Expected message | Expected seats left |
|---|---|---|---|---|---|---|
| T1 | normal | Reset | E1, `Dana Akhmetova`, `2` | `CONFIRMED` | `Confirmed: 2 seat(s) for Dana Akhmetova at Robotics Workshop. Seats left: 1.` | E1: 1 |
| T2 | repeated operation | after T1 | E1, `  dana   AKHMETOVA `, `1` | `DUPLICATE` | `dana AKHMETOVA already has a request for Robotics Workshop.` | E1: 1 (unchanged) |
| T3 | boundary (exact fill) | Reset | E2, `Timur Bekov`, `2` | `CONFIRMED` | `Confirmed: 2 seat(s) for Timur Bekov at Career Talk: First Internship. Seats left: 0.` | E2: 0 |
| T4 | boundary (one over) | after T3 | E2, `Aliya Nurlan`, `1` | `WAITLISTED` | `Waitlisted: Aliya Nurlan is number 1 on the waiting list for Career Talk: First Internship.` | E2: 0 |
| T5 | boundary (waiting list full) | after T4 | E2, `Marat Omarov`, `1` | `EVENT_FULL` | `Not enough seats for Career Talk: First Internship: 0 left and the waiting list is full.` | E2: 0 |
| T6 | invalid input (seats) | Reset | E1, `Dana Akhmetova`, `0`, then `4`, then `2.5`, then empty | `INVALID_SEATS` (all four) | `Seats must be a whole number from 1 to 3.` | E1: 3 (unchanged) |
| T7 | invalid input (name, markup) | Reset | E1, `<img src=x onerror=alert(1)>`, `1` | `INVALID_NAME` | `Enter your name: 2 to 40 letters, spaces, hyphens or apostrophes.` No dialog opens; no image element is created. | E1: 3 (unchanged) |
| T8 | invalid input (name, boundary) | Reset | E1, `A` (1 character), then spaces only, then `Al` (2 characters), seats `1` | `INVALID_NAME`, `INVALID_NAME`, `CONFIRMED` | third answer: `Confirmed: 1 seat(s) for Al at Robotics Workshop. Seats left: 2.` | E1: 2 |
| T9 | error feedback (closed event) | Reset | E3, `Dana Akhmetova`, `1` | `EVENT_CLOSED` | `Registration for Board Games Night is closed.` | E3: 10 (unchanged) |
| T10 | failure handling + repeated operation | open the app with `?event=E9` | (E9 from the link), `Dana Akhmetova`, `1`; then Reset; then T1 again | `UNKNOWN_EVENT`, then `CONFIRMED` | `Event not found. Choose an event from the list.`; after Reset the T1 message again | E1: 3 after Reset, 1 after T1 |

A test passes only when the observed code, the observed message and the observed seats left all equal the expected values in the running implementation. A simulated or assumed response is never counted as a pass.
