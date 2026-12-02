// Mine rails: the track is one consistent network. Every track direction a square has is matched by its neighbour,
// the network is in one piece (counted when it isn't: a secret door can part it), every adit carries the track off the
// map, no track runs over water, a chasm or stairs, and nothing that blocks the way stands on it (carts may).
// Also reports how many chambers the track runs through and how many mines have a main adit (and how many wide or bent) or are entered by a shaft.
// Run: node dungeon-generator/tests/check-rails.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => { const DI = [[1, 0], [0, 1], [-1, 0], [0, -1]]; const res = { maps: 0, mismatched: 0, pieces: {}, aditNoTrack: 0, onWet: 0, onStairs: 0, blocked: 0, rooms: 0, railRooms: 0, adits: 0, shaftEntries: 0, wide: 0, bent: 0, stops: 0, examples: [] };
    const ex = s => { if (res.examples.length < 6) res.examples.push(s); };
    for (let i = 0; i < 60; i++) { const o = layoutOpts(); Object.assign(o, { seed: 'rl-' + i, theme: 'mine', rooms: [10, 16, 24][i % 3], entrances: 1 + (i % 3) });
      const m = generate(o); renderMap(document.createElement('canvas'), m, lookOpts(), 8); res.maps++;
      const { W, H } = m, D = m.rails.dirs;
      for (let c = 0; c < W * H; c++) { const bts = D[c]; if (!bts) continue; const x = c % W, y = (c - x) / W;
        for (let d = 0; d < 4; d++) if (bts & (1 << d)) { const [dx, dy] = DI[d], k = (y + dy) * W + x + dx; if (!(D[k] & (1 << ((d + 2) % 4)))) { res.mismatched++; ex(o.seed + ' mismatch ' + x + ',' + y); } }
        if (m.wetAt(x + 0.5, y + 0.5)) { res.onWet++; ex(o.seed + ' wet ' + x + ',' + y); }
        if (m.features.some(f => f.type === 'stairs' && f.x === x && f.y === y)) { res.onStairs++; ex(o.seed + ' stairs ' + x + ',' + y); }
        if (m.features.some(f => f.block && f.block.move && f.type !== 'cart' && f.x !== undefined && Math.floor(f.x) === x && Math.floor(f.y) === y)) { res.blocked++; ex(o.seed + ' blocked ' + x + ',' + y); }
        let n = 0; for (let d = 0; d < 5; d++) if (bts & (1 << d)) n++; if (n === 1) res.stops++; }
      // pieces
      const seen = new Uint8Array(W * H); let pieces = 0;
      for (let c = 0; c < W * H; c++) { if (!D[c] || seen[c]) continue; pieces++; const q = [c]; seen[c] = 1;
        while (q.length) { const j = q.pop(), x = j % W, y = (j - x) / W; for (let d = 0; d < 4; d++) if (D[j] & (1 << d)) { const k = (y + DI[d][1]) * W + x + DI[d][0]; if (!seen[k]) { seen[k] = 1; q.push(k); } } } }
      res.pieces[pieces] = (res.pieces[pieces] || 0) + 1; if (pieces > 1) ex(o.seed + ' ' + pieces + ' pieces');
      for (const e of m.exits) { if (!(D[e.y * W + e.x] & 16)) { res.aditNoTrack++; ex(o.seed + ' adit without track'); }
        if (e.main) { res.adits++; if (e.wide) res.wide++; const xs = new Set(e.cells.map(c => c % W)), ys = new Set(e.cells.map(c => Math.floor(c / W))); if (xs.size > (e.wide ? 2 : 1) && ys.size > (e.wide ? 2 : 1)) res.bent++; } }
      if (m.entry && m.entry.kind === 'shaft') res.shaftEntries++; // a mine may be entered by a shaft instead of an adit
      res.rooms += m.rooms.length; res.railRooms += m.rails.rooms.size; }
    return JSON.stringify(res); }));
  console.log(errs.slice(0, 3)); await b.close();
})();
