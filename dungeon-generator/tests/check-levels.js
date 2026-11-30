// Heights within a level: platforms, sunken floors, terraces, ledges, galleries, pits and chimneys.
// Checks that every gallery has a flight up to it, that no height edge crosses a doorway, a room number or a
// furnishing, that pits keep clear of doors, that symmetric maps get matching heights on both sides, and that
// every map renders with height labels on.
// Run: node dungeon-generator/tests/check-levels.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  const res = await p.evaluate(() => {
    const out = { maps: 0, features: {}, galleryNoFlight: 0, edgeOnDoor: 0, edgeOnLabel: 0, edgeOnFurniture: 0, pitNearDoor: 0, asymmetric: 0, renderErrors: 0, examples: [] };
    const note = (k, seed, at) => { out[k]++; if (out.examples.length < 8) out.examples.push(k + ' ' + seed + ' ' + JSON.stringify(at)); };
    for (let i = 0; i < 120; i++) {
      const o = layoutOpts();
      Object.assign(o, { seed: 'lv-' + i, elevation: i % 3 ? 'lots' : 'some', rooms: [10, 16, 22][i % 3], layout: ['mixed', 'shared', 'halls', 'scattered'][i % 4], shapes: ['some', 'many', 'rect', 'caves'][i % 4], symmetry: i % 4 === 0 ? 'full' : 'none', clusters: 0.6, river: 'none' });
      const m = generate(o); out.maps++;
      try { const st = lookOpts(); st.heights = true; renderMap(document.createElement('canvas'), m, st, 16); } catch (e) { note('renderErrors', o.seed, e.message); }
      const doors = m.doors.map(d => d.o === 'v' ? [d.x, d.y + 0.5] : [d.x + 0.5, d.y]);
      const pieces = m.features.filter(f => f.w !== undefined && f.type !== 'basin');
      for (const f of m.features) {
        const k = f.type === 'ledge' ? (f.sunk ? 'sunken' : f.terrace ? 'terrace' : 'ledge') : f.type === 'dais' ? (f.z ? 'platform' : 'dais') : f.type;
        if (!['sunken', 'terrace', 'ledge', 'platform', 'dais', 'gallery', 'flight', 'pit', 'chimney', 'ramp', 'steps'].includes(k)) continue;
        out.features[k] = (out.features[k] || 0) + 1;
        const r = m.rooms.find(q => q.id === f.room);
        if (k === 'gallery' && !m.features.some(q => q.type === 'flight' && q.room === f.room)) note('galleryNoFlight', o.seed, f.room);
        if (k === 'pit' && doors.some(([a, c]) => Math.hypot(a - f.x, c - f.y) < 1.5)) note('pitNearDoor', o.seed, [f.x, f.y]);
        if (f.pts && (k === 'sunken' || k === 'terrace' || k === 'platform')) {
          // edges (outside the flight cut) must miss doorways, the room number and furnishings
          const pts = f.gap ? f.pts.filter((q, j) => j < f.gap[0] || j > f.gap[1]) : f.pts;
          const inner = k === 'terrace' ? pts.slice(2, -2) : pts; // a terrace meets the walls at its ends
          if (inner.some(([x, y]) => doors.some(([a, c]) => Math.hypot(a - x, c - y) < 0.7))) note('edgeOnDoor', o.seed, [k, f.room]);
          if (r && pts.some(([x, y]) => Math.hypot(x - r.lx, y - r.ly) < 0.45)) note('edgeOnLabel', o.seed, [k, f.room]);
          if (pts.some(([x, y]) => pieces.some(q => Math.abs(x - q.x) < q.w / 2 && Math.abs(y - q.y) < q.h / 2))) note('edgeOnFurniture', o.seed, [k, f.room]);
        }
      }
      if (o.symmetry === 'full') { // heights come in mirrored pairs or sit on the axis
        const ax = m.rooms.find(r => r.axis); if (!ax) continue;
        const mid = ax.x + ax.w / 2;
        for (const t of ['dais', 'ledge', 'gallery', 'flight', 'pit', 'chimney']) {
          const L = m.features.filter(f => f.type === t && f.x < mid - 0.01).length, R = m.features.filter(f => f.type === t && f.x > mid + 0.01).length;
          if (L !== R) note('asymmetric', o.seed, [t, L, R]);
        }
      }
    }
    return out;
  });
  console.log(JSON.stringify(res));
  console.log(errs.slice(0, 3));
  await b.close();
})();
