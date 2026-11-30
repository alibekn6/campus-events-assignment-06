/**
 * Core rules only (contract rules 3 to 8). Pure functions: (state, valid request) -> (new state, result).
 * No DOM and no user-facing text. A rejected request returns the same state object unchanged.
 */
import { EVENTS, INITIAL_REQUESTS, seatsLeft, waitlistCount, type CampusEvent, type SeatRequest } from './data';
import { nameKey, type SeatCount, type ValidRequest } from './validation';

export interface RegistrationState {
  readonly events: readonly CampusEvent[];
  readonly requests: readonly SeatRequest[];
}

export type RuleCode = 'UNKNOWN_EVENT' | 'EVENT_CLOSED' | 'DUPLICATE' | 'CONFIRMED' | 'WAITLISTED' | 'EVENT_FULL';

export interface RegistrationResult {
  code: RuleCode;
  /** The event the request was for; null for UNKNOWN_EVENT. */
  event: CampusEvent | null;
  name: string;
  seats: SeatCount;
  /** Seats left for the event after the request; null for UNKNOWN_EVENT. */
  seatsLeft: number | null;
  /** Position on the waiting list; only for WAITLISTED. */
  waitlistPosition: number | null;
}

export interface RegistrationOutcome {
  state: RegistrationState;
  result: RegistrationResult;
}

/** The sample data (fresh copies), used when the page opens and on Reset. */
export function initialState(): RegistrationState {
  return {
    events: EVENTS.map((e) => ({ ...e })),
    requests: INITIAL_REQUESTS.map((r) => ({ ...r })),
  };
}

export function findEvent(state: RegistrationState, eventId: string): CampusEvent | undefined {
  return state.events.find((e) => e.id === eventId);
}

/** True when the same name (ignoring case and extra spaces) already has a request for the event. */
export function hasRequest(state: RegistrationState, event: CampusEvent, name: string): boolean {
  const key = nameKey(name);
  return state.requests.some((r) => r.eventId === event.id && nameKey(r.name) === key);
}

/** Applies rules 3 to 8 in order; the first match wins. */
export function register(state: RegistrationState, request: ValidRequest): RegistrationOutcome {
  const { name, seats } = request;
  const base = { name, seats, waitlistPosition: null };

  // Rule 3: unknown event.
  const event = findEvent(state, request.eventId);
  if (!event) return { state, result: { ...base, code: 'UNKNOWN_EVENT', event: null, seatsLeft: null } };

  const left = seatsLeft(event, state.requests);
  const reject = (code: RuleCode): RegistrationOutcome => ({
    state,
    result: { ...base, code, event, seatsLeft: left },
  });

  // Rule 4: registration closed.
  if (!event.registrationOpen) return reject('EVENT_CLOSED');

  // Rule 5: duplicate (confirmed or waitlisted request with the same name for this event).
  if (hasRequest(state, event, name)) return reject('DUPLICATE');

  // Rule 6: enough seats (never confirmed in part).
  if (seats <= left) {
    const added: SeatRequest = { eventId: event.id, name, seats, status: 'CONFIRMED' };
    return {
      state: { ...state, requests: [...state.requests, added] },
      result: { ...base, code: 'CONFIRMED', event, seatsLeft: left - seats },
    };
  }

  // Rule 7: room on the waiting list. Waitlisted requests take no seats.
  const waiting = waitlistCount(event, state.requests);
  if (waiting < event.waitlistLimit) {
    const added: SeatRequest = { eventId: event.id, name, seats, status: 'WAITLISTED' };
    return {
      state: { ...state, requests: [...state.requests, added] },
      result: { ...base, code: 'WAITLISTED', event, seatsLeft: left, waitlistPosition: waiting + 1 },
    };
  }

  // Rule 8: otherwise.
  return reject('EVENT_FULL');
}
