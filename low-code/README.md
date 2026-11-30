# Low-code implementation (Appsmith Cloud, free plan)

Public app (no login needed): https://app.appsmith.com/app/campus-events-low-code-seat-request/page1-6b0d6fdd90278fc74c68d85e

The same feature contract as the code-based version: `../docs/CONTRACT.md`.

## Files

- `appsmith-export.json`: the application exported from Appsmith (App menu → Export application). It can be
  imported into any Appsmith workspace (Create new → Import).
- `SeatRules.js`: the source of the one JS object, the same text that is inside the export.

## How it was built in the visual editor

| Widget | Type | Configuration |
|---|---|---|
| `txtTitle` | Text | fixed title |
| `selEvent` | Select | Source data `{{SeatRules.eventOptions()}}`, label key `label`, value key `value`, default value `{{appsmith.URL.queryParams.event \|\| "E1"}}` |
| `inName` | Input (text) | label "Your name" |
| `inSeats` | Input (text) | label "Seats (1 to 3)" |
| `btnRequest` | Button | onClick `{{SeatRules.request()}}` |
| `btnReset` | Button | onClick `{{SeatRules.reset()}}` |
| `txtResult` | Text | `{{appsmith.store.result ? appsmith.store.result.code + "\n" + appsmith.store.result.message : "No request yet."}}` |
| `tblEvents` | Table | Table data `{{SeatRules.eventRows()}}`; search, filter, download, sorting and pagination switched off |
| `tblRequests` | Table | Table data `{{SeatRules.requestRows()}}`; same switches off |

Sample data (four events, two starting requests) are two arrays inside the JS object. State (the list of requests
and the last result) is kept in the Appsmith store with `storeValue(key, value, false)`, which means "this browser
session only, not saved".

## What is real and what is simulated

- Real: every rule of the contract runs in the published app; the test results in the report were observed in
  the published app in a private browser without a login.
- Simulated: there is no database. The "event list" and the "requests" are arrays in the page, exactly as in the
  code-based version, because the contract keeps state only in the open page.
- Not built: nothing from the contract is missing.

## Platform restrictions and workarounds

| Restriction (free Appsmith Cloud) | Workaround |
|---|---|
| The rules cannot be expressed with widget settings alone (order of eight rules, duplicate check, waiting list) | One JS object (80 lines). So this is low-code, not no-code |
| Table columns are created from the keys of the row objects; a key with a space (`Seats left`) produced a syntax error in the generated column expression | Keys without spaces: `Left`, `Waitlist` |
| Renaming a JS object by double-clicking its name in the left list put the cursor in the code editor instead; the typed name replaced the whole code | Rename through the editor tab; code pasted again |
| In the published app an invisible layer sits over each button, so an automated click that checks "is the button on top" is refused | The test script clicks with `force=True`; a person clicking with a mouse is not affected |
| The fixed-width canvas does not show all six table columns without scrolling the table sideways | Left as is (labelled limitation) |
| No file-based source: the app lives in Appsmith's database. Git sync (the "Connect Git" button) needs its own repository and SSH key and was not set up | The exported JSON is committed to this repository instead |
| The published page of a public app loads Appsmith's own scripts and analytics; the response headers are set by Appsmith and cannot be changed | None; recorded as a residual risk |
