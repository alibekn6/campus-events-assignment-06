import './style.css';
import { EVENTS, INITIAL_REQUESTS, seatsLeft, waitlistCount, type CampusEvent, type SeatRequest } from './data';

type Cell = string | number;

function buildTable(caption: string, headers: string[], rows: Cell[][]): HTMLTableElement {
  const table = document.createElement('table');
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
    buildTable('Events', ['ID', 'Event', 'Capacity', 'Seats left', 'Waiting list', 'Registration'], rows),
  );
}

function renderRequests(container: HTMLElement, events: readonly CampusEvent[], requests: readonly SeatRequest[]): void {
  if (requests.length === 0) {
    const p = document.createElement('p');
    p.textContent = 'No requests yet.';
    container.replaceChildren(p);
    return;
  }
  const titleOf = (id: string) => events.find((e) => e.id === id)?.title ?? id;
  const rows = requests.map((r, i) => [
    i + 1,
    `${r.eventId} ${titleOf(r.eventId)}`,
    r.name,
    r.seats,
    r.status === 'CONFIRMED' ? 'Confirmed' : 'Waitlisted',
  ]);
  container.replaceChildren(buildTable('Requests', ['#', 'Event', 'Name', 'Seats', 'Status'], rows));
}

const eventsEl = document.getElementById('events');
const requestsEl = document.getElementById('requests');
if (eventsEl && requestsEl) {
  renderEvents(eventsEl, EVENTS, INITIAL_REQUESTS);
  renderRequests(requestsEl, EVENTS, INITIAL_REQUESTS);
}
