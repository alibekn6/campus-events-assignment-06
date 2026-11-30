# Feature contract: Seat request (Campus Events)

One contract for both implementations (code-based and low-code). Written before either implementation.
Version 2: five clarifications were added after the review and the comparison of the two implementations; they are listed at the end. No rule, rule order or message text was changed.

## User, problem, feature, scope

**User.** A student who wants to attend a campus club event, and the club organizer who keeps the list.

**Problem.** Club events have a small number of seats. Today students write "+1" in a chat, the organizer counts by hand, and people find out at the door that the event is full or that they were counted twice.

**Feature.** *Seat request*: the student picks an event, types a name and the number of seats (1 to 3), and gets an immediate answer: **confirmed**, **waitlisted** (with a position), or **rejected with a reason**. The seats left and the list of requests update at once.

**In scope.** One page; four fictional events; validation of name and seats; capacity and waiting list rules; duplicate detection; closed and unknown events; a Reset button that restores the sample data; an optional link parameter `?event=E2` that preselects an event.

**Out of scope.** Login, payments, e-mail, real student records, saving data between visits (state lives only in the open page), editing or cancelling a request, a server or database.

## Inputs

| Input | Type | Valid values |
|---|---|---|
| `eventId` | choice from the event list. When the page opens, `E1` is selected; `?event=E2` in the link preselects that event instead. If the ID from the link is not in the list, no event is selected and a request gives `UNKNOWN_EVENT` until the user chooses an event. The value from the link is never displayed on the page | `E1`, `E2`, `E3`, `E4` |
| `name` | free text | after cleaning (trim; every run of whitespace characters, including tabs, line breaks and no-break spaces, becomes one space): 2 to 40 characters, first character a letter, then only letters, spaces, hyphens `-` or apostrophes `'` |
| `seats` | free text | after trimming: exactly one digit `1`, `2` or `3` |

## Output

| Field | Type | Meaning |
|---|---|---|
| `ok` | boolean | `true` only for `CONFIRMED` and `WAITLISTED` |
| `code` | one of the eight codes below, or `ERROR` for an unexpected failure | machine-readable result |
| `message` | text | shown to the user, exactly as in the table below |
| `seatsLeft` | number or `null` | seats left for the event after the request (`null` when the event is unknown or the input is invalid) |
| `waitlistPosition` | number or `null` | position on the waiting list, only for `WAITLISTED` |

A rejected request changes nothing: no seat is taken and nothing is added to the list.

## Sample data (fictional)

| ID | Event | Capacity | Waiting list limit | Registration | Requests at the start |
|---|---|---|---|---|---|
| E1 | Robotics Workshop | 5 | 2 | open | Aigerim Sadykova, 2 seats, confirmed → 3 seats left |
| E2 | Career Talk: First Internship | 2 | 1 | open | none → 2 seats left |
| E3 | Board Games Night | 10 | 2 | closed | none |
| E4 | Photo Walk | 3 | 0 | open | Nurlan Zhaksybekov, 3 seats, confirmed → 0 seats left |

## Rules (checked in this order, first match wins)

| # | Condition | Code | Message |
|---|---|---|---|
| 1 | name is not valid | `INVALID_NAME` | `Enter your name: 2 to 40 letters, spaces, hyphens or apostrophes.` |
| 2 | seats is not `1`, `2` or `3` | `INVALID_SEATS` | `Seats must be a whole number from 1 to 3.` |
| 3 | event ID is not in the list | `UNKNOWN_EVENT` | `Event not found. Choose an event from the list.` |
| 4 | registration for the event is closed | `EVENT_CLOSED` | `Registration for {event} is closed.` |
| 5 | the same name (ignoring case and extra spaces) already has a confirmed or waitlisted request for this event | `DUPLICATE` | `{name} already has a request for {event}.` |
| 6 | seats ≤ seats left | `CONFIRMED` | `Confirmed: {seats} seat(s) for {name} at {event}. Seats left: {seatsLeft}.` |
| 7 | waiting list is shorter than its limit | `WAITLISTED` | `Waitlisted: {name} is number {position} on the waiting list for {event}.` |
| 8 | otherwise | `EVENT_FULL` | `Not enough seats for {event}: {seatsLeft} left and the waiting list is full.` |

- `{name}` is the cleaned name (trimmed, repeated spaces collapsed), `{event}` is the event title.
- A request is never confirmed in part: 3 seats requested with 2 left goes to rule 7 or 8.
- Seats left = capacity − sum of confirmed seats. Waitlisted requests do not take seats.
- Unexpected failure of the rule code or of the page: the page shows the code `ERROR` and the message `Something went wrong. Your request was not saved.`, and the data and the tables stay as they were.
- Reset restores the sample data, clears the result and clears the name and seats fields. It does not change the selected event.

## Acceptance criteria

| ID | Criterion (observable) |
|---|---|
| AC1 | A valid request with enough seats is answered `CONFIRMED`; the message names the seats, the person and the event; seats left goes down by the requested number; the request appears in the list. |
| AC2 | When seats are not enough, the request is `WAITLISTED` with its position and seats left does not change; when the waiting list is at its limit the answer is `EVENT_FULL` and nothing is recorded. |
| AC3 | Invalid input (name or seats) is rejected with the specific message, nothing is recorded, and whatever was typed is displayed only as plain text (markup such as `<img onerror=...>` is never executed). |
| AC4 | The same person asking again for the same event (any letter case, extra spaces) gets `DUPLICATE`; seats left and the list do not change. |
| AC5 | A closed event gives `EVENT_CLOSED` and an unknown event ID (for example a link with `?event=E9`) gives `UNKNOWN_EVENT`; the page keeps working afterwards. |
| AC6 | Reset restores the sample data, and repeating the same sequence of requests after Reset gives the same answers. |

## Clarifications added in version 2

| # | Clarification | Why |
|---|---|---|
| C1 | Name cleaning turns every run of whitespace (not only spaces) into one space | The two implementations disagreed on a name with a tab or a no-break space inside |
| C2 | `E1` is selected when the page opens without `?event=` | The two implementations had different defaults |
| C3 | Reset also clears the name and seats fields | The two implementations disagreed |
| C4 | An unexpected failure has the code `ERROR`; data and tables stay as they were | The contract gave the message but no code (review finding R13) |
| C5 | The value of `?event=` is never displayed | Review findings R1 and R10 |

