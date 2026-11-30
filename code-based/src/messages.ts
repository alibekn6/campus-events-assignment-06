/** User-facing texts for each result code, exactly as in docs/CONTRACT.md. */
import type { RuleCode } from './registration';
import type { ValidationErrorCode } from './validation';

export type ResultCode = ValidationErrorCode | RuleCode;

export interface MessageDetails {
  /** Cleaned name. */
  name: string;
  /** Event title (empty when the event is unknown or the input is invalid). */
  eventTitle: string;
  seats: number;
  seatsLeft: number | null;
  waitlistPosition: number | null;
}

/** Shown when the rule code fails unexpectedly; the data stays as it was. */
export const UNEXPECTED_ERROR_MESSAGE = 'Something went wrong. Your request was not saved.';

/** Code shown in the result box for an unexpected failure (not one of the eight contract codes). */
export const UNEXPECTED_ERROR_CODE = 'ERROR';

/**
 * Fixed hint under the event list when `?event=` names an event that is not in the list.
 * Contract v2, C5: the value from the link is never displayed, so this text does not contain it.
 */
export const LINK_NOT_FOUND_NOTE = 'The event in the link was not found. Choose an event from the list.';

export function messageFor(code: ResultCode, d: MessageDetails): string {
  switch (code) {
    case 'INVALID_NAME':
      return 'Enter your name: 2 to 40 letters, spaces, hyphens or apostrophes.';
    case 'INVALID_SEATS':
      return 'Seats must be a whole number from 1 to 3.';
    case 'UNKNOWN_EVENT':
      return 'Event not found. Choose an event from the list.';
    case 'EVENT_CLOSED':
      return `Registration for ${d.eventTitle} is closed.`;
    case 'DUPLICATE':
      return `${d.name} already has a request for ${d.eventTitle}.`;
    case 'CONFIRMED':
      return `Confirmed: ${d.seats} seat(s) for ${d.name} at ${d.eventTitle}. Seats left: ${d.seatsLeft}.`;
    case 'WAITLISTED':
      return `Waitlisted: ${d.name} is number ${d.waitlistPosition} on the waiting list for ${d.eventTitle}.`;
    case 'EVENT_FULL':
      return `Not enough seats for ${d.eventTitle}: ${d.seatsLeft} left and the waiting list is full.`;
  }
}
