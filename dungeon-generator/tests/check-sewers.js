// Sewer channels: the water is one consistent network. Every channel direction a square has is matched by its neighbour;
// it never runs over a bridge, stairs or anything that blocks the way, nor through a door (only open archways and
// gratings) or a secret door; every square of it knows which way the water runs (flow counts down to an outfall or a
// drain, and each square but an outfall or drain has a neighbour one lower); a plain room it runs through is a junction, and
// the rooms it doesn't reach are dry side rooms with purposes of their own (the room the way in leads to may be a dry junction, its drain a grate). Reports how many networks are in one piece,
// the share of rooms that are dry, how many end at a pipe or drain, and how many leave the map at an outfall.
// Run: node dungeon-generator/tests/check-sewers.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => { const DI = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const res = { maps: 0, mismatched: 0, pieces: {}, onWet: 0, onStairs: 0, blocked: 0, throughDoor: 0, noFlow: 0, uphill: 0, junctionDry: 0, wetNotJunction: 0, rooms: 0, dryRooms: 0, ends: 0, outfalls: 0, bridges: 0, sidePurposes: {}, examples: [] };
    const ex = s => { if (res.examples.length < 8) res.examples.push(s); };
    for (let i = 0; i < 50; i++) { const o = layoutOpts(); Object.assign(o, { seed: 'sw-' + i, theme: 'sewer', rooms: [10, 14, 20, 28][i % 4], entrances: 1 + (i % 3), loops: [0, 0.25, 0.6][i % 3] });
      const m = generate(o); renderMap(document.createElement('canvas'), m, lookOpts(), 8); res.maps++;
      const { W, H } = m, R = m.rails, D = R.dirs, F = R.flow, sinks = new Set(R.sinks);
      const doorAt = new Map(m.doors.map(d => [d.o + d.x + ',' + d.y, d]));
      for (let c = 0; c < W * H; c++) { const bts = D[c]; if (!bts) continue; const x = c % W, y = (c - x) / W;
        for (let d = 0; d < 4; d++) if (bts & (1 << d)) { const [dx, dy] = DI[d], k = (y + dy) * W + x + dx; if (!(D[k] & (1 << ((d + 2) % 4)))) { res.mismatched++; ex(o.seed + ' mismatch ' + x + ',' + y); }
          if (d < 2) { const dr = doorAt.get(d === 0 ? 'v' + (x + 1) + ',' + y : 'h' + x + ',' + (y + 1)); if (dr && !['arch', 'bars', 'open', 'breach'].includes(dr.type)) { res.throughDoor++; ex(o.seed + ' channel through ' + dr.type + ' ' + x + ',' + y); } } }
        if (m.wetNear(x + 0.5, y + 0.5, 0.3)) { res.onWet++; ex(o.seed + ' wet ' + x + ',' + y); }
        if (m.features.some(f => f.type === 'stairs' && f.x === x && f.y === y)) { res.onStairs++; ex(o.seed + ' stairs ' + x + ',' + y); }
        if (m.features.some(f => f.block && f.block.move && f.x !== undefined && Math.floor(f.x) === x && Math.floor(f.y) === y)) { res.blocked++; ex(o.seed + ' blocked ' + x + ',' + y); }
        if (F[c] < 0) { res.noFlow++; ex(o.seed + ' no flow ' + x + ',' + y); continue; }
        if (F[c] > 0 && ![0, 1, 2, 3].some(d => (bts & (1 << d)) && F[(y + DI[d][1]) * W + x + DI[d][0]] === F[c] - 1)) { res.uphill++; ex(o.seed + ' no way down ' + x + ',' + y); }
        if (F[c] === 0 && !(bts & 16) && !sinks.has(c)) { res.uphill++; ex(o.seed + ' stray low point ' + x + ',' + y); }
        let n = 0; for (let d = 0; d < 4; d++) if (bts & (1 << d)) n++; if (n === 1 && !(bts & 16)) res.ends++; if (bts & 16) res.outfalls++; }
      const seen = new Uint8Array(W * H); let pieces = 0;
      for (let c = 0; c < W * H; c++) { if (!D[c] || seen[c]) continue; pieces++; const q = [c]; seen[c] = 1;
        while (q.length) { const j = q.pop(), x = j % W, y = (j - x) / W; for (let d = 0; d < 4; d++) if (D[j] & (1 << d)) { const k = (y + DI[d][1]) * W + x + DI[d][0]; if (!seen[k]) { seen[k] = 1; q.push(k); } } } }
      res.pieces[pieces] = (res.pieces[pieces] || 0) + 1; if (pieces > 1) ex(o.seed + ' ' + pieces + ' pieces');
      for (const r of m.rooms) { res.rooms++; const wet = R.rooms.has(r.id), plain = !r.role && !r.shape.pool && !r.shape.hole && !(m.voids || []).some(v => v.room === r.id); // rooms with a pool, a hole or a chasm keep their own dressing
        if (wet && plain && r.purpose !== 'junction') { res.wetNotJunction++; ex(o.seed + ' wet room ' + r.num + ' is ' + r.purpose); }
        if (!wet) { res.dryRooms++; if (r.purpose === 'junction' && r.id !== m.entryRoom) { res.junctionDry++; ex(o.seed + ' dry junction ' + r.num); } res.sidePurposes[r.purpose || r.role] = (res.sidePurposes[r.purpose || r.role] || 0) + 1; } }
      res.bridges += R.bridges.length; }
    res.dryShare = +(res.dryRooms / res.rooms).toFixed(2);
    return JSON.stringify(res); }));
  console.log(errs.slice(0, 3)); await b.close();
})();
