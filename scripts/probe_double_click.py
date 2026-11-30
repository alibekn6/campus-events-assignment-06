"""Repeated operation probe: the same valid request sent twice as fast as possible (two clicks in a row).
Expected by the contract: one CONFIRMED, then DUPLICATE, so exactly one request is added.
usage: python3 probe_double_click.py <code|lowcode> <url>"""
import json, sys
from playwright.sync_api import sync_playwright
impl, url = sys.argv[1], sys.argv[2]
with sync_playwright() as p:
    b = p.chromium.launch(); page = b.new_page(viewport={'width': 1280, 'height': 900})
    page.goto(url, wait_until='domcontentloaded', timeout=90000)
    if impl == 'code':
        page.wait_for_selector('#request'); page.select_option('#event', 'E1')
        page.fill('#name', 'Dana Akhmetova'); page.fill('#seats', '1')
        rows = lambda: page.locator('#requests-table tbody tr').count()
        before = rows()
        page.evaluate("() => { const b = document.querySelector('#request'); b.click(); b.click(); }")
        page.wait_for_timeout(500)
        result = page.inner_text('#result-code')
        left = page.locator('#events-table tbody tr').nth(0).locator('td').nth(3).inner_text()
    else:
        page.locator('.t--widget-btnrequest button').wait_for(timeout=90000); page.wait_for_timeout(1500)
        page.locator('.t--widget-inname input').fill('Dana Akhmetova'); page.locator('.t--widget-inseats input').fill('1')
        page.wait_for_timeout(800)
        rows = lambda: len(page.locator('.t--widget-tblrequests .tbody .tr').evaluate_all(
            "rows => rows.map(r => [...r.querySelectorAll('.td')].map(c => c.innerText.trim())).filter(c => c.length && c[0])"))
        before = rows()
        page.evaluate("() => { const b = document.querySelector('.t--widget-btnrequest button'); b.click(); b.click(); }")
        page.wait_for_timeout(3000)
        result = page.locator('.t--widget-txtresult').inner_text().split('\n')[0]
        cells = page.locator('.t--widget-tblevents .tbody .tr').first.locator('.td').all_inner_texts()
        left = cells[4]
    after = rows()
    print(json.dumps({'implementation': impl, 'requests_before': before, 'requests_after': after, 'added': after - before,
                      'last_result_code': result, 'E1_seats_left': left, 'expected_added': 1,
                      'result': 'PASS' if after - before == 1 else 'FAIL'}))
    b.close()
