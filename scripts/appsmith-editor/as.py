"""Small driver for the Appsmith editor in the attached Chrome (playwright-cli session 'bolt').
usage:
  as.py prop <widgetClass> <label> <value>      set a property (CodeMirror field) of a widget, e.g. text1 Text "Hello"
  as.py rename <widgetClass> <NewName>          rename a widget in the property pane
  as.py resize <widgetClass> <dx> <dy>          drag the right (dx) / bottom (dy) handle
  as.py move <widgetClass> <dx> <dy>            drag the widget by its name tag
  as.py boxes                                   print widget boxes
  as.py shot <file>                             screenshot
"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JS = os.path.join(ROOT, '.playwright-cli', 'as-now.js')
os.environ['PATH'] = '/opt/homebrew/bin:' + os.environ['PATH']

def run(body):
    open(JS, 'w').write('async page => {\n' + body + '\n}\n')
    out = subprocess.run(['playwright-cli', '-s=bolt', 'run-code', f'--filename={JS}'], capture_output=True, text=True, cwd=ROOT).stdout
    if '### Error' in out: print(out[out.find('### Error'):][:600]); sys.exit(1)
    i = out.find('### Result')
    print(out[i + 11:].split('\n')[0] if i >= 0 else 'ok')

SELECT = """
  const sel = async (cls) => { await page.keyboard.press('Escape'); await page.waitForTimeout(200);
    const w = page.locator('.t--widget-' + cls).first(); const b = await w.boundingBox();
    await page.mouse.click(b.x + Math.min(8, b.width / 4), b.y + Math.min(8, b.height / 4)); await page.waitForTimeout(900); return b; };
"""
cmd, args = sys.argv[1], sys.argv[2:]
if cmd == 'prop':
    cls, label, value = args[:3]
    nth = int(args[3]) if len(args) > 3 else 0
    run(SELECT + f"""
  await sel({json.dumps(cls)});
  const w = page.locator('.t--property-control-wrapper').filter({{ has: page.locator('.t--property-control-label', {{ hasText: new RegExp('^\\s*' + {json.dumps(label)} + '\\s*$') }}) }}).nth({nth});
  await w.scrollIntoViewIfNeeded();
  if (await w.locator('.CodeMirror').count() === 0) {{
    const js = w.locator('.t--js-toggle, [data-testid="t--js-toggle"]').first();
    if (await js.count()) {{ await js.click(); await page.waitForTimeout(600); }}
  }}
  if (await w.locator('.CodeMirror').count()) {{
    const r = await w.locator('.CodeMirror').first().evaluate((el, value) => {{
      const cm = el.CodeMirror; cm.focus();
      cm.replaceRange(value, {{line: 0, ch: 0}}, {{line: cm.lastLine(), ch: cm.getLine(cm.lastLine()).length}}, 'paste');
      return cm.getValue().slice(0, 80);
    }}, {json.dumps(value)});
    await page.waitForTimeout(1200);
    return {json.dumps(label)} + ' [cm] = ' + r;
  }}
  const inp = w.locator('input, textarea').first();
  await inp.fill({json.dumps(value)}); await inp.press('Enter'); await page.waitForTimeout(1000);
  return {json.dumps(label)} + ' [input] = ' + await inp.inputValue();""")
elif cmd == 'rename':
    cls, name = args
    run(SELECT + f"""
  await sel({json.dumps(cls)});
  const title = page.locator('.t--property-pane-title, [data-testid="t--property-pane-title"]').first();
  await title.dblclick(); await page.waitForTimeout(500);
  await page.keyboard.press('Meta+A'); await page.keyboard.insertText({json.dumps(name)}); await page.keyboard.press('Enter');
  await page.waitForTimeout(1500);
  return 'renamed to ' + {json.dumps(name)};""")
elif cmd in ('resize', 'move'):
    cls, dx, dy = args[0], int(args[1]), int(args[2])
    grab = ("b.x + b.width - 1, b.y + b.height / 2" if dx else "b.x + b.width / 2, b.y + b.height - 1") if cmd == 'resize' else "b.x + b.width - 25, b.y - 9"
    run(SELECT + f"""
  const b = await sel({json.dumps(cls)});
  const [sx, sy] = [{grab}];
  await page.mouse.move(sx, sy); await page.mouse.down();
  for (let i = 1; i <= 15; i++) {{ await page.mouse.move(sx + {dx} * i / 15, sy + {dy} * i / 15); await page.waitForTimeout(30); }}
  await page.mouse.up(); await page.waitForTimeout(1200);
  const a = await page.locator('.t--widget-' + {json.dumps(cls)}).first().boundingBox();
  return JSON.stringify({{before: b, after: a}});""")
elif cmd == 'boxes':
    run("""return await page.evaluate(() => JSON.stringify([...document.querySelectorAll('[class*=t--widget-]')].filter(e => /t--widget-[a-z]+widget/.test(e.className)).map(e => { const r = e.getBoundingClientRect(); return (e.className.match(/t--widget-[a-z0-9]+/g)||[]).join(' ') + ' @' + [r.x, r.y, r.width, r.height].map(Math.round).join(','); })));""")
elif cmd == 'shot':
    run(f"await page.keyboard.press('Escape'); await page.waitForTimeout(300); await page.screenshot({{ path: {json.dumps(os.path.abspath(args[0]))} }}); return 'saved';")
