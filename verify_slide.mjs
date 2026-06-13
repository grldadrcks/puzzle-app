import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const s = (n) => path.join(__dirname, n);

const b = await chromium.launch({ headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
const p = await ctx.newPage();

await p.goto('http://localhost:5173/');
await p.locator('button', { hasText: 'Sliding Tiles' }).click();
await p.waitForTimeout(600);
await p.screenshot({ path: s('slide_00_initial.png') });

// Find a numbered tile adjacent to the blank and click it
// Try clicking tiles and see which ones actually register as valid moves
const tileBtns = await p.locator('button').all();
let movesMade = 0;
for (const btn of tileBtns) {
  const txt = (await btn.textContent()).trim();
  if (!/^\d+$/.test(txt)) continue;
  const movesText = await p.locator('span', { hasText: 'Moves:' }).textContent();
  const before = parseInt(movesText.replace('Moves: ', ''));
  await btn.click();
  await p.waitForTimeout(50); // let state update
  const afterText = await p.locator('span', { hasText: 'Moves:' }).textContent();
  const after = parseInt(afterText.replace('Moves: ', ''));
  if (after > before) {
    movesMade++;
    console.log(`Move ${movesMade}: tile "${txt}" registered`);
    // Screenshot mid-animation (right after click, before transition completes)
    await p.screenshot({ path: s(`slide_${String(movesMade).padStart(2,'0')}_mid.png`) });
    await p.waitForTimeout(150); // wait for transition
    await p.screenshot({ path: s(`slide_${String(movesMade).padStart(2,'0')}_settled.png`) });
    if (movesMade >= 4) break;
  }
}
console.log('Total moves registered:', movesMade);

await b.close();
