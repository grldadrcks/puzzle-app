import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const s = (name) => path.join(__dirname, name);

const b = await chromium.launch({ headless: true });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } });
const p = await ctx.newPage();

// ── HOME ─────────────────────────────────────────────────────────────────────
await p.goto('http://localhost:5173/');
await p.waitForTimeout(600);
await p.screenshot({ path: s('ss_01_home.png') });
console.log('HOME title:', await p.textContent('h1'));

// ── SLIDING TILES ────────────────────────────────────────────────────────────
await p.locator('button', { hasText: 'Sliding Tiles' }).click();
await p.waitForTimeout(500);
await p.screenshot({ path: s('ss_02_sliding.png') });

// Only click actual number tiles (text content is a number)
const allTileBtns = await p.locator('button').all();
let moved = 0;
for (const btn of allTileBtns) {
  const txt = (await btn.textContent()).trim();
  if (/^\d+$/.test(txt)) {
    const disabled = await btn.getAttribute('disabled');
    if (!disabled) { await btn.click(); await p.waitForTimeout(150); moved++; if (moved >= 6) break; }
  }
}
await p.waitForTimeout(300);
await p.screenshot({ path: s('ss_03_sliding_moves.png') });
console.log('SLIDING moved:', moved, 'tiles');
console.log('SLIDING moves label:', await p.locator('span', { hasText: 'Moves:' }).textContent().catch(() => '?'));
await p.locator('button', { hasText: '←' }).click();
await p.waitForTimeout(300);

// ── WORD PUZZLE ───────────────────────────────────────────────────────────────
await p.locator('button', { hasText: 'Word Puzzle' }).click();
await p.waitForTimeout(500);
await p.screenshot({ path: s('ss_04_word.png') });
console.log('WORD hint:', await p.locator('p.text-xl').textContent().catch(() => '?'));

// Only click single uppercase-letter tiles (not ← or Undo)
const wordBtns = await p.locator('button').all();
let tapped = 0;
for (const btn of wordBtns) {
  const txt = (await btn.textContent()).trim();
  const dis = await btn.getAttribute('disabled');
  if (/^[A-Z]$/.test(txt) && !dis) { await btn.click(); await p.waitForTimeout(150); tapped++; }
}
await p.waitForTimeout(400);
await p.screenshot({ path: s('ss_05_word_attempt.png') });
console.log('WORD tapped letters:', tapped);
console.log('WORD result btn:', await p.locator('button', { hasText: /Next Word|Try Another/ }).count() > 0 ? 'shown' : 'not shown');
await p.locator('button', { hasText: '←' }).click();
await p.waitForTimeout(300);

// ── LOGIC GRID ────────────────────────────────────────────────────────────────
await p.locator('button', { hasText: 'Logic Grid' }).click();
await p.waitForTimeout(500);
await p.screenshot({ path: s('ss_06_logic.png') });
console.log('LOGIC header:', await p.locator('span.font-bold').first().textContent());

// Click 5 grid cells (skip ← and New)
const gridBtns = await p.locator('button').all();
let cellsTapped = 0;
for (const btn of gridBtns) {
  const txt = (await btn.textContent()).trim();
  if (txt === '') { await btn.click(); await p.waitForTimeout(180); cellsTapped++; if (cellsTapped >= 5) break; }
}
await p.screenshot({ path: s('ss_07_logic_cells.png') });
console.log('LOGIC cells tapped:', cellsTapped);
await p.locator('button', { hasText: '←' }).click();
await p.waitForTimeout(300);

// ── BLOCK FIT ────────────────────────────────────────────────────────────────
await p.locator('button', { hasText: 'Block Fit' }).click();
await p.waitForTimeout(500);
await p.screenshot({ path: s('ss_08_spatial.png') });
console.log('SPATIAL header:', await p.locator('span.font-bold').first().textContent());

// Move left, rotate, soft drop a few, then hard drop — handle game-over modal
const left = p.locator('button', { hasText: '◀' });
const down = p.locator('button', { hasText: '▼' });
const rot  = p.locator('button', { hasText: '↺' });
const drop = p.locator('button', { hasText: 'Drop' });

await rot.click(); await p.waitForTimeout(150);
await left.click(); await p.waitForTimeout(150);
await left.click(); await p.waitForTimeout(150);
await down.click(); await p.waitForTimeout(150);
await down.click(); await p.waitForTimeout(150);
await drop.click(); await p.waitForTimeout(200);
await p.screenshot({ path: s('ss_09_spatial_piece1.png') });
console.log('SPATIAL score after 1 drop:', await p.locator('span', { hasText: 'Score:' }).textContent().catch(() => '?'));

// Drop 2 more pieces (move right each time)
for (let i = 0; i < 2; i++) {
  const gameOver = await p.locator('text=Game Over').isVisible().catch(() => false);
  if (gameOver) break;
  const right = p.locator('button', { hasText: '▶' });
  await right.click(); await p.waitForTimeout(150);
  await drop.click(); await p.waitForTimeout(300);
}
await p.screenshot({ path: s('ss_10_spatial_multi.png') });

// If game over modal appeared, click "Menu" not ←
const gameOverVisible = await p.locator('text=Game Over').isVisible().catch(() => false);
if (gameOverVisible) {
  console.log('SPATIAL game-over modal appeared correctly');
  await p.locator('button', { hasText: 'Menu' }).click();
} else {
  await p.locator('button', { hasText: '←' }).click();
}
await p.waitForTimeout(300);

// ── MATCH 3 ───────────────────────────────────────────────────────────────────
await p.locator('button', { hasText: 'Match 3' }).click();
await p.waitForTimeout(500);
await p.screenshot({ path: s('ss_11_match3.png') });
console.log('MATCH3 header:', await p.locator('span.font-bold').first().textContent());

// Tap pairs of adjacent gems (row 0 col 0, then col 1; row 1 col 0 then col 1, etc.)
// Find gem buttons by emoji content
const gemBtns = await p.locator('button').all();
const gems = [];
for (const btn of gemBtns) {
  const txt = (await btn.textContent()).trim();
  if (txt.length > 0 && /\p{Emoji}/u.test(txt)) gems.push(btn);
}
console.log('MATCH3 gem buttons:', gems.length);

// Swap several pairs
let swaps = 0;
for (let i = 0; i + 1 < gems.length && swaps < 8; i += 2) {
  await gems[i].click(); await p.waitForTimeout(150);
  await gems[i+1].click(); await p.waitForTimeout(500);
  swaps++;
}
await p.screenshot({ path: s('ss_12_match3_swaps.png') });
console.log('MATCH3 score after swaps:', await p.locator('span', { hasText: 'Score:' }).textContent().catch(() => '?'));

// ── BACK TO HOME ──────────────────────────────────────────────────────────────
await p.locator('button', { hasText: '←' }).click();
await p.waitForTimeout(400);
await p.screenshot({ path: s('ss_13_home_return.png') });
console.log('FINAL HOME:', await p.textContent('h1').catch(() => '?'));

await b.close();
console.log('\nALL DONE');
