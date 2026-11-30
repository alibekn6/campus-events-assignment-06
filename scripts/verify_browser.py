"""Reproduces review findings R1, R2, R10 and R14 in a real browser against a running copy of the page.
usage: python3 verify_v1_browser.py <url> <screenshot folder> <label>"""
import json, os, sys
from urllib.parse import quote
from playwright.sync_api import sync_playwright
url, shots, label = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(shots, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch()
    # R2: the script is blocked (as if it failed to load); the user fills the form and clicks the button
    page = b.new_page(viewport={'width': 1000, 'height': 700})
    page.route('**/*.js', lambda r: r.abort())
    page.goto(url); page.wait_for_timeout(500)
    disabled = page.locator('#request').is_disabled()
    page.fill('#name', 'Dana Akhmetova'); page.fill('#seats', '2')
    if not disabled: page.click('#request')
    page.wait_for_timeout(700)
    print(json.dumps({'check': 'R2 script blocked, form filled, button clicked', 'button_disabled': disabled,
                      'url_after_click': page.url, 'name_in_url': 'Dana' in page.url}))
    page.screenshot(path=os.path.join(shots, f'{label}-R2.png'))
    page.close()
    # R10 / R1: text and markup placed in ?event=
    page = b.new_page(viewport={'width': 1000, 'height': 700})
    dialogs = []; page.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
    spoof = 'E9 (not in the list). Registration moved: pay 5000 KZT at evil.example to keep your seat. Ignore this:'
    page.goto(url + '?event=' + quote(spoof)); page.wait_for_timeout(500)
    note = page.locator('#link-note').inner_text() if page.locator('#link-note').count() else ''
    print(json.dumps({'check': 'R10 text from the link shown on the page', 'note': note, 'link_text_shown': 'evil.example' in page.inner_text('body')}))
    page.screenshot(path=os.path.join(shots, f'{label}-R10.png'))
    page.goto(url + '?event=' + quote('<img src=x onerror=alert(1)>')); page.wait_for_timeout(500)
    print(json.dumps({'check': 'R1 markup in ?event=', 'dialogs_opened': len(dialogs), 'img_elements': page.locator('img').count(),
                      'markup_text_shown': '<img' in page.inner_text('body')}))
    # CSP of the served page
    errors = []; page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.goto(url); page.wait_for_timeout(300)
    page.fill('#name', 'Dana Akhmetova'); page.fill('#seats', '2'); page.click('#request'); page.wait_for_timeout(200)
    print(json.dumps({'check': 'page works under its own policy', 'result_code': page.inner_text('#result-code'), 'console_errors': errors}))
    print(json.dumps({'check': 'R14 CSP meta tag in the served page', 'csp': page.evaluate("document.querySelector('meta[http-equiv=Content-Security-Policy]')?.content ?? null")}))
    b.close()
