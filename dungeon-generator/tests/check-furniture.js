// Furnished rooms: every ordinary room gets a purpose (storeroom, kitchen, guardroom, forge, ...) and furniture for it.
// In each furnished room, every doorway must still reach every other doorway with furniture that blocks movement
// counted as solid; no piece may stand on water or a void or outside its room; and every purpose should turn up.
// Run: node dungeon-generator/tests/check-furniture.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const out = { maps: 0, rooms: 0, purposes: {}, blockedLanes: 0, onWater: 0, outside: 0, examples: [] };
    const note = (k, s) => { out[k]++; if (out.examples.length < 6) out.examples.push(k + ' ' + s); };
    for (let i = 0; i < 90; i++) {
      const o = layoutOpts(); Object.assign(o, { seed: 'fu-' + i, theme: ['classic', 'tomb', 'dwarven'][Math.floor(i / 3) % 3], rooms: [10, 18, 26][i % 3], furnish: ['normal', 'full', 'sparse'][i % 3], layout: ['mixed', 'shared', 'halls'][i % 3], symmetry: ['none', 'partial', 'full'][i % 3], river: i % 4 === 0 ? 'always' : 'none', shapes: ['some', 'many', 'rect'][i % 3] });
      const m = generate(o); out.maps++;
      const W = m.W, at = (x, y) => m.cells[y * W + x];
      const solid = new Set();
      for (const f of m.features) if (f.block && f.block.move) {
        const hw = f.w !== undefined ? f.w / 2 : f.r, hh = f.h !== undefined ? f.h / 2 : f.r;
        for (let y = Math.floor(f.y - hh); y <= Math.floor(f.y + hh); y++) for (let x = Math.floor(f.x - hw); x <= Math.floor(f.x + hw); x++)
          if (Math.abs(x + 0.5 - f.x) < hw && Math.abs(y + 0.5 - f.y) < hh) solid.add(x + ',' + y);
        if (m.wetAt && m.wetAt(f.x, f.y)) note('onWater', o.seed + ' ' + f.type);
        const id = at(Math.floor(f.x), Math.floor(f.y)), r = m.rooms.find(q => q.id === id);
        if (!r || !inRoom(r, f.x, f.y)) note('outside', o.seed + ' ' + f.type);
      }
      for (const r of m.rooms) {
        if (!r.purpose) continue; out.purposes[r.purpose] = (out.purposes[r.purpose] || 0) + 1;
        if (r.purpose === 'empty') continue; out.rooms++;
        const ds = m.doors.map(d => { const [a, c] = d.o === 'v' ? [[d.x - 1, d.y], [d.x, d.y]] : [[d.x, d.y - 1], [d.x, d.y]]; return at(...a) === r.id ? a : at(...c) === r.id ? c : null; }).filter(Boolean);
        if (ds.length < 2) continue;
        const seen = new Set([ds[0].join(',')]), q = [ds[0]];
        while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (x + dx) + ',' + (y + dy);
          if (seen.has(k) || at(x + dx, y + dy) !== r.id || solid.has(k) || (m.wet && m.wet[(y + dy) * W + x + dx] === 1)) continue; seen.add(k); q.push([x + dx, y + dy]); } }
        if (!ds.every(c => seen.has(c.join(',')))) note('blockedLanes', o.seed + ' room ' + r.num + ' ' + r.purpose);
      }
    }
    return JSON.stringify(out);
  }));
  console.log(errs.slice(0, 3)); await b.close();
})();
