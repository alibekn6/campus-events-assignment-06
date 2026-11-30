/**
 * DOM only: reads the form, calls the validation/rules/messages modules (through submitRequest),
 * renders the result box and the two tables. State lives only in this module's memory.
 * All text goes into the page through textContent / option text, never as markup
 * (src/main.test.ts scans the production sources for the HTML-writing DOM properties).
 *
 * Unexpected failures (contract C4): every step that can fail (rules, message, building the new tables,
 * writing the result) runs first and the state is replaced last. If anything throws, the page shows the
 * code ERROR with the contract message and renders the tables again from the old state.
 */
import './style.css';
import { seatsLeft, waitlistCount, type CampusEvent, type SeatRequest } from './data';
import { LINK_NOT_FOUND_NOTE, UNEXPECTED_ERROR_CODE, UNEXPECTED_ERROR_MESSAGE } from './messages';
import { initialState, type RegistrationState } from './registration';
import { submitRequest } from './seatRequest';
import { parseLinkEvent } from './validation';

type Cell = string | number;

function buildTable(id: string, caption: string, headers: string[], rows: Cell[][]): HTMLTableElement {
  const table = document.createElement('table');
  table.id = id;
  const cap = document.createElement('caption');
  cap.textContent = caption;
  table.append(cap);

  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const h of headers) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = h;
    headRow.append(th);
  }
  thead.append(headRow);
  table.append(thead);

  const tbody = document.createElement('tbody');
  for (const row of rows) {
    const tr = document.createElement('tr');
    for (const cell of row) {
      const td = document.createElement('td');
      td.textContent = String(cell);
      tr.append(td);
    }
    tbody.append(tr);
  }
  table.append(tbody);
  return table;
}

function eventsTable(events: readonly CampusEvent[], requests: readonly SeatRequest[]): HTMLTableElement {
  const rows = events.map((e) => [
    e.id,
    e.title,
    e.capacity,
    seatsLeft(e, requests),
    `${waitlistCount(e, requests)} / ${e.waitlistLimit}`,
    e.registrationOpen ? 'Open' : 'Closed',
  ]);
  return buildTable('events-table', 'Events', ['ID', 'Event', 'Capacity', 'Seats left', 'Waiting list', 'Registration'], rows);
}

function requestsContent(events: readonly CampusEvent[], requests: readonly SeatRequest[]): HTMLElement[] {
  const titleOf = (id: string) => events.find((e) => e.id === id)?.title ?? id;
  const rows = requests.map((r, i) => [
    i + 1,
    `${r.eventId} ${titleOf(r.eventId)}`,
    r.name,
    r.seats,
    r.status === 'CONFIRMED' ? 'Confirmed' : 'Waitlisted',
  ]);
  // The table is always present (the browser test counts its body rows); an empty list adds a note.
  const table = buildTable('requests-table', 'Requests', ['#', 'Event', 'Name', 'Seats', 'Status'], rows);
  if (requests.length === 0) {
    const p = document.createElement('p');
    p.className = 'empty';
    p.textContent = 'No requests yet.';
    return [table, p];
  }
  return [table];
}

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el as T;
}

/** The event selected when the page opens without ?event= (contract C2). */
const DEFAULT_EVENT_ID = 'E1';

function start(): void {
  const form = byId<HTMLFormElement>('request-form');
  const eventSelect = byId<HTMLSelectElement>('event');
  const nameInput = byId<HTMLInputElement>('name');
  const seatsInput = byId<HTMLInputElement>('seats');
  const requestButton = byId<HTMLButtonElement>('request');
  const resetButton = byId<HTMLButtonElement>('reset');
  const linkNoteEl = byId<HTMLElement>('link-note');
  const resultBox = byId<HTMLElement>('result');
  const resultCode = byId<HTMLElement>('result-code');
  const resultMessage = byId<HTMLElement>('result-message');
  const eventsEl = byId<HTMLElement>('events');
  const requestsEl = byId<HTMLElement>('requests');

  let state: RegistrationState = initialState();

  for (const e of state.events) {
    eventSelect.append(new Option(`${e.id} ${e.title}`, e.id));
  }

  // No ?event=: E1. ?event=E2: E2. Any other value: nothing is selected, a fixed note is shown and a
  // request gives UNKNOWN_EVENT until the user chooses an event. The link value itself is not kept (C5).
  const link = parseLinkEvent(
    window.location.search,
    state.events.map((e) => e.id),
    DEFAULT_EVENT_ID,
  );
  if (link.selectedId !== null) eventSelect.value = link.selectedId;
  linkNoteEl.textContent = link.notFound ? LINK_NOT_FOUND_NOTE : '';
  linkNoteEl.hidden = !link.notFound;

  /** Builds both tables for the given state first, then puts them into the page. */
  function renderTables(s: RegistrationState): void {
    const events = eventsTable(s.events, s.requests);
    const requests = requestsContent(s.events, s.requests);
    eventsEl.replaceChildren(events);
    requestsEl.replaceChildren(...requests);
  }

  function showResult(code: string, message: string, ok: boolean | null): void {
    resultCode.textContent = code;
    resultMessage.textContent = message;
    if (ok === null) delete resultBox.dataset.ok;
    else resultBox.dataset.ok = String(ok);
  }

  /** Contract C4: show ERROR and draw the tables from the state that was kept. */
  function showFailure(err: unknown): void {
    console.error(err);
    try {
      renderTables(state);
    } catch (renderErr) {
      console.error(renderErr);
    }
    showResult(UNEXPECTED_ERROR_CODE, UNEXPECTED_ERROR_MESSAGE, false);
  }

  eventSelect.addEventListener('change', () => {
    linkNoteEl.textContent = '';
    linkNoteEl.hidden = true;
  });

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    try {
      // An empty value (nothing selected, e.g. after an unknown ?event=) gives UNKNOWN_EVENT.
      const { state: next, output } = submitRequest(state, {
        eventId: eventSelect.value,
        name: nameInput.value,
        seats: seatsInput.value,
      });
      renderTables(next);
      showResult(output.code, output.message, output.ok);
      state = next; // last: nothing after this can fail
    } catch (err) {
      showFailure(err);
    }
  });

  // Reset (contract C3): sample data, empty result, empty name and seats; the selected event stays.
  resetButton.addEventListener('click', () => {
    try {
      const fresh = initialState();
      renderTables(fresh);
      showResult('', '', null);
      nameInput.value = '';
      seatsInput.value = '';
      state = fresh; // last
    } catch (err) {
      showFailure(err);
    }
  });

  renderTables(state);
  requestButton.disabled = false;
  resetButton.disabled = false;
}

try {
  start();
} catch (err) {
  // The buttons stay disabled (index.html), so the form cannot be used. Show the contract failure message
  // when the result box exists.
  console.error(err);
  const code = document.getElementById('result-code');
  const message = document.getElementById('result-message');
  if (code && message) {
    code.textContent = UNEXPECTED_ERROR_CODE;
    message.textContent = UNEXPECTED_ERROR_MESSAGE;
  }
}
