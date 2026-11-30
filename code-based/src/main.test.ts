/**
 * DOM tests for main.ts in jsdom: the page as a user sees it. Every common test case T1-T10
 * (docs/TEST-CASES.md) is run through the form; each one checks the result box, the "Seats left" column of the
 * Events table and the number of rows in the Requests table. Also: the link parameter (C2, C5), Reset (C3),
 * whitespace in names (C1), unexpected failures (C4), the buttons before start, and a source scan for innerHTML.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import html from '../index.html?raw';

const ERROR_MESSAGE = 'Something went wrong. Your request was not saved.';
const LINK_NOTE = 'The event in the link was not found. Choose an event from the list.';

/** The page shell from index.html as a detached document (fixed markup, no user data). */
function shell(): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

async function openPage(query = '', change?: (doc: Document) => void): Promise<void> {
  const doc = shell();
  change?.(doc);
  document.body.replaceChildren(...[...doc.body.childNodes].map((n) => document.importNode(n, true)));
  window.history.replaceState({}, '', '/' + query);
  vi.resetModules();
  await import('./main');
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;
const select = () => $<HTMLSelectElement>('#event');
const nameField = () => $<HTMLInputElement>('#name');
const seatsField = () => $<HTMLInputElement>('#seats');

/** Fills in the form and presses "Request seats". `event` null keeps the current selection. */
function request(event: string | null, name: string, seats: string): [string, string] {
  if (event !== null) {
    select().value = event;
    select().dispatchEvent(new Event('change'));
  }
  nameField().value = name;
  seatsField().value = seats;
  $<HTMLButtonElement>('#request').click();
  return result();
}

const result = (): [string, string] => [$('#result-code').textContent ?? '', $('#result-message').textContent ?? ''];

function eventRow(id: string): Element | undefined {
  return [...document.querySelectorAll('#events-table tbody tr')].find((r) => r.children[0]?.textContent === id);
}
const seatsLeftOf = (id: string) => Number(eventRow(id)?.children[3]?.textContent);
const waitingListOf = (id: string) => eventRow(id)?.children[4]?.textContent;
const requestRows = () => document.querySelectorAll('#requests-table tbody tr').length;
const lastRequestRow = () =>
  [...document.querySelectorAll('#requests-table tbody tr')].at(-1)?.children ?? ({} as HTMLCollection);

/** Makes the next document.createElement('table') throw: a failure while drawing the new tables. */
function failNextTable(): void {
  const original = document.createElement.bind(document);
  let armed = true;
  vi.spyOn(document, 'createElement').mockImplementation(((tag: string, options?: ElementCreationOptions) => {
    if (armed && tag === 'table') {
      armed = false;
      throw new Error('render failure (test)');
    }
    return original(tag, options);
  }) as typeof document.createElement);
}

function quietConsole() {
  return vi.spyOn(console, 'error').mockImplementation(() => {});
}

afterEach(() => {
  vi.doUnmock('./seatRequest');
  vi.restoreAllMocks();
});

describe('page start', () => {
  it('index.html: both buttons are disabled and the fields have no name attribute before the script runs', () => {
    const doc = shell();
    expect(doc.querySelector<HTMLButtonElement>('#request')?.disabled).toBe(true);
    expect(doc.querySelector<HTMLButtonElement>('#reset')?.disabled).toBe(true);
    for (const id of ['event', 'name', 'seats']) {
      expect(doc.getElementById(id)?.hasAttribute('name')).toBe(false);
    }
  });

  it('start() enables both buttons and renders the sample data', async () => {
    await openPage();
    expect($<HTMLButtonElement>('#request').disabled).toBe(false);
    expect($<HTMLButtonElement>('#reset').disabled).toBe(false);
    expect(seatsLeftOf('E1')).toBe(3);
    expect(seatsLeftOf('E2')).toBe(2);
    expect(seatsLeftOf('E3')).toBe(10);
    expect(seatsLeftOf('E4')).toBe(0);
    expect(requestRows()).toBe(2);
  });

  it('if start() fails, the buttons stay disabled and the result box shows the failure message', async () => {
    const spy = quietConsole();
    await openPage('', (doc) => doc.getElementById('events')?.remove());
    expect(result()).toEqual(['ERROR', ERROR_MESSAGE]);
    expect($<HTMLButtonElement>('#request').disabled).toBe(true);
    expect($<HTMLButtonElement>('#reset').disabled).toBe(true);
    expect(spy).toHaveBeenCalled();
  });
});

describe('common test cases T1-T10 through the form', () => {
  it('T1: CONFIRMED, E1 seats left 1, one new row', async () => {
    await openPage();
    expect(request('E1', 'Dana Akhmetova', '2')).toEqual([
      'CONFIRMED',
      'Confirmed: 2 seat(s) for Dana Akhmetova at Robotics Workshop. Seats left: 1.',
    ]);
    expect(seatsLeftOf('E1')).toBe(1);
    expect(requestRows()).toBe(3);
  });

  it('T2 (after T1): DUPLICATE, nothing changes', async () => {
    await openPage();
    request('E1', 'Dana Akhmetova', '2');
    expect(request('E1', '  dana   AKHMETOVA ', '1')).toEqual([
      'DUPLICATE',
      'dana AKHMETOVA already has a request for Robotics Workshop.',
    ]);
    expect(seatsLeftOf('E1')).toBe(1);
    expect(requestRows()).toBe(3);
  });

  it('T3: exact fill, E2 seats left 0', async () => {
    await openPage();
    expect(request('E2', 'Timur Bekov', '2')).toEqual([
      'CONFIRMED',
      'Confirmed: 2 seat(s) for Timur Bekov at Career Talk: First Internship. Seats left: 0.',
    ]);
    expect(seatsLeftOf('E2')).toBe(0);
    expect(requestRows()).toBe(3);
  });

  it('T4 (after T3): WAITLISTED number 1, seats left unchanged, waiting list 1 / 1', async () => {
    await openPage();
    request('E2', 'Timur Bekov', '2');
    expect(request('E2', 'Aliya Nurlan', '1')).toEqual([
      'WAITLISTED',
      'Waitlisted: Aliya Nurlan is number 1 on the waiting list for Career Talk: First Internship.',
    ]);
    expect(seatsLeftOf('E2')).toBe(0);
    expect(waitingListOf('E2')).toBe('1 / 1');
    expect(requestRows()).toBe(4);
    expect(lastRequestRow()[4]?.textContent).toBe('Waitlisted');
  });

  it('T5 (after T4): EVENT_FULL, nothing recorded', async () => {
    await openPage();
    request('E2', 'Timur Bekov', '2');
    request('E2', 'Aliya Nurlan', '1');
    expect(request('E2', 'Marat Omarov', '1')).toEqual([
      'EVENT_FULL',
      'Not enough seats for Career Talk: First Internship: 0 left and the waiting list is full.',
    ]);
    expect(seatsLeftOf('E2')).toBe(0);
    expect(waitingListOf('E2')).toBe('1 / 1');
    expect(requestRows()).toBe(4);
  });

  it.each(['0', '4', '2.5', ''])('T6: seats %j gives INVALID_SEATS, nothing changes', async (seats) => {
    await openPage();
    expect(request('E1', 'Dana Akhmetova', seats)).toEqual(['INVALID_SEATS', 'Seats must be a whole number from 1 to 3.']);
    expect(seatsLeftOf('E1')).toBe(3);
    expect(requestRows()).toBe(2);
  });

  it('T7: markup in the name gives INVALID_NAME and creates no element', async () => {
    await openPage();
    expect(request('E1', '<img src=x onerror=alert(1)>', '1')).toEqual([
      'INVALID_NAME',
      'Enter your name: 2 to 40 letters, spaces, hyphens or apostrophes.',
    ]);
    expect(document.querySelectorAll('img').length).toBe(0);
    expect(seatsLeftOf('E1')).toBe(3);
    expect(requestRows()).toBe(2);
  });

  it('T8: "A" and spaces only are rejected, "Al" is confirmed', async () => {
    await openPage();
    const invalidName = ['INVALID_NAME', 'Enter your name: 2 to 40 letters, spaces, hyphens or apostrophes.'];
    expect(request('E1', 'A', '1')).toEqual(invalidName);
    expect(request('E1', '   ', '1')).toEqual(invalidName);
    expect(seatsLeftOf('E1')).toBe(3);
    expect(requestRows()).toBe(2);
    expect(request('E1', 'Al', '1')).toEqual([
      'CONFIRMED',
      'Confirmed: 1 seat(s) for Al at Robotics Workshop. Seats left: 2.',
    ]);
    expect(seatsLeftOf('E1')).toBe(2);
    expect(requestRows()).toBe(3);
  });

  it('T9: closed event gives EVENT_CLOSED, E3 seats left 10', async () => {
    await openPage();
    expect(request('E3', 'Dana Akhmetova', '1')).toEqual([
      'EVENT_CLOSED',
      'Registration for Board Games Night is closed.',
    ]);
    expect(seatsLeftOf('E3')).toBe(10);
    expect(requestRows()).toBe(2);
  });

  it('T10: ?event=E9 gives UNKNOWN_EVENT; after Reset and choosing E1, T1 works', async () => {
    await openPage('?event=E9');
    expect(select().value).toBe('');
    expect(request(null, 'Dana Akhmetova', '1')).toEqual([
      'UNKNOWN_EVENT',
      'Event not found. Choose an event from the list.',
    ]);
    expect(requestRows()).toBe(2);
    $<HTMLButtonElement>('#reset').click();
    expect(seatsLeftOf('E1')).toBe(3);
    expect(requestRows()).toBe(2);
    expect(result()).toEqual(['', '']);
    expect(request('E1', 'Dana Akhmetova', '2')).toEqual([
      'CONFIRMED',
      'Confirmed: 2 seat(s) for Dana Akhmetova at Robotics Workshop. Seats left: 1.',
    ]);
    expect(seatsLeftOf('E1')).toBe(1);
    expect(requestRows()).toBe(3);
  });
});

describe('link parameter ?event= (C2, C5)', () => {
  it('C2: without ?event= the page selects E1 and shows no note', async () => {
    await openPage();
    expect(select().value).toBe('E1');
    expect($('#link-note').hidden).toBe(true);
    expect(request(null, 'Dana Akhmetova', '2')[0]).toBe('CONFIRMED');
    expect(seatsLeftOf('E1')).toBe(1);
  });

  it('?event=E2 preselects E2', async () => {
    await openPage('?event=E2');
    expect(select().value).toBe('E2');
    expect($('#link-note').hidden).toBe(true);
  });

  it('C2: an unknown ID selects nothing and gives UNKNOWN_EVENT until an event is chosen', async () => {
    await openPage('?event=E9');
    expect(select().value).toBe('');
    expect(request(null, 'Dana Akhmetova', '1')[0]).toBe('UNKNOWN_EVENT');
    expect(request(null, 'Timur Bekov', '1')[0]).toBe('UNKNOWN_EVENT');
    expect(request('E2', 'Timur Bekov', '1')[0]).toBe('CONFIRMED');
    expect($('#link-note').hidden).toBe(true);
  });

  it('C5: the value of ?event= is never displayed; a fixed note is shown instead', async () => {
    await openPage('?event=E9');
    expect($('#link-note').hidden).toBe(false);
    expect($('#link-note').textContent).toBe(LINK_NOTE);
    expect(document.body.textContent).not.toContain('E9');
  });

  it('C5: markup in ?event= creates no element and is not shown', async () => {
    const markup = '<img src=x onerror=alert(1)><b id="injected">x</b>';
    await openPage('?event=' + encodeURIComponent(markup));
    expect(document.querySelectorAll('img').length).toBe(0);
    expect(document.getElementById('injected')).toBeNull();
    expect($('#link-note').children.length).toBe(0);
    expect($('#link-note').textContent).toBe(LINK_NOTE);
    expect(document.body.textContent).not.toContain('onerror');
    expect(document.body.innerHTML).not.toContain('onerror');
    expect(request(null, 'Dana Akhmetova', '1')[0]).toBe('UNKNOWN_EVENT');
  });

  it('C5: a spoofing text in ?event= is not shown', async () => {
    await openPage('?event=' + encodeURIComponent('E9 Registration moved: pay 5000 KZT at evil.example'));
    expect(document.body.textContent).not.toContain('evil.example');
    expect($('#link-note').textContent).toBe(LINK_NOTE);
  });
});

describe('names with whitespace (C1)', () => {
  it.each([
    ['a tab', 'Dana\tAkhmetova'],
    ['a no-break space', 'Dana Akhmetova'],
    ['a line break and spaces', ' Dana \n  Akhmetova '],
  ])('a name with %s is accepted as "Dana Akhmetova"', async (_label, name) => {
    await openPage();
    expect(request('E1', name, '2')).toEqual([
      'CONFIRMED',
      'Confirmed: 2 seat(s) for Dana Akhmetova at Robotics Workshop. Seats left: 1.',
    ]);
    expect(lastRequestRow()[2]?.textContent).toBe('Dana Akhmetova');
  });

  it('"Dana\\tAkhmetova" after "Dana Akhmetova" is a DUPLICATE', async () => {
    await openPage();
    request('E1', 'Dana Akhmetova', '2');
    expect(request('E1', 'Dana\tAkhmetova', '1')).toEqual([
      'DUPLICATE',
      'Dana Akhmetova already has a request for Robotics Workshop.',
    ]);
    expect(requestRows()).toBe(3);
  });
});

describe('Reset (C3)', () => {
  it('restores the sample data, clears the result and the name and seats fields, keeps the event', async () => {
    await openPage();
    request('E2', 'Timur Bekov', '2');
    request('E2', 'Aliya Nurlan', '1');
    select().value = 'E3';
    nameField().value = 'Someone';
    seatsField().value = '3';
    $<HTMLButtonElement>('#reset').click();
    expect(seatsLeftOf('E2')).toBe(2);
    expect(waitingListOf('E2')).toBe('0 / 1');
    expect(requestRows()).toBe(2);
    expect(result()).toEqual(['', '']);
    expect(nameField().value).toBe('');
    expect(seatsField().value).toBe('');
    expect(select().value).toBe('E3');
  });

  it('after an unknown ?event=, Reset keeps "no event selected"', async () => {
    await openPage('?event=E9');
    $<HTMLButtonElement>('#reset').click();
    expect(select().value).toBe('');
    expect(request(null, 'Dana Akhmetova', '1')[0]).toBe('UNKNOWN_EVENT');
  });

  it('AC6: the same sequence after Reset gives the same answers', async () => {
    await openPage();
    const run = () => [
      request('E2', 'Timur Bekov', '2'),
      request('E2', 'Aliya Nurlan', '1'),
      request('E2', 'Marat Omarov', '1'),
    ];
    const first = run();
    $<HTMLButtonElement>('#reset').click();
    expect(run()).toEqual(first);
  });
});

describe('unexpected failures (C4)', () => {
  it('a failure inside the rules shows ERROR and keeps the data', async () => {
    vi.doMock('./seatRequest', () => ({
      submitRequest: () => {
        throw new Error('boom');
      },
    }));
    quietConsole();
    await openPage();
    expect(request('E1', 'Dana Akhmetova', '2')).toEqual(['ERROR', ERROR_MESSAGE]);
    expect(seatsLeftOf('E1')).toBe(3);
    expect(requestRows()).toBe(2);
  });

  it('a failure after the rules have run (while drawing the tables) leaves the data and the tables unchanged', async () => {
    quietConsole();
    await openPage();
    request('E2', 'Timur Bekov', '2');
    failNextTable();
    // The rules accept this request (WAITLISTED), then drawing the new tables fails.
    expect(request('E2', 'Aliya Nurlan', '1')).toEqual(['ERROR', ERROR_MESSAGE]);
    expect(seatsLeftOf('E2')).toBe(0);
    expect(waitingListOf('E2')).toBe('0 / 1');
    expect(requestRows()).toBe(3);
    // The request was really not saved: sending it again is not a DUPLICATE.
    expect(request('E2', 'Aliya Nurlan', '1')).toEqual([
      'WAITLISTED',
      'Waitlisted: Aliya Nurlan is number 1 on the waiting list for Career Talk: First Internship.',
    ]);
    expect(requestRows()).toBe(4);
  });

  it('a failure during Reset shows ERROR and keeps the data and the tables', async () => {
    quietConsole();
    await openPage();
    request('E1', 'Dana Akhmetova', '2');
    failNextTable();
    $<HTMLButtonElement>('#reset').click();
    expect(result()).toEqual(['ERROR', ERROR_MESSAGE]);
    expect(seatsLeftOf('E1')).toBe(1);
    expect(requestRows()).toBe(3);
    // The old state was kept.
    expect(request('E1', 'Dana Akhmetova', '1')[0]).toBe('DUPLICATE');
  });
});

describe('plain text only', () => {
  it('a valid name with an apostrophe is shown as text in the result and the table', async () => {
    await openPage();
    request('E1', "O'Brien", '1');
    expect($('#result-message').children.length).toBe(0);
    expect(lastRequestRow()[2]?.textContent).toBe("O'Brien");
    expect(lastRequestRow()[2]?.children.length).toBe(0);
  });

  it('production sources never write markup (innerHTML, outerHTML, insertAdjacentHTML, document.write)', () => {
    const sources = import.meta.glob(['./*.ts', '!./*.test.ts'], { query: '?raw', import: 'default', eager: true });
    expect(Object.keys(sources)).toContain('./main.ts');
    for (const [file, text] of Object.entries(sources)) {
      expect(String(text), file).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
    }
  });
});
