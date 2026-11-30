// Stone walls: no bare (black) patches along the walls. Renders maps with stone walls and samples the middle of the
// wall band every eighth of a square along every outline; a sample is bare when it and its neighbours are all dark
// (the ink under-layer showing where no stone was laid, as at corners before stones were laid per straight stretch).
// Run: node dungeon-generator/tests/check-stone-walls.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => { const S = 60; let total = 0, bare = 0; const ex = [];
    for (let i = 0; i < 16; i++) { const o = layoutOpts(); Object.assign(o, { seed: 'sw-' + i, shapes: ['some', 'many', 'rect', 'caves'][i % 4], theme: ['classic', 'tomb', 'dwarven'][i % 3] });
      const m = generate(o); const st = lookOpts(); st.title = false; st.walls = ['stonelight', 'stone', 'stonedark'][i % 3]; st.weight = [100, 140, 70][i % 3]; const c = document.createElement('canvas'); renderMap(c, m, st, S); const g = c.getContext('2d');
      const dark = st.walls === 'stonedark' ? 30 : 70;
      for (const poly of m.outline) for (const ring of poly) for (let k = 0; k < ring.length - 1; k++) { const [ax, ay] = ring[k], [bx, by] = ring[k + 1], L = Math.hypot(bx - ax, by - ay);
        for (let t = 0; t <= L; t += 0.125) { const x = ax + (bx - ax) * t / Math.max(L, 1e-9), y = ay + (by - ay) * t / Math.max(L, 1e-9); if (x < 0.5 || y < 0.5 || x > m.W - 0.5 || y > m.H - 0.5) continue; total++;
          let n = 0; for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const d = g.getImageData(Math.round(x * S) + dx, Math.round(y * S) + dy, 1, 1).data; if (d[0] < dark) n++; }
          if (n >= 9) { bare++; if (ex.length < 5) ex.push(o.seed + ' ' + x.toFixed(2) + ',' + y.toFixed(2)); } } } }
    return JSON.stringify({ samples: total, bare, examples: ex }); }));
  console.log(errs.slice(0, 3)); await b.close();
})();
