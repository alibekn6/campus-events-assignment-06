/**
 * Input validation only (contract rules 1 and 2). Raw strings in, a typed valid request or a
 * validation error out. No DOM, no user-facing text.
 */

export type SeatCount = 1 | 2 | 3;

/** A request whose name and seats are valid. The event ID is checked later by the core rules (rule 3). */
export interface ValidRequest {
  eventId: string;
  /** Cleaned name: trimmed, every run of whitespace collapsed into one space. */
  name: string;
  seats: SeatCount;
}

export interface RawRequest {
  eventId: string;
  name: string;
  seats: string;
}

export type ValidationErrorCode = 'INVALID_NAME' | 'INVALID_SEATS';

export type ValidationResult =
  | { ok: true; request: ValidRequest }
  | { ok: false; code: ValidationErrorCode; name: string };

/**
 * Contract v2, C1: every run of whitespace (spaces, tabs, line breaks, no-break spaces and the other
 * Unicode space characters matched by `\s`) becomes one space; then the result is trimmed.
 */
export function cleanName(raw: string): string {
  return raw.replace(/\s+/gu, ' ').trim();
}

/** Key used to compare names: cleaned and lower-cased (ignores case and extra spaces). */
export function nameKey(raw: string): string {
  return cleanName(raw).toLowerCase();
}

// First character a letter, then letters, spaces, hyphens or apostrophes; 2 to 40 characters in total.
const NAME_PATTERN = /^\p{L}[\p{L} '-]{1,39}$/u;

export function isValidName(cleaned: string): boolean {
  return NAME_PATTERN.test(cleaned);
}

/** Returns the seat count when the trimmed text is exactly one digit 1, 2 or 3; otherwise null. */
export function parseSeats(raw: string): SeatCount | null {
  const trimmed = raw.trim();
  if (trimmed === '1' || trimmed === '2' || trimmed === '3') return Number(trimmed) as SeatCount;
  return null;
}

/** Checks rule 1 (name) and then rule 2 (seats), in that order. */
export function validateRequest(raw: RawRequest): ValidationResult {
  const name = cleanName(raw.name);
  if (!isValidName(name)) return { ok: false, code: 'INVALID_NAME', name };
  const seats = parseSeats(raw.seats);
  if (seats === null) return { ok: false, code: 'INVALID_SEATS', name };
  return { ok: true, request: { eventId: raw.eventId, name, seats } };
}

/**
 * Reads the `event` parameter of the page link (for example `?event=E2`). Contract v2, C2 and C5.
 * - No parameter (or an empty one): `defaultId` is selected (E1 on the page).
 * - A known ID: that ID is selected.
 * - Any other value: nothing is selected and `notFound` is true. The value itself is not returned,
 *   so it can never be kept or displayed.
 */
export function parseLinkEvent(
  search: string,
  knownIds: readonly string[],
  defaultId: string,
): { selectedId: string | null; notFound: boolean } {
  const value = new URLSearchParams(search).get('event');
  if (value === null || value === '') return { selectedId: defaultId, notFound: false };
  if (knownIds.includes(value)) return { selectedId: value, notFound: false };
  return { selectedId: null, notFound: true };
}
