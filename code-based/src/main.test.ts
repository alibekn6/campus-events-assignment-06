/** DOM tests for main.ts in jsdom: the form, the link parameter, plain-text rendering and failure handling. */
import { afterEach, describe, expect, it, vi } from 'vitest';
import html from '../index.html?raw';

async function openPage(query = ''): Promise<void> {
  // Test fixture only: the page shell from index.html (fixed markup, no user data).
  document.body.innerHTML = new DOMParser().parseFromString(html, 'text/html').body.innerHTML;
  window.history.replaceState({}, '', '/' + query);
  vi.resetModules();
  await import('./main');
}

const $ = <T extends HTMLElement>(sel: string) => document.querySelector(sel) as T;

function request(event: string | null, name: string, seats: string): [string, string] {
  if (event !== null) {
    $<HTMLSelectElement>('#event').value = event;
    $<HTMLSelectElement>('#event').dispatchEvent(new Event('change'));
  }
  $<HTMLInputElement>('#name').value = name;
  $<HTMLInputElement>('#seats').value = seats;
  $<HTMLButtonElement>('#request').click();
  return [$('#result-code').textContent ?? '', $('#result-message').textContent ?? ''];
}

function seatsLeftOf(id: string): number {
  const rows = [...document.querySelectorAll('#events-table tbody tr')];
  const row = rows.find((r) => r.children[0]?.textContent === id);
  return Number(row?.children[3]?.textContent);
}

const requestRows = () => document.querySelectorAll('#requests-table tbody tr').length;

afterEach(() => {
  vi.doUnmock('./seatRequest');
});

describe('page', () => {
  it('renders the form, the events and the starting requests', async () => {
    await openPage();
    expect($<HTMLSelectElement>('#event').value).toBe('');
    expect(seatsLeftOf('E1')).toBe(3);
    expect(seatsLeftOf('E4')).toBe(0);
    expect(requestRows()).toBe(2);
  });

  it('T1 through the form updates the result box and both tables', async () => {
    await openPage();
    expect(request('E1', 'Dana Akhmetova', '2')).toEqual([
      'CONFIRMED',
      'Confirmed: 2 seat(s) for Dana Akhmetova at Robotics Workshop. Seats left: 1.',
    ]);
    expect(seatsLeftOf('E1')).toBe(1);
    expect(requestRows()).toBe(3);
  });

  it('T7: markup in the name is never turned into elements', async () => {
    await openPage();
    const [code] = request('E1', '<img src=x onerror=alert(1)>', '1');
    expect(code).toBe('INVALID_NAME');
    expect(document.querySelectorAll('img').length).toBe(0);
    expect(requestRows()).toBe(2);
  });

  it('?event=E2 preselects E2', async () => {
    await openPage('?event=E2');
    expect($<HTMLSelectElement>('#event').value).toBe('E2');
  });

  it('T10: ?event=E9 selects nothing, the request uses E9, Reset restores, T1 works', async () => {
    await openPage('?event=E9');
    expect($<HTMLSelectElement>('#event').value).toBe('');
    expect($('#link-note').hidden).toBe(false);
    expect(request(null, 'Dana Akhmetova', '1')).toEqual([
      'UNKNOWN_EVENT',
      'Event not found. Choose an event from the list.',
    ]);
    $<HTMLButtonElement>('#reset').click();
    expect(seatsLeftOf('E1')).toBe(3);
    expect($('#result-code').textContent).toBe('');
    expect(request('E1', 'Dana Akhmetova', '2')[0]).toBe('CONFIRMED');
    expect(seatsLeftOf('E1')).toBe(1);
    expect($('#link-note').hidden).toBe(true); // choosing an event replaces the link ID
  });

  it('Reset restores the sample data', async () => {
    await openPage();
    request('E2', 'Timur Bekov', '2');
    request('E2', 'Aliya Nurlan', '1');
    $<HTMLButtonElement>('#reset').click();
    expect(seatsLeftOf('E2')).toBe(2);
    expect(requestRows()).toBe(2);
  });

  it('an unexpected failure shows the contract message and keeps the data', async () => {
    vi.doMock('./seatRequest', () => ({
      submitRequest: () => {
        throw new Error('boom');
      },
    }));
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    await openPage();
    expect(request('E1', 'Dana Akhmetova', '2')).toEqual(['ERROR', 'Something went wrong. Your request was not saved.']);
    expect(seatsLeftOf('E1')).toBe(3);
    expect(requestRows()).toBe(2);
    spy.mockRestore();
  });
});
