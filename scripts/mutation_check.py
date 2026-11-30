"""Mutation check of the unit tests: applies one deliberate bug at a time to a scratch copy of src/main.ts,
runs the whole test suite and reports whether any test notices. The repository itself is not touched.
usage: python3 mutation_check.py <scratch copy of code-based>"""
import os, re, subprocess, sys
root = sys.argv[1]; path = os.path.join(root, 'src/main.ts'); original = open(path).read()
MUTATIONS = [
    ('M2 link note written with innerHTML (finding R1)', r'linkNoteEl\.textContent = ', 'linkNoteEl.innerHTML = '),
    ('M1 result message written with innerHTML (finding R4)', r'resultMessage\.textContent = message;', 'resultMessage.innerHTML = message;'),
    ('M3 table cells written with innerHTML (finding R4)', r'td\.textContent = String\(cell\);', 'td.innerHTML = String(cell);'),
    ('M4 state saved, then a failure before the result is shown (findings R5, R6)', r'state = next;\n|renderTables\(next\);\n', "state = next;\n      if (output.code === 'WAITLISTED') throw new Error('injected');\n      renderTables(state);\n"),
    ('M6 wrong "Seats left" shown for E3 only (finding R3)', r'seatsLeft\(e, requests\),\n', "(e.id === 'E3' ? 99 : seatsLeft(e, requests)),\n"),
]
for label, pattern, replacement in MUTATIONS:
    mutated, n = re.subn(pattern, replacement, original, count=1)
    if n != 1:
        print(f'{label}: NOT APPLICABLE (the line no longer exists in this version)'); continue
    open(path, 'w').write(mutated)
    out = subprocess.run(['npx', 'vitest', 'run'], cwd=root, capture_output=True, text=True, env={**os.environ, 'NO_COLOR': '1'}).stdout
    tests = re.search(r'Tests\s+(.*)', out)
    summary = tests.group(1).strip() if tests else 'no summary'
    print(f"{label}: {summary} -> {'CAUGHT by the tests' if 'failed' in summary else 'NOT caught'}")
open(path, 'w').write(original)
