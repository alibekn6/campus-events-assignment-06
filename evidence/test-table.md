| ID | Type | Input | Expected | Code-based observed | Low-code observed | Result: code / low-code |
|---|---|---|---|---|---|---|
| T1 | normal | Reset; E1, Dana Akhmetova, 2 | CONFIRMED; E1 seats left 1 | CONFIRMED; E1 seats left 1 | CONFIRMED; E1 seats left 1 | PASS / PASS |
| T2 | repeated operation | after T1; E1, "  dana   AKHMETOVA ", 1 | DUPLICATE; E1 seats left 1 | DUPLICATE; E1 seats left 1 | DUPLICATE; E1 seats left 1 | PASS / PASS |
| T3 | boundary: exact fill | Reset; E2, Timur Bekov, 2 | CONFIRMED; E2 seats left 0 | CONFIRMED; E2 seats left 0 | CONFIRMED; E2 seats left 0 | PASS / PASS |
| T4 | boundary: one over | after T3; E2, Aliya Nurlan, 1 | WAITLISTED (number 1); E2 seats left 0 | WAITLISTED; E2 seats left 0 | WAITLISTED; E2 seats left 0 | PASS / PASS |
| T5 | boundary: waiting list full | after T4; E2, Marat Omarov, 1 | EVENT_FULL; E2 seats left 0 | EVENT_FULL; E2 seats left 0 | EVENT_FULL; E2 seats left 0 | PASS / PASS |
| T6 | invalid input: seats | Reset; E1, Dana Akhmetova, seats 0 / 4 / 2.5 / empty | 4 × INVALID_SEATS; E1 seats left 3 | INVALID_SEATS, INVALID_SEATS, INVALID_SEATS, INVALID_SEATS; E1 seats left 3 | INVALID_SEATS, INVALID_SEATS, INVALID_SEATS, INVALID_SEATS; E1 seats left 3 | PASS / PASS |
| T7 | invalid input: markup in name | Reset; E1, `<img src=x onerror=alert(1)>`, 1 | INVALID_NAME; no dialog, no image element; E1 seats left 3 | INVALID_NAME, dialogs 0, image elements 0; E1 seats left 3 | INVALID_NAME, dialogs 0, image elements 0; E1 seats left 3 | PASS / PASS |
| T8 | invalid input: name boundary | Reset; E1, names A / spaces only / Al, seats 1 | INVALID_NAME, INVALID_NAME, CONFIRMED; E1 seats left 2 | INVALID_NAME, INVALID_NAME, CONFIRMED; E1 seats left 2 | INVALID_NAME, INVALID_NAME, CONFIRMED; E1 seats left 2 | PASS / PASS |
| T9 | error feedback: closed event | Reset; E3, Dana Akhmetova, 1 | EVENT_CLOSED; E3 seats left 10 | EVENT_CLOSED; E3 seats left 10 | EVENT_CLOSED; E3 seats left 10 | PASS / PASS |
| T10 | failure handling + repeat | link `?event=E9`; Dana Akhmetova, 1; then Reset; then T1 | UNKNOWN_EVENT; after Reset E1 = 3; CONFIRMED, E1 seats left 1 | UNKNOWN_EVENT, after Reset E1 = 3, CONFIRMED; E1 seats left 1 | UNKNOWN_EVENT, after Reset E1 = 3, CONFIRMED; E1 seats left 1 | PASS / PASS |

Totals: code-based **10/10 passed**, low-code **10/10 passed**.
