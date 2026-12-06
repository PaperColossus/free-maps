// Theme works, round two. Each check is on the theme that has it, and other themes must have none of it.
// Tombs: the flight down to the main burial lies in a passage, two squares falling toward the burial chamber's door.
// Mines: a flooded working's water lies in a cave of the mine, clear of every way into it, never over another room's
// floor; a ladderway is a shaft down in a mine. Caverns: a waterfall's lip lies across the stream and only there, the low
// side downstream; a lake's island lies inside its water; a squeeze stands in a passage a square wide. Dwarven holds: a
// mitred bend is a passage square with passages on two adjacent sides. Manors: the servants' stair stands in one room,
// clear of its doors; the main corridor is three squares wide. Fortresses: the wall walk runs only along a yard's walls
// that face solid rock. Reports how many of each per map.
// Run: node dungeon-generator/tests/check-theme-works.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const res = { maps: 0, approachBad: 0, sumpBad: 0, ladderBad: 0, fallsBad: 0, islandBad: 0, squeezeBad: 0, mitreBad: 0, backBad: 0, corridorBad: 0, walkBad: 0, stray: 0, perMap: {}, examples: [] };
    const ex = s => { if (res.examples.length < 10) res.examples.push(s); };
    const themes = ['tomb', 'mine', 'caverns', 'dwarven', 'manor', 'fortress', 'classic'];
    const count = (th, k, n) => { res.perMap[th] = res.perMap[th] || {}; res.perMap[th][k] = (res.perMap[th][k] || 0) + n; };
    const N = 84, per = N / themes.length;
    for (let i = 0; i < N; i++) { const th = themes[i % themes.length];
      const o = layoutOpts(); Object.assign(o, { seed: 'tw-' + i, theme: th, rooms: [12, 18, 24][i % 3], furnish: ['normal', 'full'][i % 2], water: [0.2, 0.5][i % 2] });
      const m = generate(o); renderMap(document.createElement('canvas'), m, lookOpts(), 8); res.maps++;
      const { W, H } = m, at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : m.cells[Math.floor(y) * W + Math.floor(x)], F = m.features, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const room = id => m.rooms.find(r => r.id === id), doorPts = m.doors.map(d => d.o === 'v' ? [d.x, d.y + 0.5] : [d.x + 0.5, d.y]);
      const approach = F.filter(f => f.approach), sumps = (m.lakes || []).filter(l => l.sump), ladders = F.filter(f => f.type === 'pit' && f.ladder), falls = F.filter(f => f.type === 'ledge' && f.falls);
      const islands = (m.lakes || []).filter(l => l.island), squeezes = F.filter(f => f.type === 'squeeze'), mitres = m.mitres || [], backs = F.filter(f => f.type === 'flight' && f.back);
      const corridors = m.rooms.filter(r => r.corridor), walks = F.filter(f => f.type === 'gallery' && f.walk);
      const got = { approach: approach.length / 2, sump: sumps.length, ladderway: ladders.length, falls: falls.length, island: islands.length, squeeze: squeezes.length, mitre: mitres.length, backstair: backs.length, corridor: corridors.length, wallwalk: walks.length };
      for (const k in got) count(th, k, got[k] / per);
      const allowed = { tomb: ['approach'], mine: ['sump', 'ladderway'], caverns: ['falls', 'island', 'squeeze'], dwarven: ['mitre'], manor: ['backstair', 'corridor'], fortress: ['wallwalk'], classic: [] }[th];
      for (const k in got) if (got[k] && !allowed.includes(k)) { res.stray++; ex(o.seed + ' ' + k + ' in ' + th); }
      // tombs: each step on a passage square, the pair in line, falling toward a burial chamber's door
      for (const f of approach) { const [dx, dy] = D[f.d]; let x = f.x, y = f.y, ok = at(x, y) === -1;
        for (let k = 0; k < 5 && ok; k++) { x += dx; y += dy; const v = at(x, y); if (v > 0) { const r = room(v); ok = !!r && (r.purpose === "burial" || r.role === "tomb"); break; } if (v !== -1) ok = false; if (k === 4) ok = false; }
        if (!ok) { res.approachBad++; ex(o.seed + ' tomb steps not leading to a burial at ' + f.x + ',' + f.y); } }
      // mines: the water in its own cave, a square and more from every way in, nowhere over another room's floor
      const inL = (l, x, y) => l.blobs.some(b => b && b.length && inPoly(b, x, y));
      for (const l of sumps) { const r = room(l.room); let bad = !r || r.shape.type !== 'cave';
        if (doorPts.some(([x, y]) => inL(l, x, y) || inL(l, x + 0.9, y) || inL(l, x - 0.9, y) || inL(l, x, y + 0.9) || inL(l, x, y - 0.9))) bad = true;
        for (let y = 0; y < H && !bad; y += 0.5) for (let x = 0; x < W; x += 0.5) { const v = at(x, y); if (v !== 0 && v !== l.room && m.floorAt(x, y) && inL(l, x, y)) { bad = true; break; } }
        if (bad) { res.sumpBad++; ex(o.seed + ' flooded working out of its cave or across a way in'); } }
      for (const f of ladders) if (!room(at(f.x, f.y))) { res.ladderBad++; ex(o.seed + ' ladderway off a room floor'); }
      // caverns: the lip of a fall over the stream and only there, falling downstream
      for (const f of falls) { const R = m.river, [f0, f1] = f.falls; let bad = !R;
        if (R) { f.pts.forEach(([x, y], k) => { const w = inPoly(R.poly, x, y); if ((k >= f0 && k <= f1) !== w) bad = true; });
          const sm = R.samples, mid = f.pts[(f0 + f1) >> 1]; let k0 = 0, bd = 1e9; sm.forEach(([x, y], k) => { const d = Math.hypot(x - mid[0], y - mid[1]); if (d < bd) { bd = d; k0 = k; } });
          const a = sm[Math.max(0, k0 - 3)], c = sm[Math.min(sm.length - 1, k0 + 3)], tx = c[0] - a[0], ty = c[1] - a[1];
          const q1 = f.pts[Math.max(0, f0 - 1)], q2 = f.pts[Math.min(f.pts.length - 1, f1 + 1)], dx = q2[0] - q1[0], dy = q2[1] - q1[1];
          if (f.low * (-dy * tx + dx * ty) <= 0) bad = true; }
        if (bad) { res.fallsBad++; ex(o.seed + ' waterfall lip off the stream or falling upstream'); } }
      for (const l of islands) if (l.island.some(([x, y]) => !inL(l, x, y))) { res.islandBad++; ex(o.seed + ' island out of its lake'); }
      for (const f of squeezes) { const x = Math.floor(f.x), y = Math.floor(f.y), h = f.o === 'h';
        if (at(x, y) !== -1 || (h ? at(x, y - 1) !== 0 || at(x, y + 1) !== 0 || at(x - 1, y) !== -1 || at(x + 1, y) !== -1 : at(x - 1, y) !== 0 || at(x + 1, y) !== 0 || at(x, y - 1) !== -1 || at(x, y + 1) !== -1)) { res.squeezeBad++; ex(o.seed + ' squeeze not in a passage a square wide'); } }
      // dwarven: a bend, passages on two adjacent sides, rock on the other two
      for (const [x, y, sx, sy] of mitres) if (at(x, y) !== -1 || at(x + sx, y) !== -1 || at(x, y + sy) !== -1 || at(x - sx, y) !== 0 || at(x, y - sy) !== 0) { res.mitreBad++; ex(o.seed + ' mitre not on a bend ' + x + ',' + y); }
      // manors
      for (const f of backs) { const [dx, dy] = D[f.d], sq = [[f.x, f.y], [f.x + dx, f.y + dy]], r = room(at(f.x, f.y));
        if (!r || sq.some(([x, y]) => at(x, y) !== r.id) || sq.some(([x, y]) => doorPts.some(([a, b2]) => Math.hypot(a - x, b2 - y) < 1.3))) { res.backBad++; ex(o.seed + ' servants\' stair out of its room or by a door'); } }
      for (const r of corridors) if (Math.min(r.w, r.h) !== 3 || Math.max(r.w, r.h) < 9) { res.corridorBad++; ex(o.seed + ' corridor ' + r.w + 'x' + r.h); }
      // fortresses: each side of the walk faces solid rock
      for (const f of walks) { const r = room(f.room);
        for (const sd of f.sides) for (let k = 0; k < (sd % 2 ? r.w : r.h); k++) { const x = sd === 0 ? r.x + r.w : sd === 2 ? r.x - 1 : r.x + k, y = sd === 1 ? r.y + r.h : sd === 3 ? r.y - 1 : r.y + k;
          if (at(x, y) !== 0) { res.walkBad++; ex(o.seed + ' wall walk over an inner wall'); break; } } }
    }
    for (const th in res.perMap) { for (const k in res.perMap[th]) { res.perMap[th][k] = +res.perMap[th][k].toFixed(2); if (!res.perMap[th][k]) delete res.perMap[th][k]; } }
    return JSON.stringify(res);
  }));
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  await b.close();
})();
