"""Drags one handle of a selected Appsmith widget.
usage: as_handle.py <widgetClass> <left|right|top|bottom|tag> <dx> <dy>"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ['PATH'] = '/opt/homebrew/bin:' + os.environ['PATH']
cls, handle, dx, dy = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
grab = {'left': 'b.x + 1, b.y + b.height / 2', 'right': 'b.x + b.width - 1, b.y + b.height / 2',
        'top': 'b.x + b.width / 2, b.y + 1', 'bottom': 'b.x + b.width / 2, b.y + b.height - 1',
        'tag': 'b.x + b.width - 25, b.y - 9'}[handle]
js = os.path.join(ROOT, '.playwright-cli', 'handle-now.js')
open(js, 'w').write(f"""async page => {{
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  const w = page.locator('.t--widget-' + {json.dumps(cls)}).first(); const b = await w.boundingBox();
  await page.mouse.click(b.x + Math.min(8, b.width / 4), b.y + Math.min(8, b.height / 4)); await page.waitForTimeout(900);
  const [sx, sy] = [{grab}];
  await page.mouse.move(sx, sy); await page.waitForTimeout(200); await page.mouse.down();
  for (let i = 1; i <= 20; i++) {{ await page.mouse.move(sx + {dx} * i / 20, sy + {dy} * i / 20); await page.waitForTimeout(30); }}
  await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(1200);
  const a = await page.locator('.t--widget-' + {json.dumps(cls)}).first().boundingBox();
  const r = o => [o.x, o.y, o.width, o.height].map(Math.round).join(',');
  return r(b) + ' -> ' + r(a);
}}
""")
out = subprocess.run(['playwright-cli', '-s=bolt', 'run-code', f'--filename={js}'], capture_output=True, text=True, cwd=ROOT).stdout
print(out[out.find('### Result') + 11:].split('\n')[0] if '### Result' in out else out[:400])
