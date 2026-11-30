import { describe, expect, it } from 'vitest';
import { cleanName, isValidName, nameKey, parseLinkEvent, parseSeats, validateRequest } from './validation';

describe('cleanName / nameKey', () => {
  it('trims and collapses repeated spaces', () => {
    expect(cleanName('  dana   AKHMETOVA ')).toBe('dana AKHMETOVA');
  });
  it('C1: turns every run of whitespace (tab, line break, no-break space) into one space', () => {
    expect(cleanName('Dana\tAkhmetova')).toBe('Dana Akhmetova');
    expect(cleanName('Dana\u00A0Akhmetova')).toBe('Dana Akhmetova');
    expect(cleanName('\n Dana \r\n\t\u00A0 Akhmetova\u00A0')).toBe('Dana Akhmetova');
  });
  it('C1: a name with a tab or a no-break space inside is valid after cleaning', () => {
    expect(validateRequest({ eventId: 'E1', name: 'Dana\tAkhmetova', seats: '1' })).toEqual({
      ok: true,
      request: { eventId: 'E1', name: 'Dana Akhmetova', seats: 1 },
    });
    expect(nameKey('DANA\u00A0akhmetova')).toBe(nameKey('Dana Akhmetova'));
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

describe('parseLinkEvent (contract C2, C5)', () => {
  const ids = ['E1', 'E2', 'E3', 'E4'];
  it('selects the default event when there is no parameter', () => {
    expect(parseLinkEvent('', ids, 'E1')).toEqual({ selectedId: 'E1', notFound: false });
    expect(parseLinkEvent('?event=', ids, 'E1')).toEqual({ selectedId: 'E1', notFound: false });
    expect(parseLinkEvent('?other=E2', ids, 'E1')).toEqual({ selectedId: 'E1', notFound: false });
  });
  it('preselects a known event', () => {
    expect(parseLinkEvent('?event=E2', ids, 'E1')).toEqual({ selectedId: 'E2', notFound: false });
  });
  it('selects nothing for an unknown ID and does not return the value', () => {
    expect(parseLinkEvent('?event=E9', ids, 'E1')).toEqual({ selectedId: null, notFound: true });
    const r = parseLinkEvent('?event=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E', ids, 'E1');
    expect(r).toEqual({ selectedId: null, notFound: true });
    expect(JSON.stringify(r)).not.toContain('img');
  });
});
