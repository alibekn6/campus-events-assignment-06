"""Drags a widget card from the Appsmith explorer onto the canvas.
usage: as_drag.py <search text> <type e.g. buttonwidget> <x> <y>   (x, y = drop point; top-left lands at about x - width + 14, y - 15)"""
import json, os, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.environ['PATH'] = '/opt/homebrew/bin:' + os.environ['PATH']
name, typ, x, y = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
js = os.path.join(ROOT, '.playwright-cli', 'drag-now.js')
open(js, 'w').write(f"""async page => {{
  await page.keyboard.press('Escape');
  const search = page.getByPlaceholder('Search UI elements');
  if (!(await search.isVisible())) {{ await page.getByText('UI', {{ exact: true }}).first().click(); await page.waitForTimeout(500); }}
  if (!(await search.isVisible())) {{ await page.getByText('New UI element').click(); await page.waitForTimeout(800); }}
  await search.fill({json.dumps(name)}); await page.waitForTimeout(800);
  const box = await page.locator('.t--widget-card-draggable-{typ}').first().boundingBox();
  const sx = box.x + box.width / 2, sy = box.y + box.height / 3;
  await page.mouse.move(sx, sy); await page.mouse.down();
  for (let i = 1; i <= 20; i++) {{ await page.mouse.move(sx + ({x} - sx) * i / 20, sy + ({y} - sy) * i / 20); await page.waitForTimeout(30); }}
  await page.mouse.move({x} + 2, {y} + 2); await page.waitForTimeout(500); await page.mouse.move({x}, {y}); await page.waitForTimeout(300); await page.mouse.up(); await page.waitForTimeout(2000);
  return 'dragged {typ} to {x},{y}';
}}
""")
out = subprocess.run(['playwright-cli', '-s=bolt', 'run-code', f'--filename={js}'], capture_output=True, text=True, cwd=ROOT).stdout
print(out[out.find('### Result') + 11:].split('\n')[0] if '### Result' in out else out[:500])
