"""Safe runtime checks (DAST) of my own public low-code app: one browser, a few page loads, no scanning tools.
usage: python3 dast_lowcode.py <public app url> <screenshot folder>"""
import json, os, sys
from urllib.parse import quote
from playwright.sync_api import sync_playwright
url, shots = sys.argv[1], sys.argv[2]
os.makedirs(shots, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(viewport={'width': 1280, 'height': 900})
    dialogs = []; page.on('dialog', lambda d: (dialogs.append(d.message), d.dismiss()))
    hosts = set(); page.on('request', lambda r: hosts.add(r.url.split('/')[2]) if r.url.startswith('http') else None)
    def ready():
        page.locator('.t--widget-btnrequest button').wait_for(timeout=90000); page.wait_for_timeout(2000)
    # 1. markup and spoofing text in ?event=
    for label, value in (('markup', '<img src=x onerror=alert(1)>'), ('text', 'E9 pay 5000 KZT at evil.example')):
        page.goto(url + '?event=' + quote(value), wait_until='domcontentloaded', timeout=90000); ready()
        body = page.inner_text('body')
        print(json.dumps({'check': f'?event= with {label}', 'dialogs_opened': len(dialogs), 'img_src_x': page.locator('img[src="x"]').count(),
                          'value_shown_on_page': ('evil.example' in body) or ('onerror' in body),
                          'select_shows': page.locator('.t--widget-selevent').inner_text().replace('\n', ' / ')}))
    page.screenshot(path=os.path.join(shots, 'lowcode-dast-link.png'))
    # 2. markup typed into both inputs, including a value that passes no validation
    page.goto(url, wait_until='domcontentloaded', timeout=90000); ready()
    page.locator('.t--widget-inname input').fill('<b onmouseover=alert(2)>Dana</b>'); page.locator('.t--widget-inseats input').fill('<script>alert(3)</script>')
    page.wait_for_timeout(600); page.locator('.t--widget-btnrequest button').click(force=True); page.wait_for_timeout(1500)
    print(json.dumps({'check': 'markup in name and seats', 'dialogs_opened': len(dialogs), 'result': page.locator('.t--widget-txtresult').inner_text().replace('\n', ' / '),
                      'b_elements_with_handler': page.locator('b[onmouseover]').count()}))
    # 3. what an anonymous visitor gets
    print(json.dumps({'check': 'anonymous visitor', 'edit_link_or_editor_visible': page.locator('text=Edit app').count() > 0,
                      'sign_in_button': page.locator('text=Sign in').count() > 0,
                      'table_download_button': page.locator('text=Download').count() > 0, 'table_search_box': page.locator('.t--widget-tblevents input').count() > 0}))
    edit = b.new_page(); edit.goto(url + '/edit', wait_until='domcontentloaded', timeout=90000); edit.wait_for_timeout(5000)
    print(json.dumps({'check': 'open the editor URL without login', 'landed_on': edit.url.split('?')[0]}))
    print(json.dumps({'check': 'hosts contacted by the published page', 'hosts': sorted(hosts)}))
    # 4. state is per browser session: a second private browser sees the sample data
    page.locator('.t--widget-inname input').fill('Dana Akhmetova'); page.locator('.t--widget-inseats input').fill('2')
    page.wait_for_timeout(600); page.locator('.t--widget-btnrequest button').click(force=True); page.wait_for_timeout(1500)
    b2 = p.chromium.launch(); other = b2.new_page(); other.goto(url, wait_until='domcontentloaded', timeout=90000)
    other.locator('.t--widget-btnrequest button').wait_for(timeout=90000); other.wait_for_timeout(2000)
    rows = lambda pg: len(pg.locator('.t--widget-tblrequests .tbody .tr').evaluate_all("rows => rows.map(r => [...r.querySelectorAll('.td')].map(c => c.innerText.trim())).filter(c => c.length && c[0])"))
    print(json.dumps({'check': 'requests are not shared between visitors', 'rows_visitor_1': rows(page), 'rows_visitor_2': rows(other)}))
    b2.close(); b.close()
