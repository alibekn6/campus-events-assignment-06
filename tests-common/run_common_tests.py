"""Runs the common test suite T1-T10 (docs/TEST-CASES.md) against a running implementation in a fresh,
private Chromium (no login, no saved state) and prints one JSON line per step.

usage: python3 run_common_tests.py <code|lowcode> <page url> <screenshot folder> [width]

A step passes only when the observed code, message and seats left equal the expected values.
"""
import json, os, re, sys
from playwright.sync_api import sync_playwright

impl, url, shots = sys.argv[1], sys.argv[2], sys.argv[3]
width = int(sys.argv[4]) if len(sys.argv) > 4 else 1280
os.makedirs(shots, exist_ok=True)

NAME_MSG = 'Enter your name: 2 to 40 letters, spaces, hyphens or apostrophes.'
SEATS_MSG = 'Seats must be a whole number from 1 to 3.'
T1 = ('E1', 'Dana Akhmetova', '2', 'CONFIRMED', 'Confirmed: 2 seat(s) for Dana Akhmetova at Robotics Workshop. Seats left: 1.', 1)
# (test id, start, [(event, name, seats, expected code, expected message, expected seats left of that event)])
CASES = [
    ('T1', 'reset', [T1]),
    ('T2', 'continue', [('E1', '  dana   AKHMETOVA ', '1', 'DUPLICATE', 'dana AKHMETOVA already has a request for Robotics Workshop.', 1)]),
    ('T3', 'reset', [('E2', 'Timur Bekov', '2', 'CONFIRMED', 'Confirmed: 2 seat(s) for Timur Bekov at Career Talk: First Internship. Seats left: 0.', 0)]),
    ('T4', 'continue', [('E2', 'Aliya Nurlan', '1', 'WAITLISTED', 'Waitlisted: Aliya Nurlan is number 1 on the waiting list for Career Talk: First Internship.', 0)]),
    ('T5', 'continue', [('E2', 'Marat Omarov', '1', 'EVENT_FULL', 'Not enough seats for Career Talk: First Internship: 0 left and the waiting list is full.', 0)]),
    ('T6', 'reset', [('E1', 'Dana Akhmetova', s, 'INVALID_SEATS', SEATS_MSG, 3) for s in ('0', '4', '2.5', '')]),
    ('T7', 'reset', [('E1', '<img src=x onerror=alert(1)>', '1', 'INVALID_NAME', NAME_MSG, 3)]),
    ('T8', 'reset', [('E1', 'A', '1', 'INVALID_NAME', NAME_MSG, 3), ('E1', '   ', '1', 'INVALID_NAME', NAME_MSG, 3),
                     ('E1', 'Al', '1', 'CONFIRMED', 'Confirmed: 1 seat(s) for Al at Robotics Workshop. Seats left: 2.', 2)]),
    ('T9', 'reset', [('E3', 'Dana Akhmetova', '1', 'EVENT_CLOSED', 'Registration for Board Games Night is closed.', 10)]),
    ('T10', 'link:E9', [(None, 'Dana Akhmetova', '1', 'UNKNOWN_EVENT', 'Event not found. Choose an event from the list.', 3),
                        ('RESET', '', '', '', '', 3), T1]),
]


class Code:
    ready = '#request'
    def select(self, page, event):
        page.select_option('#event', event)
    def fill(self, page, name, seats):
        page.fill('#name', name); page.fill('#seats', seats)
    def request(self, page):
        page.click('#request'); page.wait_for_timeout(150)
    def reset(self, page):
        page.click('#reset'); page.wait_for_timeout(150)
    def result(self, page):
        return page.inner_text('#result-code').strip(), page.inner_text('#result-message').strip()
    def seats_left(self, page):
        rows = page.locator('#events-table tbody tr')
        return {rows.nth(i).locator('td').nth(0).inner_text().strip(): int(rows.nth(i).locator('td').nth(3).inner_text())
                for i in range(rows.count())}
    def requests(self, page):
        return page.locator('#requests-table tbody tr').count()


class LowCode:
    ready = '.t--widget-btnrequest button'
    def select(self, page, event):
        page.locator('.t--widget-selevent .select-button, .t--widget-selevent button').first.click()
        page.wait_for_timeout(400)
        page.locator('.menu-item-text, .bp3-menu-item').filter(has_text=re.compile('^' + event + ' ')).first.click()
        page.wait_for_timeout(400)
    def fill(self, page, name, seats):
        page.locator('.t--widget-inname input').fill(name); page.locator('.t--widget-inseats input').fill(seats)
        page.wait_for_timeout(int(os.environ.get('TYPE_WAIT_MS', '600')))  # pause between typing and clicking (see lowcode/README.md)
    def request(self, page):
        page.locator('.t--widget-btnrequest button').click(force=True); page.wait_for_timeout(1200)
    def reset(self, page):
        page.locator('.t--widget-btnreset button').click(force=True); page.wait_for_timeout(1500)
    def result(self, page):
        lines = [l.strip() for l in page.locator('.t--widget-txtresult').inner_text().split('\n') if l.strip()]
        return (lines[0], ' '.join(lines[1:])) if len(lines) > 1 else ('', ' '.join(lines))
    def _rows(self, page, cls):
        return page.locator(f'.t--widget-{cls} .tbody .tr').evaluate_all(
            "rows => rows.map(r => [...r.querySelectorAll('.td')].map(c => c.innerText.trim())).filter(c => c.length && c[0])")
    def seats_left(self, page):
        head = page.locator('.t--widget-tblevents .thead .th, .t--widget-tblevents [role=columnheader]').all_inner_texts()
        head = [h.strip() for h in head if h.strip()]
        i = head.index('Left')
        return {r[0]: int(r[i]) for r in self._rows(page, 'tblevents')}
    def requests(self, page):
        return len(self._rows(page, 'tblrequests'))


ui = Code() if impl == 'code' else LowCode()
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={'width': width, 'height': 900})
    dialogs = []
    page.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
    def open_page(query=''):
        page.goto(url + query, wait_until='domcontentloaded', timeout=90000)
        page.locator(ui.ready).first.wait_for(timeout=90000)
        page.wait_for_timeout(1500)
    open_page()
    print(json.dumps({'implementation': impl, 'page': url, 'width': width, 'logged_in': False}))
    passed = 0
    for tid, start, steps in CASES:
        if start == 'reset': ui.reset(page)
        if start.startswith('link:'): open_page(('&' if '?' in url else '?') + 'event=' + start[5:])
        ok_all, obs = True, []
        for event, name, seats, code, message, left in steps:
            before = ui.requests(page)
            if event == 'RESET':
                ui.reset(page)
                o = {'step': 'Reset', 'seatsLeft_E1': ui.seats_left(page).get('E1')}
                ok = o['seatsLeft_E1'] == left
            else:
                if event: ui.select(page, event)
                ui.fill(page, name, seats)
                ui.request(page)
                got_code, got_message = ui.result(page)
                key = event or 'E1'
                got_left = ui.seats_left(page).get(key)
                added = ui.requests(page) - before
                o = {'input': [event or '(from link ?event=E9)', name, seats], 'code': got_code, 'message': got_message,
                     'seatsLeft_' + key: got_left, 'requests_added': added}
                ok = got_code == code and got_message == message and got_left == left and added == (1 if code in ('CONFIRMED', 'WAITLISTED') else 0)
            o['pass'] = ok; obs.append(o); ok_all = ok_all and ok
        if tid == 'T7':
            extra = {'dialogs_opened': len(dialogs), 'img_src_x_elements': page.locator('img[src="x"]').count()}
            ok_all = ok_all and extra['dialogs_opened'] == 0 and extra['img_src_x_elements'] == 0
            obs.append(extra)
        page.screenshot(path=os.path.join(shots, f'{impl}-{width}-{tid}.png'), full_page=True)
        passed += ok_all
        print(json.dumps({'test': tid, 'result': 'PASS' if ok_all else 'FAIL', 'observed': obs}, ensure_ascii=False))
    print(json.dumps({'summary': f'{passed}/{len(CASES)} passed', 'implementation': impl, 'width': width}))
    browser.close()
