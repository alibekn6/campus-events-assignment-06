import { describe, expect, it } from 'vitest';
import { EVENTS, INITIAL_REQUESTS, seatsLeft, waitlistCount, type CampusEvent } from './data';

function byId(id: string): CampusEvent {
  const event = EVENTS.find((e) => e.id === id);
  if (!event) throw new Error(`missing event ${id}`);
  return event;
}

describe('sample data', () => {
  it('has the four events E1 to E4 in order', () => {
    expect(EVENTS.map((e) => e.id)).toEqual(['E1', 'E2', 'E3', 'E4']);
  });

  it('only E3 has registration closed', () => {
    expect(EVENTS.filter((e) => !e.registrationOpen).map((e) => e.id)).toEqual(['E3']);
  });

  it('starts with two confirmed requests and an empty waiting list', () => {
    expect(INITIAL_REQUESTS).toHaveLength(2);
    expect(INITIAL_REQUESTS.every((r) => r.status === 'CONFIRMED')).toBe(true);
    for (const e of EVENTS) expect(waitlistCount(e, INITIAL_REQUESTS)).toBe(0);
  });
});

describe('seatsLeft', () => {
  it.each([
    ['E1', 3],
    ['E2', 2],
    ['E3', 10],
    ['E4', 0],
  ])('%s has %i seats left at the start', (id, expected) => {
    expect(seatsLeft(byId(id), INITIAL_REQUESTS)).toBe(expected);
  });

  it('ignores waitlisted requests and other events', () => {
    const e2 = byId('E2');
    expect(
      seatsLeft(e2, [
        { eventId: 'E2', name: 'Test Person', seats: 3, status: 'WAITLISTED' },
        { eventId: 'E1', name: 'Other Person', seats: 1, status: 'CONFIRMED' },
      ]),
    ).toBe(2);
  });
});
