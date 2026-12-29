// Figures: statues, gargoyles, suits of armour and busts on plinths.
//  - none faces a wall within its own square's reach, whether rock or the thin wall of the next room;
//  - one turned to the diagonal (f.turn) stands in a corner with its back to both walls;
//  - door guardians face each other across the doorway (one left alone is reported, and faces into the room);
//  - a room's plinths are all round or all square.
// Run: node dungeon-generator/tests/check-figures.js [page.html]   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(process.argv[2] || __dirname + '/../index.html')); await p.waitForTimeout(500);
  console.log(JSON.stringify(await p.evaluate(() => {
    const res = { maps: 0, figures: 0, facingWall: 0, diagonal: 0, diagonalBad: 0, guardians: 0, alone: 0, plinths: 0, round: 0, mixedRooms: 0, examples: [] };
    const themes = [...$('theme').options].map(q => q.value), ex = t => { if (res.examples.length < 8) res.examples.push(t); };
    for (let i = 0; i < 110; i++) { const o = layoutOpts(); Object.assign(o, { seed: 'fg-' + i, theme: themes[i % themes.length], rooms: 18, furnish: i % 2 ? 'full' : 'normal' });
      const m = generate(o), at = (x, y) => m.cells[Math.floor(y) * m.W + Math.floor(x)], kinds = new Map(); res.maps++;
      for (const f of m.features) {
        const id = f.x === undefined ? 0 : at(f.x, f.y), where = o.seed + ' ' + o.theme + ' ' + f.type + ' ' + f.x + ',' + f.y;
        if (['statue', 'plinth'].includes(f.type) || (f.type === 'gargoyle' && f.plinth)) { res.plinths++; if (f.round) res.round++; if (id > 0) { if (!kinds.has(id)) kinds.set(id, new Set()); kinds.get(id).add(!!f.round); } }
        if (!['statue', 'gargoyle', 'armour'].includes(f.type) && !(f.type === 'plinth' && f.holds === 'bust')) continue;
        res.figures++; const [dx, dy] = f.turn || DIRS[f.d === undefined ? 1 : f.d];
        if (at(f.x + dx * 0.8, f.y + dy * 0.8) !== id) { res.facingWall++; ex(where + ' faces a wall'); }
        if (f.turn) { res.diagonal++; if (at(f.x - dx * 0.8, f.y) === id || at(f.x, f.y - dy * 0.8) === id || at(f.x + dx * 0.8, f.y) !== id || at(f.x, f.y + dy * 0.8) !== id) { res.diagonalBad++; ex(where + ' diagonal, not in a corner'); } }
        if (f.guardian) { res.guardians++; if (!m.features.some(q => q.guardian && Math.abs(q.x - f.x - dx * 2) < 0.01 && Math.abs(q.y - f.y - dy * 2) < 0.01)) res.alone++; } }
      for (const k of kinds.values()) if (k.size > 1) res.mixedRooms++; }
    return res; })), errs);
  await b.close();
})();
