import { test } from 'vitest';
import { writeFileSync } from 'node:fs';
const OUT: string[] = [];
import { initialState } from './registration';
import { submitRequest } from './seatRequest';
// @ts-ignore
import SeatRules from './SeatRules.mjs';

const long40 = 'A' + 'b'.repeat(39), long41 = 'A' + 'b'.repeat(40);
// sequences: each is a list of [eventId, name, seats] applied one after another on fresh state
const SEQS: [string, [string, string, string][]][] = [
  ['tab inside name', [['E1', 'Dana\tAkhmetova', '1']]],
  ['newline inside name', [['E1', 'Dana\nAkhmetova', '1']]],
  ['nbsp inside name', [['E1', 'Dana Akhmetova', '1']]],
  ['40 chars', [['E1', long40, '1']]],
  ['41 chars', [['E1', long41, '1']]],
  ['kazakh letters', [['E1', 'Әлібек Әнуарбек', '1']]],
  ["apostrophe", [['E1', "O'Neil", '1']]],
  ['curly apostrophe', [['E1', 'O’Neil', '1']]],
  ['trailing hyphen', [['E1', 'Al-', '1']]],
  ['digit in name', [['E1', 'Dana2', '1']]],
  ['decomposed accent', [['E1', 'Zoë K', '1']]],
  ['emoji', [['E1', 'Dana 😀', '1']]],
  ['seats padded', [['E1', 'Dana A', ' 2 ']]],
  ['seats 02', [['E1', 'Dana A', '02']]],
  ['seats fullwidth', [['E1', 'Dana A', '２']]],
  ['seats +1', [['E1', 'Dana A', '+1']]],
  ['seats 1e0', [['E1', 'Dana A', '1e0']]],
  ['dup of seed, other case', [['E1', 'aigerim  SADYKOVA', '1']]],
  ['dup turkish I', [['E1', 'İpek', '1'], ['E1', 'ipek', '1'], ['E1', 'i̇pek', '1']]],
  ['fill E1 then waitlist x3', [['E1', 'Aa Bb', '3'], ['E1', 'Cc Dd', '1'], ['E1', 'Ee Ff', '3'], ['E1', 'Gg Hh', '1'], ['E1', 'Cc Dd', '2']]],
  ['E4 full, no waitlist', [['E4', 'Dana A', '1']]],
  ['3 seats with 2 left', [['E1', 'Aa Bb', '1'], ['E1', 'Cc Dd', '3'], ['E1', 'Ee Ff', '2']]],
  ['event id lower case', [['e1', 'Dana A', '1']]],
  ['event id padded', [['E1 ', 'Dana A', '1']]],
  ['event id empty', [['', 'Dana A', '1']]],
  ['proto event id', [['__proto__', 'Dana A', '1'], ['constructor', 'Dana A', '1']]],
  ['invalid name beats unknown event', [['E9', 'A', '9']]],
  ['same name other event', [['E1', 'Dana A', '1'], ['E2', 'Dana A', '1']]],
];

test('differential probe: code-based vs low-code rule source', () => {
  let diffs = 0;
  for (const [label, steps] of SEQS) {
    let state = initialState();
    let lc: any[] = [...SeatRules.seed];
    for (const [eventId, name, seats] of steps) {
      const c = submitRequest(state, { eventId, name, seats }); state = c.state;
      const l = SeatRules.evaluate(eventId, name, seats, lc); if (l.added) lc = [...lc, l.added];
      const a = JSON.stringify(c.output), b = JSON.stringify(l.result);
      const same = a === b;
      if (!same) diffs++;
      OUT.push(`${same ? 'SAME' : 'DIFF'} | ${label} | ${JSON.stringify([eventId, name, seats])} | code: ${c.output.code}${same ? '' : ' :: ' + a + ' | lowcode: ' + b}`);
    }
  }
  OUT.push('differences: ' + diffs); writeFileSync('probe-out.txt', OUT.join('\n') + '\n');
});
