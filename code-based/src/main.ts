/**
 * DOM only: reads the form, calls the validation/rules/messages modules (through submitRequest),
 * renders the result box and the two tables. State lives only in this module's memory.
 * All text goes into the page through textContent / option text, never innerHTML.
 */
import './style.css';
import { seatsLeft, waitlistCount, type CampusEvent, type SeatRequest } from './data';
import { linkNote, UNEXPECTED_ERROR_CODE, UNEXPECTED_ERROR_MESSAGE } from './messages';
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

function renderEvents(container: HTMLElement, events: readonly CampusEvent[], requests: readonly SeatRequest[]): void {
  const rows = events.map((e) => [
    e.id,
    e.title,
    e.capacity,
    seatsLeft(e, requests),
    `${waitlistCount(e, requests)} / ${e.waitlistLimit}`,
    e.registrationOpen ? 'Open' : 'Closed',
  ]);
  container.replaceChildren(
    buildTable('events-table', 'Events', ['ID', 'Event', 'Capacity', 'Seats left', 'Waiting list', 'Registration'], rows),
  );
}

function renderRequests(container: HTMLElement, events: readonly CampusEvent[], requests: readonly SeatRequest[]): void {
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
    container.replaceChildren(table, p);
  } else {
    container.replaceChildren(table);
  }
}

function byId<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`missing element #${id}`);
  return el as T;
}

function start(): void {
  const form = byId<HTMLFormElement>('request-form');
  const eventSelect = byId<HTMLSelectElement>('event');
  const nameInput = byId<HTMLInputElement>('name');
  const seatsInput = byId<HTMLInputElement>('seats');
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

  // ?event=E2 preselects E2. An unknown ID selects nothing and is used for the request
  // until the user chooses an event from the list.
  const link = parseLinkEvent(
    window.location.search,
    state.events.map((e) => e.id),
  );
  let linkEventId: string | null = link.linkId;
  if (link.selectedId) eventSelect.value = link.selectedId;

  function renderLinkNote(): void {
    linkNoteEl.textContent = linkEventId === null ? '' : linkNote(linkEventId);
    linkNoteEl.hidden = linkEventId === null;
  }

  function renderTables(): void {
    renderEvents(eventsEl, state.events, state.requests);
    renderRequests(requestsEl, state.events, state.requests);
  }

  function showResult(code: string, message: string, ok: boolean | null): void {
    resultCode.textContent = code;
    resultMessage.textContent = message;
    if (ok === null) delete resultBox.dataset.ok;
    else resultBox.dataset.ok = String(ok);
  }

  eventSelect.addEventListener('change', () => {
    linkEventId = null;
    renderLinkNote();
  });

  form.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const eventId = eventSelect.value !== '' ? eventSelect.value : (linkEventId ?? '');
    try {
      const { state: next, output } = submitRequest(state, {
        eventId,
        name: nameInput.value,
        seats: seatsInput.value,
      });
      state = next;
      showResult(output.code, output.message, output.ok);
    } catch (err) {
      // The state is only replaced after a successful call, so the data stays as it was.
      console.error(err);
      showResult(UNEXPECTED_ERROR_CODE, UNEXPECTED_ERROR_MESSAGE, false);
    }
    renderTables();
  });

  resetButton.addEventListener('click', () => {
    state = initialState();
    showResult('', '', null);
    renderTables();
  });

  renderLinkNote();
  renderTables();
}

start();
