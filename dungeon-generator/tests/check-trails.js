// Trails across the floor. In a monster lair a worn trail runs from the main way in to the den (ending at the nest when
// there is one), and drag marks from the den to the larder or midden; in a temple a processional way runs from the main
// gate to the high altar (or up the nave) without crossing furniture. No trail point lies in rock, water, a chasm or a
// lake, and a trail only crosses between rooms at a doorway or an open cave mouth. Dung lies beside a lair's trail, never
// on it or on furniture. Other themes have no trails. Reports how many maps have each kind.
// Run: node dungeon-generator/tests/check-trails.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const res = { maps: 0, onBadGround: 0, notToDen: 0, notFromWayIn: 0, procOverFurniture: 0, dungBad: 0, strayTrails: 0, kinds: {}, lairs: 0, temples: 0, examples: [] };
    const ex = s => { if (res.examples.length < 8) res.examples.push(s); };
    const themes = ['lair', 'temple', 'classic', 'cavern'];
    for (let i = 0; i < 64; i++) { const th = themes[i % 4];
      const o = layoutOpts(); Object.assign(o, { seed: 'trl-' + i, theme: th, rooms: [10, 16, 24][i % 3], furnish: ['normal', 'full'][i % 2] });
      const m = generate(o); renderMap(document.createElement('canvas'), m, lookOpts(), 8); res.maps++;
      const { W, H } = m, at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : m.cells[Math.floor(y) * W + Math.floor(x)];
      const lakeAt = (x, y) => (m.lakes || []).some(l => l.blobs.some(bb => inPoly(bb, x, y)));
      const T = m.trails || [];
      if (th !== 'lair' && th !== 'temple') { if (T.length || m.features.some(f => f.type === 'dung')) { res.strayTrails++; ex(o.seed + ' trail in ' + th); } continue; }
      th === 'lair' ? res.lairs++ : res.temples++;
      for (const t of T) { res.kinds[t.kind] = (res.kinds[t.kind] || 0) + 1;
        for (const [x, y] of t.pts) { const v = at(x, y), j = Math.floor(y) * W + Math.floor(x);
          if (v === 0 || v === -2 || (m.wet && m.wet[j]) || (m.void && m.void[j] === 1) || lakeAt(x, y)) { res.onBadGround++; ex(o.seed + ' ' + t.kind + ' over bad ground at ' + x.toFixed(1) + ',' + y.toFixed(1)); break; } }
        if (t.kind === 'procession') { const segs = t.pts.slice(1).map((q, k) => [t.pts[k], q]);
          const hit = m.features.find(f => f.block && f.block.move && f.x !== undefined && !f.pts && f.type !== 'stairs' && segs.some(([a, c]) => { const n = Math.max(2, Math.ceil(Math.hypot(c[0] - a[0], c[1] - a[1]) * 4)); for (let k = 0; k <= n; k++) { const x = a[0] + (c[0] - a[0]) * k / n, y = a[1] + (c[1] - a[1]) * k / n; if (Math.abs(f.x - x) < (f.w || 2 * (f.r || 0.3)) / 2 - 0.05 && Math.abs(f.y - y) < (f.h || 2 * (f.r || 0.3)) / 2 - 0.05) return true; } return false; }));
          if (hit) { res.procOverFurniture++; ex(o.seed + ' processional way over a ' + hit.type); } }
        if (t.kind === 'worn') { const den = m.rooms.find(r => r.purpose === 'den') || m.rooms.find(r => r.purpose === 'nests'), z = t.pts[t.pts.length - 1];
          if (!den || at(...z) !== den.id) { res.notToDen++; ex(o.seed + ' worn trail does not end in the den'); }
          const main = m.exits.find(e => e.main) || m.exits[0], a = t.pts[0], i0 = Math.floor(a[1]) * W + Math.floor(a[0]);
          if (!main || !((main.cells || []).includes(i0) || (main.mouth && main.mouth[0] === Math.floor(a[0]) && main.mouth[1] === Math.floor(a[1])))) { res.notFromWayIn++; ex(o.seed + ' worn trail not from the way in'); } } }
      const worn = T.find(t => t.kind === 'worn');
      for (const d of m.features.filter(f => f.type === 'dung')) {
        const onT = worn && worn.pts.some(([x, y]) => Math.hypot(x - d.x, y - d.y) < 0.3), onF = m.features.some(f => f !== d && f.block && f.block.move && f.x !== undefined && Math.abs(f.x - d.x) < 0.45 && Math.abs(f.y - d.y) < 0.45);
        if (onT || onF || at(d.x, d.y) === 0) { res.dungBad++; ex(o.seed + ' dung ' + (onT ? 'on the trail' : onF ? 'on furniture' : 'in rock')); } }
    }
    return JSON.stringify(res);
  }));
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  await b.close();
})();
