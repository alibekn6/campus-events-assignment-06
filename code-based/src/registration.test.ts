import { describe, expect, it } from 'vitest';
import { seatsLeft } from './data';
import { initialState, register, type RegistrationState } from './registration';
import type { SeatCount, ValidRequest } from './validation';

function req(eventId: string, name: string, seats: SeatCount): ValidRequest {
  return { eventId, name, seats };
}

function left(state: RegistrationState, id: string): number {
  const e = state.events.find((x) => x.id === id);
  if (!e) throw new Error(id);
  return seatsLeft(e, state.requests);
}

describe('register: rules 3 to 8', () => {
  it('rule 3: unknown event -> UNKNOWN_EVENT, seatsLeft null, state unchanged', () => {
    const s = initialState();
    const out = register(s, req('E9', 'Dana Akhmetova', 1));
    expect(out.result).toMatchObject({ code: 'UNKNOWN_EVENT', event: null, seatsLeft: null, waitlistPosition: null });
    expect(out.state).toBe(s);
  });

  it('rule 4: closed event -> EVENT_CLOSED, state unchanged', () => {
    const s = initialState();
    const out = register(s, req('E3', 'Dana Akhmetova', 1));
    expect(out.result).toMatchObject({ code: 'EVENT_CLOSED', seatsLeft: 10 });
    expect(out.state).toBe(s);
  });

  it('rule 4 comes before rule 5 (closed wins over duplicate)', () => {
    const s: RegistrationState = {
      ...initialState(),
      requests: [{ eventId: 'E3', name: 'Dana', seats: 1, status: 'CONFIRMED' }],
    };
    expect(register(s, req('E3', 'Dana', 1)).result.code).toBe('EVENT_CLOSED');
  });

  it('rule 5: same name ignoring case and extra spaces -> DUPLICATE, state unchanged', () => {
    const s = initialState();
    const out = register(s, req('E1', 'AIGERIM sadykova', 1));
    expect(out.result).toMatchObject({ code: 'DUPLICATE', seatsLeft: 3 });
    expect(out.state).toBe(s);
  });

  it('rule 5 also matches a waitlisted request', () => {
    let s = register(initialState(), req('E2', 'Timur Bekov', 2)).state;
    s = register(s, req('E2', 'Aliya Nurlan', 1)).state;
    expect(register(s, req('E2', 'aliya nurlan', 1)).result.code).toBe('DUPLICATE');
  });

  it('rule 5 only looks at the same event', () => {
    expect(register(initialState(), req('E2', 'Aigerim Sadykova', 1)).result.code).toBe('CONFIRMED');
  });

  it('rule 5 comes before rule 8 (duplicate on a full event)', () => {
    expect(register(initialState(), req('E4', 'nurlan zhaksybekov', 1)).result.code).toBe('DUPLICATE');
  });

  it('rule 6: enough seats -> CONFIRMED, seats taken, request added', () => {
    const s = initialState();
    const out = register(s, req('E1', 'Dana Akhmetova', 3));
    expect(out.result).toMatchObject({ code: 'CONFIRMED', seatsLeft: 0, waitlistPosition: null });
    expect(left(out.state, 'E1')).toBe(0);
    expect(out.state.requests.at(-1)).toEqual({ eventId: 'E1', name: 'Dana Akhmetova', seats: 3, status: 'CONFIRMED' });
    expect(s.requests).toHaveLength(2); // the old state is not mutated
  });

  it('rule 7: never confirmed in part -> WAITLISTED, seats unchanged', () => {
    const s = register(initialState(), req('E1', 'Dana Akhmetova', 2)).state; // 1 left
    const out = register(s, req('E1', 'Timur Bekov', 2));
    expect(out.result).toMatchObject({ code: 'WAITLISTED', seatsLeft: 1, waitlistPosition: 1 });
    expect(left(out.state, 'E1')).toBe(1);
    expect(out.state.requests.at(-1)?.status).toBe('WAITLISTED');
  });

  it('rule 7: positions count up to the limit', () => {
    let s = register(initialState(), req('E1', 'Dana Akhmetova', 3)).state; // 0 left, limit 2
    const first = register(s, req('E1', 'Timur Bekov', 1));
    s = first.state;
    const second = register(s, req('E1', 'Aliya Nurlan', 1));
    expect(first.result.waitlistPosition).toBe(1);
    expect(second.result.waitlistPosition).toBe(2);
  });

  it('rule 8: waiting list full -> EVENT_FULL, state unchanged', () => {
    const s = initialState();
    const out = register(s, req('E4', 'Dana Akhmetova', 1)); // 0 left, waiting list limit 0
    expect(out.result).toMatchObject({ code: 'EVENT_FULL', seatsLeft: 0 });
    expect(out.state).toBe(s);
  });

  it('initialState returns fresh copies each time', () => {
    const a = initialState();
    const b = initialState();
    expect(a).toEqual(b);
    expect(a.requests).not.toBe(b.requests);
  });
});
