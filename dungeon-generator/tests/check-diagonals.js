// Run: node dungeon-generator/tests/check-diagonals.js
// every non-curved room edge: axis-aligned, or 45 degrees with endpoints on whole grid points
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const bad = {}; let edges = 0;
    for (let i = 0; i < 60; i++) { const o = layoutOpts(); Object.assign(o, { seed: 'ang-' + i, shapes: 'many', rooms: 16, layout: ['mixed','shared','halls'][i % 3], symmetry: ['none','full'][i % 2] }); const m = generate(o);
      for (const r of m.rooms) { if (['circle','apse','capsule','roundrect','quatrefoil','keyhole','cave'].includes(r.shape.type)) continue;
        for (const poly of r.poly) for (let k = 0; k < poly.length; k++) { const [x0, y0] = poly[k], [x1, y1] = poly[(k + 1) % poly.length]; const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
          if (dx < 1e-6 || dy < 1e-6) continue; edges++;
          const ok = Math.abs(dx - dy) < 1e-6 && [x0, y0, x1, y1].every(v => Math.abs(v - Math.round(v)) < 1e-6);
          if (!ok) bad[r.shape.type] = (bad[r.shape.type] || 0) + 1; } } }
    return 'diagonal edges ' + edges + ', not 45 deg on whole squares: ' + JSON.stringify(bad);
  }));
  await b.close();
})();
