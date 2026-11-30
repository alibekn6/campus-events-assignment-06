/** Common test cases T1-T10 (docs/TEST-CASES.md) run against the core logic, plus the output fields. */
import { beforeEach, describe, expect, it } from 'vitest';
import { seatsLeft } from './data';
import { messageFor, UNEXPECTED_ERROR_MESSAGE } from './messages';
import { initialState, type RegistrationState } from './registration';
import { submitRequest, type RequestOutput } from './seatRequest';

const NAME_MSG = 'Enter your name: 2 to 40 letters, spaces, hyphens or apostrophes.';
const SEATS_MSG = 'Seats must be a whole number from 1 to 3.';

let state: RegistrationState;

function send(eventId: string, name: string, seats: string): RequestOutput {
  const out = submitRequest(state, { eventId, name, seats });
  state = out.state;
  return out.output;
}

function left(id: string): number {
  const e = state.events.find((x) => x.id === id);
  if (!e) throw new Error(id);
  return seatsLeft(e, state.requests);
}

function reset(): void {
  state = initialState();
}

beforeEach(reset);

describe('common test cases', () => {
  it('T1 normal: confirmed', () => {
    const o = send('E1', 'Dana Akhmetova', '2');
    expect(o.code).toBe('CONFIRMED');
    expect(o.message).toBe('Confirmed: 2 seat(s) for Dana Akhmetova at Robotics Workshop. Seats left: 1.');
    expect(left('E1')).toBe(1);
    expect(state.requests).toHaveLength(3);
  });

  it('T2 repeated operation: duplicate after T1', () => {
    send('E1', 'Dana Akhmetova', '2');
    const o = send('E1', '  dana   AKHMETOVA ', '1');
    expect(o.code).toBe('DUPLICATE');
    expect(o.message).toBe('dana AKHMETOVA already has a request for Robotics Workshop.');
    expect(left('E1')).toBe(1);
    expect(state.requests).toHaveLength(3);
  });

  it('T3, T4, T5 boundaries on E2: exact fill, one over, waiting list full', () => {
    const t3 = send('E2', 'Timur Bekov', '2');
    expect([t3.code, t3.message, left('E2')]).toEqual([
      'CONFIRMED',
      'Confirmed: 2 seat(s) for Timur Bekov at Career Talk: First Internship. Seats left: 0.',
      0,
    ]);
    const t4 = send('E2', 'Aliya Nurlan', '1');
    expect([t4.code, t4.message, left('E2')]).toEqual([
      'WAITLISTED',
      'Waitlisted: Aliya Nurlan is number 1 on the waiting list for Career Talk: First Internship.',
      0,
    ]);
    const count = state.requests.length;
    const t5 = send('E2', 'Marat Omarov', '1');
    expect([t5.code, t5.message, left('E2')]).toEqual([
      'EVENT_FULL',
      'Not enough seats for Career Talk: First Internship: 0 left and the waiting list is full.',
      0,
    ]);
    expect(state.requests).toHaveLength(count);
  });

  it.each(['0', '4', '2.5', ''])('T6 invalid seats %j', (seats) => {
    const o = send('E1', 'Dana Akhmetova', seats);
    expect([o.code, o.message, left('E1')]).toEqual(['INVALID_SEATS', SEATS_MSG, 3]);
    expect(state.requests).toHaveLength(2);
  });

  it('T7 invalid name with markup', () => {
    const o = send('E1', '<img src=x onerror=alert(1)>', '1');
    expect([o.code, o.message, left('E1')]).toEqual(['INVALID_NAME', NAME_MSG, 3]);
    expect(state.requests).toHaveLength(2);
  });

  it('T8 name boundaries: 1 character, spaces only, 2 characters', () => {
    expect(send('E1', 'A', '1').code).toBe('INVALID_NAME');
    expect(send('E1', '   ', '1').code).toBe('INVALID_NAME');
    expect(left('E1')).toBe(3);
    const o = send('E1', 'Al', '1');
    expect([o.code, o.message, left('E1')]).toEqual([
      'CONFIRMED',
      'Confirmed: 1 seat(s) for Al at Robotics Workshop. Seats left: 2.',
      2,
    ]);
  });

  it('T9 closed event', () => {
    const o = send('E3', 'Dana Akhmetova', '1');
    expect([o.code, o.message, left('E3')]).toEqual(['EVENT_CLOSED', 'Registration for Board Games Night is closed.', 10]);
  });

  it('T10 unknown event from the link, then Reset, then T1 again', () => {
    const o = send('E9', 'Dana Akhmetova', '1');
    expect([o.code, o.message]).toEqual(['UNKNOWN_EVENT', 'Event not found. Choose an event from the list.']);
    expect(left('E1')).toBe(3);
    reset();
    expect(left('E1')).toBe(3);
    const t1 = send('E1', 'Dana Akhmetova', '2');
    expect([t1.code, t1.message, left('E1')]).toEqual([
      'CONFIRMED',
      'Confirmed: 2 seat(s) for Dana Akhmetova at Robotics Workshop. Seats left: 1.',
      1,
    ]);
  });
});

describe('output fields', () => {
  it('ok is true only for CONFIRMED and WAITLISTED', () => {
    expect(send('E2', 'Timur Bekov', '2').ok).toBe(true);
    expect(send('E2', 'Aliya Nurlan', '1')).toMatchObject({ ok: true, waitlistPosition: 1, seatsLeft: 0 });
    expect(send('E2', 'Marat Omarov', '1')).toMatchObject({ ok: false, waitlistPosition: null, seatsLeft: 0 });
  });

  it('seatsLeft is null for invalid input and unknown events', () => {
    expect(send('E1', 'A', '1').seatsLeft).toBeNull();
    expect(send('E1', 'Dana', '9').seatsLeft).toBeNull();
    expect(send('E9', 'Dana', '1').seatsLeft).toBeNull();
  });

  it('invalid name is reported before an unknown event (rule order)', () => {
    expect(send('E9', 'A', '1').code).toBe('INVALID_NAME');
    expect(send('E9', 'Dana', '0').code).toBe('INVALID_SEATS');
  });

  it('AC6: the same sequence after Reset gives the same answers', () => {
    const run = () => [
      send('E2', 'Timur Bekov', '2'),
      send('E2', 'Aliya Nurlan', '1'),
      send('E2', 'Marat Omarov', '1'),
      send('E1', 'Dana Akhmetova', '2'),
    ];
    const first = run();
    reset();
    expect(run()).toEqual(first);
  });
});

describe('messages', () => {
  it('has the unexpected-failure text from the contract', () => {
    expect(UNEXPECTED_ERROR_MESSAGE).toBe('Something went wrong. Your request was not saved.');
  });
  it('fills placeholders', () => {
    const d = { name: 'Dana', eventTitle: 'Photo Walk', seats: 1, seatsLeft: 0, waitlistPosition: 2 };
    expect(messageFor('EVENT_FULL', d)).toBe('Not enough seats for Photo Walk: 0 left and the waiting list is full.');
    expect(messageFor('WAITLISTED', d)).toBe('Waitlisted: Dana is number 2 on the waiting list for Photo Walk.');
  });
});
