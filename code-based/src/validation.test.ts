import { describe, expect, it } from 'vitest';
import { cleanName, isValidName, nameKey, parseLinkEvent, parseSeats, validateRequest } from './validation';

describe('cleanName / nameKey', () => {
  it('trims and collapses repeated spaces', () => {
    expect(cleanName('  dana   AKHMETOVA ')).toBe('dana AKHMETOVA');
  });
  it('nameKey ignores case and extra spaces', () => {
    expect(nameKey('  dana   AKHMETOVA ')).toBe(nameKey('Dana Akhmetova'));
  });
});

describe('isValidName (rule 1)', () => {
  it.each(['Al', 'Dana Akhmetova', "O'Brien", 'Anna-Maria', 'Әлібек Сәрсенов', 'A'.repeat(40)])('accepts %j', (n) => {
    expect(isValidName(n)).toBe(true);
  });
  it.each([
    ['empty', ''],
    ['one character', 'A'],
    ['41 characters', 'A'.repeat(41)],
    ['starts with a hyphen', '-Dana'],
    ['starts with a space', ' Dana'],
    ['digit', 'Dana2'],
    ['markup', '<img src=x onerror=alert(1)>'],
    ['dot', 'Dana A.'],
  ])('rejects %s', (_label, n) => {
    expect(isValidName(n)).toBe(false);
  });
});

describe('parseSeats (rule 2)', () => {
  it.each([
    ['1', 1],
    ['2', 2],
    [' 3 ', 3],
  ])('accepts %j', (raw, n) => {
    expect(parseSeats(raw)).toBe(n);
  });
  it.each(['0', '4', '2.5', '', '   ', '01', '1e0', '+1', 'two', '１', '12'])('rejects %j', (raw) => {
    expect(parseSeats(raw)).toBeNull();
  });
});

describe('validateRequest', () => {
  it('returns a typed valid request with the cleaned name', () => {
    expect(validateRequest({ eventId: 'E1', name: '  Dana   Akhmetova ', seats: ' 2 ' })).toEqual({
      ok: true,
      request: { eventId: 'E1', name: 'Dana Akhmetova', seats: 2 },
    });
  });
  it('checks the name before the seats', () => {
    expect(validateRequest({ eventId: 'E1', name: 'A', seats: '9' })).toMatchObject({ ok: false, code: 'INVALID_NAME' });
  });
  it('reports invalid seats when the name is valid', () => {
    expect(validateRequest({ eventId: 'E1', name: 'Dana', seats: '9' })).toMatchObject({ ok: false, code: 'INVALID_SEATS' });
  });
  it('does not check the event ID (that is rule 3, after validation)', () => {
    expect(validateRequest({ eventId: 'E9', name: 'Dana', seats: '1' }).ok).toBe(true);
  });
});

describe('parseLinkEvent', () => {
  const ids = ['E1', 'E2', 'E3', 'E4'];
  it('preselects a known event', () => {
    expect(parseLinkEvent('?event=E2', ids)).toEqual({ selectedId: 'E2', linkId: null });
  });
  it('keeps an unknown ID for the request and selects nothing', () => {
    expect(parseLinkEvent('?event=E9', ids)).toEqual({ selectedId: null, linkId: 'E9' });
  });
  it('ignores a missing or empty parameter', () => {
    expect(parseLinkEvent('', ids)).toEqual({ selectedId: null, linkId: null });
    expect(parseLinkEvent('?event=', ids)).toEqual({ selectedId: null, linkId: null });
  });
});
