// Heights within a level: platforms, chasms, flooded halls, sunken floors, terraces, ledges, galleries, pits and chimneys.
// Checks that every gallery has a flight (or a ladder) up to it, that no height edge crosses a doorway, a room number or a
// furnishing, that pits keep clear of doors, that symmetric maps get matching heights on both sides, and that
// every map renders with height labels on. Chasms and flooded halls: each room's dry floor (with its spans) stays
// in one piece (a chasm left as an open gap must leave every dry square reachable another way, and walking round
// must take 10 squares or more, so jumping it is a real shortcut), every doorway
// opens onto dry floor, nothing stands in a void, and
// symmetric maps keep their voids on the axis. Routes at gallery height: an upper chamber has exactly one door,
// marked as at gallery height, in a wall its gallery runs along (and that gallery has a flight up); a catwalk joins
// two facing galleries of its room.
// Run: node dungeon-generator/tests/check-levels.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  const res = await p.evaluate(() => {
    const out = { maps: 0, features: {}, galleryNoFlight: 0, edgeOnDoor: 0, edgeOnLabel: 0, edgeOnFurniture: 0, pitNearDoor: 0, asymmetric: 0, renderErrors: 0, voids: {}, voidSplit: 0, voidDoor: 0, unreachedDry: 0, inVoid: 0, voidAsym: 0, gapShortWayRound: 0, gapNoWidth: 0, upperBad: 0, catwalkBad: 0, examples: [] };
    const note = (k, seed, at) => { out[k]++; if (out.examples.length < 8) out.examples.push(k + ' ' + seed + ' ' + JSON.stringify(at)); };
    for (let i = 0; i < 120; i++) {
      const o = layoutOpts();
      Object.assign(o, { seed: 'lv-' + i, elevation: i % 3 ? 'lots' : 'some', chasms: i % 2 ? 'always' : 'some', water: 0.5, clusters: 0.8, rooms: [10, 16, 22][i % 3], layout: ['mixed', 'shared', 'halls', 'scattered'][i % 4], shapes: ['some', 'many', 'rect', 'caves'][i % 4], symmetry: i % 4 === 0 ? 'full' : 'none', river: 'none' });
      const m = generate(o); out.maps++;
      try { const st = lookOpts(); st.heights = true; renderMap(document.createElement('canvas'), m, st, 16); } catch (e) { note('renderErrors', o.seed, e.message); }
      const doors = m.doors.map(d => d.o === 'v' ? [d.x, d.y + 0.5] : [d.x + 0.5, d.y]);
      const pieces = m.features.filter(f => f.w !== undefined && f.type !== 'basin');
      for (const f of m.features) {
        const k = f.type === 'ledge' ? (f.sunk ? 'sunken' : f.terrace ? 'terrace' : 'ledge') : f.type === 'dais' ? (f.z ? 'platform' : 'dais') : f.type;
        if (!['sunken', 'terrace', 'ledge', 'platform', 'dais', 'gallery', 'flight', 'pit', 'chimney', 'ramp', 'steps'].includes(k)) continue;
        out.features[k] = (out.features[k] || 0) + 1;
        const r = m.rooms.find(q => q.id === f.room);
        if (k === 'gallery' && !m.features.some(q => (q.type === 'flight' || (q.type === 'ladder' && q.gallery)) && q.room === f.room)) note('galleryNoFlight', o.seed, f.room);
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
      const dRooms = d => d.o === 'v' ? [m.cells[d.y * m.W + d.x - 1], m.cells[d.y * m.W + d.x]] : [m.cells[(d.y - 1) * m.W + d.x], m.cells[d.y * m.W + d.x]];
      for (const u of m.features.filter(f => f.type === 'upper')) {
        out.features.upper = (out.features.upper || 0) + 1;
        const ds = m.doors.filter(d => dRooms(d).includes(u.room));
        const G = ds.length === 1 && ds[0].upper ? m.rooms.find(r => r.id === dRooms(ds[0]).find(id => id !== u.room)) : null;
        const g = G && m.features.find(f => f.type === 'gallery' && f.room === G.id);
        const d = ds[0], onBand = g && g.bands.some(([x, y, w, h]) => d.o === 'v' ? (d.x === x || d.x === x + w) && d.y >= y && d.y < y + h : (d.y === y || d.y === y + h) && d.x >= x && d.x < x + w);
        if (!onBand || !m.features.some(f => (f.type === 'flight' || (f.type === 'ladder' && f.gallery)) && f.room === G.id)) note('upperBad', o.seed, u.room);
      }
      for (const c of m.features.filter(f => f.type === 'catwalk')) {
        out.features.catwalk = (out.features.catwalk || 0) + 1;
        const g = m.features.find(f => f.type === 'gallery' && f.room === c.room);
        const ends = c.edges.flatMap(([x0, y0, x1, y1]) => [[x0, y0], [x1, y1]]);
        const onEdge = ([x, y]) => g && g.edges.some(([a0, b0, a1, b1]) => Math.abs((a1 - a0) * (y - b0) - (b1 - b0) * (x - a0)) < 1e-6 && x >= Math.min(a0, a1) - 1e-6 && x <= Math.max(a0, a1) + 1e-6 && y >= Math.min(b0, b1) - 1e-6 && y <= Math.max(b0, b1) + 1e-6);
        if (!ends.every(onEdge)) note('catwalkBad', o.seed, c.room);
        const [bx, by, bw, bh] = c.bands[0]; if (m.features.some(f => f.room === c.room && (f.type === 'flight' || (f.type === 'ladder' && f.gallery)) && (q => q && q[0] < bx + bw && q[2] > bx && q[1] < by + bh && q[3] > by)(footBox(f)))) note('catwalkBad', o.seed, c.room); // nor over the way up
      }
      // every dry square reachable from the entrance, walking through doorways, caves and spans
      const W0 = m.W, H0 = m.H, caves = new Set(m.rooms.filter(r => r.shape.type === 'cave').map(r => r.id)), dset = new Set(m.doors.map(d => d.o + d.x + ',' + d.y));
      const walkable = j => m.cells[j] !== 0 && m.cells[j] !== -2 && !(m.wet && m.wet[j] === 1) && !(m.void && m.void[j] === 1);
      const seenAll = new Uint8Array(W0 * H0); { const r1 = m.rooms.find(r => r.num === 1); let s = -1; for (let j = 0; j < m.cells.length && s < 0; j++) if (m.cells[j] === r1.id && walkable(j)) s = j;
        const q = [s]; seenAll[s] = 1;
        while (q.length) { const j = q.pop(), x = j % W0, y = (j - x) / W0;
          for (const [dx, dy, k, h, ex, ey] of [[1, 0, j + 1, 0, x + 1, y], [-1, 0, j - 1, 0, x, y], [0, 1, j + W0, 1, x, y + 1], [0, -1, j - W0, 1, x, y]]) {
            const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W0 || ny >= H0 || seenAll[k] || !walkable(k)) continue;
            const a = m.cells[j], c = m.cells[k];
            const ok = a === c || (caves.has(a) && caves.has(c)) || (a === -1 && caves.has(c) && m.tunnels[j]) || (c === -1 && caves.has(a) && m.tunnels[k]) || dset.has((h ? 'h' : 'v') + ex + ',' + ey);
            if (ok) { seenAll[k] = 1; q.push(k); } } } }
      for (const v of m.voids || []) {
        out.voids[v.kind] = (out.voids[v.kind] || 0) + 1;
        if (v.kind === 'chasm') for (const s of v.spans.length ? v.spans : [{ kind: v.rift ? 'rift' : 'open gap' }]) out.voids['chasm ' + s.kind] = (out.voids['chasm ' + s.kind] || 0) + 1;
        { const r0 = m.rooms.find(r => r.id === v.room); for (let y = r0.y - 1; y <= r0.y + r0.h; y++) for (let x = r0.x - 1; x <= r0.x + r0.w; x++) { const j = y * m.W + x; if (m.cells[j] === r0.id && walkable(j) && !seenAll[j]) { note('unreachedDry', o.seed, v.room); y = 1e9; break; } } }
        const r = m.rooms.find(q => q.id === v.room), W = m.W, dry = [];
        for (let y = r.y - 1; y <= r.y + r.h; y++) for (let x = r.x - 1; x <= r.x + r.w; x++) { const j = y * W + x; if (m.cells[j] === r.id && m.void[j] !== 1) dry.push(j); }
        const seen = new Set([dry[0]]), q = [dry[0]];
        while (q.length) { const j = q.pop(), x = j % W, y = (j - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (y + dy) * W + x + dx; if (!seen.has(k) && m.cells[k] === r.id && m.void[k] !== 1) { seen.add(k); q.push(k); } } }
        if ((v.spans.length || v.rift) && seen.size !== dry.length) note('voidSplit', o.seed, v.room); // bridged voids and rifts keep the room in one piece
        if (v.kind === 'chasm' && !v.spans.length && !v.rift) { // an open gap: how far round is it?
          if (!v.gap || !v.gap.ft) note('gapNoWidth', o.seed, v.room);
          const partA = [...seen], dist = new Int32Array(W0 * H0).fill(-1), q2 = []; for (const j of partA) { dist[j] = 0; q2.push(j); }
          for (let qi = 0; qi < q2.length; qi++) { const j = q2[qi], x = j % W0, y = (j - x) / W0;
            for (const [dx, dy, k, h, ex, ey] of [[1, 0, j + 1, 0, x + 1, y], [-1, 0, j - 1, 0, x, y], [0, 1, j + W0, 1, x, y + 1], [0, -1, j - W0, 1, x, y]]) {
              const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W0 || ny >= H0 || dist[k] >= 0 || !walkable(k)) continue;
              const a = m.cells[j], c = m.cells[k];
              if (a === c || (caves.has(a) && caves.has(c)) || (a === -1 && caves.has(c) && m.tunnels[j]) || (c === -1 && caves.has(a) && m.tunnels[k]) || dset.has((h ? 'h' : 'v') + ex + ',' + ey)) { dist[k] = dist[j] + 1; q2.push(k); } } }
          const other = dry.filter(j => !seen.has(j)), round = Math.min(...other.map(j => dist[j] >= 0 ? dist[j] : Infinity));
          out.gapsRound = (out.gapsRound || []).concat([round]);
          if (!other.length || round < 10) note('gapShortWayRound', o.seed, [v.room, round]);
        }
        for (const d of m.doors) { const [a, c] = d.o === 'v' ? [d.y * W + d.x - 1, d.y * W + d.x] : [(d.y - 1) * W + d.x, d.y * W + d.x]; if ([a, c].some(j => m.cells[j] === r.id && m.void[j] === 1)) note('voidDoor', o.seed, v.room); }
        for (const f of m.features) if (f.type !== 'stairs' && m.voidAt && m.voidAt(f.x, f.y) && m.cells[Math.floor(f.y) * W + Math.floor(f.x)] === r.id) note('inVoid', o.seed, [f.type, v.room]);
        if (o.symmetry === 'full' && !r.axis) note('voidAsym', o.seed, v.room);
      }
      if (o.symmetry === 'full') { // heights come in mirrored pairs or sit on the axis
        const ax = m.rooms.find(r => r.axis); if (!ax) continue;
        const mid = ax.x + ax.w / 2;
        for (const t of ['dais', 'ledge', 'gallery', 'flight', 'pit', 'chimney', 'catwalk', 'upper']) {
          const mine = f => f.type === t && !f.up && !f.entrance; // ways in (a stair passage's steps, a shaft from above) are one-offs, like the entrance stair
          const L = m.features.filter(f => mine(f) && f.x < mid - 0.01).length, R = m.features.filter(f => mine(f) && f.x > mid + 0.01).length;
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
