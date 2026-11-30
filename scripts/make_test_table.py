"""Builds the common test table (Markdown) from two saved runs of repo/tests-common/run_common_tests.py.
usage: python3 make_test_table.py <code run .txt> <lowcode run .txt> > evidence/test-table.md
Every cell in the "observed" columns is copied from the run files; nothing is typed by hand."""
import json, sys

EXPECTED = {
    'T1': ('normal', 'Reset; E1, Dana Akhmetova, 2', 'CONFIRMED; E1 seats left 1'),
    'T2': ('repeated operation', 'after T1; E1, "  dana   AKHMETOVA ", 1', 'DUPLICATE; E1 seats left 1'),
    'T3': ('boundary: exact fill', 'Reset; E2, Timur Bekov, 2', 'CONFIRMED; E2 seats left 0'),
    'T4': ('boundary: one over', 'after T3; E2, Aliya Nurlan, 1', 'WAITLISTED (number 1); E2 seats left 0'),
    'T5': ('boundary: waiting list full', 'after T4; E2, Marat Omarov, 1', 'EVENT_FULL; E2 seats left 0'),
    'T6': ('invalid input: seats', 'Reset; E1, Dana Akhmetova, seats 0 / 4 / 2.5 / empty', '4 × INVALID_SEATS; E1 seats left 3'),
    'T7': ('invalid input: markup in name', 'Reset; E1, `<img src=x onerror=alert(1)>`, 1', 'INVALID_NAME; no dialog, no image element; E1 seats left 3'),
    'T8': ('invalid input: name boundary', 'Reset; E1, names A / spaces only / Al, seats 1', 'INVALID_NAME, INVALID_NAME, CONFIRMED; E1 seats left 2'),
    'T9': ('error feedback: closed event', 'Reset; E3, Dana Akhmetova, 1', 'EVENT_CLOSED; E3 seats left 10'),
    'T10': ('failure handling + repeat', 'link `?event=E9`; Dana Akhmetova, 1; then Reset; then T1', 'UNKNOWN_EVENT; after Reset E1 = 3; CONFIRMED, E1 seats left 1'),
}


def load(path):
    out, summary = {}, ''
    for line in open(path, encoding='utf-8'):
        line = line.strip()
        if not line.startswith('{'): continue
        d = json.loads(line)
        if 'test' in d: out[d['test']] = d
        if 'summary' in d: summary = d['summary']
    return out, summary


def observed(d):
    parts, left = [], ''
    for o in d['observed']:
        if 'code' in o:
            parts.append(o['code'])
            left = next(f"{k.split('_')[1]} seats left {v}" for k, v in o.items() if k.startswith('seatsLeft_'))
        elif 'step' in o:
            parts.append(f"after Reset E1 = {o['seatsLeft_E1']}")
        elif 'dialogs_opened' in o:
            parts.append(f"dialogs {o['dialogs_opened']}, image elements {o['img_src_x_elements']}")
    codes = ', '.join(parts)
    return f'{codes}; {left}'


code, code_sum = load(sys.argv[1]); low, low_sum = load(sys.argv[2])
print('| ID | Type | Input | Expected | Code-based observed | Low-code observed | Code / Low-code |')
print('|---|---|---|---|---|---|---|')
for tid, (kind, inp, exp) in EXPECTED.items():
    print(f"| {tid} | {kind} | {inp} | {exp} | {observed(code[tid])} | {observed(low[tid])} | {code[tid]['result']} / {low[tid]['result']} |")
print(f'\nTotals: code-based **{code_sum}**, low-code **{low_sum}**.')
