// Sewer channels: the water is one consistent network. Every channel direction a square has is matched by its neighbour;
// it never runs over a bridge, stairs or anything that blocks the way, nor through a door (only open archways and
// gratings) or a secret door; every square of it knows which way the water runs (flow counts down to an outfall or a
// drain, and each square but an outfall or drain has a neighbour one lower); a plain room it runs through is a junction, and
// the rooms it doesn't reach are dry side rooms with purposes of their own (the room the way in leads to may be a dry junction, its drain a grate). Reports how many networks are in one piece,
// the share of rooms that are dry, how many end at a pipe or drain, and how many leave the map at an outfall.
// Gratings: a square of tunnel too narrow for a walkway between two walkways (a room, a wide stretch of tunnel) has the
// channel under a grating, running on a square onto the walkways at both ends, so the way on doesn't go through the water;
// where the channels cross the walk round a cistern they are under a grating too, and
// where channels meet (off a pool) the crossing is grated. Cisterns and settling pools: every channel reaching a cistern's room runs straight into the basin (none runs along
// the walkway past it, at most one turn on the way in), every pool lies on the channel; a wet room with a cistern is one, nothing that blocks the way and no stairs stand in the water,
// a cistern keeps a walkway of floor all round it, and no pool's water reaches a door. Reports the cisterns, pools, timber decks and widened squares.
// Run: node dungeon-generator/tests/check-sewers.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => { const DI = [[1, 0], [0, 1], [-1, 0], [0, -1]];
    const res = { maps: 0, mismatched: 0, pieces: {}, onWet: 0, onStairs: 0, blocked: 0, throughDoor: 0, noFlow: 0, uphill: 0, junctionDry: 0, wetNotJunction: 0, onPool: 0, noWalkway: 0, poolAtDoor: 0, skirts: 0, unfed: 0, feeds: 0, covers: 0, openJoints: 0, unlanded: 0, ringCut: 0, openCrossings: 0, crossings: 0, cisternMislabelled: 0, cisterns: 0, pools: 0, decks: 0, wideSquares: 0, rooms: 0, dryRooms: 0, ends: 0, outfalls: 0, bridges: 0, sidePurposes: {}, examples: [] };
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
        if (wet && plain && !['junction', 'cistern'].includes(r.purpose)) { res.wetNotJunction++; ex(o.seed + ' wet room ' + r.num + ' is ' + r.purpose); }
        if (!wet) { res.dryRooms++; if (r.purpose === 'junction' && r.id !== m.entryRoom) { res.junctionDry++; ex(o.seed + ' dry junction ' + r.num); } res.sidePurposes[r.purpose || r.role] = (res.sidePurposes[r.purpose || r.role] || 0) + 1; } }
      res.covers += R.covers.length; const cov = new Set(R.covers), hallSq = k => m.cells[k] === -1;
      const narrow = c => hallSq(c) && D[c] && !(D[c] & 16) && [0, 1, 2, 3].every(d => (D[c] & (1 << d)) || !hallSq(c + DI[d][1] * W + DI[d][0]));
      for (let c = 0; c < W * H; c++) { const b = D[c] & 15; if ((b !== 5 && b !== 10) || !narrow(c) || cov.has(c)) continue; const st = b === 5 ? 1 : W; // a single narrow square between two walkways, left open
        if ([c - st, c + st].every(k => m.cells[k] > 0 || (hallSq(k) && !narrow(k)))) { res.openJoints++; ex(o.seed + ' open joint ' + (c % W) + ',' + Math.floor(c / W)); } }
      const brOrDeck = new Set([...R.bridges, ...R.decks]);
      for (let c = 0; c < W * H; c++) { if (R.pool[c] || brOrDeck.has(c) || [0, 1, 2, 3].filter(d => D[c] & (1 << d)).length < 3) continue; res.crossings++; // channels meeting: a grated tee or cross
        if (!cov.has(c)) { res.openCrossings++; ex(o.seed + ' open crossing at ' + (c % W) + ',' + Math.floor(c / W)); } }
      for (const c of cov) if (narrow(c)) for (let d = 0; d < 4; d++) { if (!(D[c] & (1 << d))) continue; const k = c + DI[d][1] * W + DI[d][0]; // a grating runs on onto the walkway at its ends
        if (!narrow(k) && !cov.has(k) && !R.pool[k] && !brOrDeck.has(k)) { res.unlanded++; ex(o.seed + ' grating stops short of the walkway at ' + (k % W) + ',' + Math.floor(k / W)); } }
      for (const q of R.pools) if (q.kind === 'cistern') for (let c = 0; c < W * H; c++) if (m.cells[c] === q.room && D[c] && !R.pool[c] && !cov.has(c)) { res.ringCut++; ex(o.seed + ' channel open across the walk round a cistern at ' + (c % W) + ',' + Math.floor(c / W)); }
      res.bridges += R.bridges.length; res.decks += R.decks.length; if (m.wide) res.wideSquares += m.wide.reduce((a, v) => a + v, 0);
      const water = new Set(); for (const q of R.pools) if (q.kind === 'pool' || q.round) water.add(Math.floor(q.cy) * W + Math.floor(q.cx)); else for (let y = q.y0; y < q.y1; y++) for (let x = q.x0; x < q.x1; x++) water.add(y * W + x); // the squares the drawn water covers
      for (let c = 0; c < W * H; c++) { if (!R.pool[c]) continue; const x = c % W, y = (c - x) / W;
        if (m.features.some(f => ((f.block && f.block.move) || f.type === 'stairs') && f.x !== undefined && Math.floor(f.x) === x && Math.floor(f.y) === y)) { res.onPool++; ex(o.seed + ' in the pool ' + x + ',' + y); }
        if (water.has(c)) for (const d of m.doors) if ((d.o === 'v' && d.y === y && (d.x === x || d.x === x + 1)) || (d.o === 'h' && d.x === x && (d.y === y || d.y === y + 1))) { res.poolAtDoor++; ex(o.seed + ' pool at a door ' + x + ',' + y); } }
      for (const q of R.pools) { const r = m.rooms.find(r => r.id === q.room);
        if (q.kind === 'pool') { res.pools++; if (!D[Math.floor(q.cy) * W + Math.floor(q.cx)]) { res.unfed++; ex(o.seed + ' pool off the channel in room ' + r.num); } continue; } res.cisterns++; if (q.feed !== undefined) res.feeds++;
        const inB = (x, y) => q.round ? Math.hypot(x + 0.5 - q.cx, y + 0.5 - q.cy) < q.r : x >= q.x0 && x < q.x1 && y >= q.y0 && y < q.y1; let into = 0;
        for (let c = 0; c < W * H; c++) { if (!D[c] || m.cells[c] !== q.room) continue; const x = c % W, y = (c - x) / W; if (inB(x, y)) continue; let n = 0;
          for (let d = 0; d < 4; d++) if (D[c] & (1 << d)) { const nx = x + DI[d][0], ny = y + DI[d][1]; if (inB(nx, ny)) into++; else if (m.cells[ny * W + nx] === q.room) n++; }
          if (n > 1 || (n === 1 && [0, 1, 2, 3].every(d => !(D[c] & (1 << d)) || m.cells[(y + DI[d][1]) * W + x + DI[d][0]] === q.room))) { res.skirts++; ex(o.seed + ' channel along the walkway of the cistern in room ' + r.num + ' at ' + x + ',' + y); } }
        if (!into) { res.unfed++; ex(o.seed + ' no channel into the cistern in room ' + r.num); }
        if (r && r.purpose !== 'cistern' && !r.role) { res.cisternMislabelled++; ex(o.seed + ' cistern in room ' + r.num + ' is ' + r.purpose); }
        if (!q.round) for (let y = q.y0 - 1; y <= q.y1; y++) for (let x = q.x0 - 1; x <= q.x1; x++) if ((x < q.x0 || x >= q.x1 || y < q.y0 || y >= q.y1) && m.cells[y * W + x] !== q.room) { res.noWalkway++; ex(o.seed + ' no walkway round the cistern at ' + x + ',' + y); } } }
    res.dryShare = +(res.dryRooms / res.rooms).toFixed(2);
    return JSON.stringify(res); }));
  console.log(errs.slice(0, 3)); await b.close();
})();
