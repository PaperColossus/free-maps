// Fortresses and manors: openings in their outer walls. Every arrow slit or window is on a room's straight wall on the
// grid line with nothing but open ground straight out to the map's edge, never in a doorway or beside one, and never
// behind a hearth, bookcase or other piece against that wall. Corner towers stand on an outer corner with open ground
// round them and no doorway at that corner. Murder holes lie inside the room behind the main gate. Other themes have
// none of these. Reports how many per map and the share of rooms with an opening.
// Run: node dungeon-generator/tests/check-outer-works.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const res = { maps: 0, notOuter: 0, inDoor: 0, offLine: 0, behindPiece: 0, towerCrowded: 0, towerAtDoor: 0, holeOutside: 0, strayInOtherThemes: 0, perMap: {}, roomsWith: {}, examples: [] };
    const ex = s => { if (res.examples.length < 8) res.examples.push(s); };
    const themes = ['fortress', 'manor', 'classic', 'dwarven'];
    for (let i = 0; i < 64; i++) { const th = themes[i % 4];
      const o = layoutOpts(); Object.assign(o, { seed: 'ow-' + i, theme: th, rooms: [10, 16, 24][i % 3], furnish: ['normal', 'full'][i % 2] });
      const m = generate(o); renderMap(document.createElement('canvas'), m, lookOpts(), 8); res.maps++;
      const { W, H } = m, at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : m.cells[y * W + x];
      const ops = m.openings || [], tw = m.bastions || [], holes = m.features.filter(f => f.type === 'murderhole');
      if (th === 'classic' || th === 'dwarven') { if (ops.length || tw.length || holes.length) { res.strayInOtherThemes++; ex(o.seed + ' outer works in ' + th); } continue; }
      res.perMap[th] = (res.perMap[th] || 0) + ops.length / 16; res.roomsWith[th] = (res.roomsWith[th] || 0) + new Set(ops.map(w => w.room)).size / m.rooms.length / 16;
      const doorK = new Set(m.doors.map(d => d.o + d.x + ',' + d.y));
      for (const w of ops) { const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][w.d], cx = w.o === 'v' ? (dx > 0 ? w.x - 1 : w.x) : w.x, cy = w.o === 'h' ? (dy > 0 ? w.y - 1 : w.y) : w.y;
        const r = m.rooms.find(q => q.id === w.room);
        if (at(cx, cy) !== w.room) { res.offLine++; ex(o.seed + ' opening not on its room ' + w.o + w.x + ',' + w.y); continue; }
        let k = 1; for (; ; k++) { const px = cx + dx * k, py = cy + dy * k; if (px < 0 || py < 0 || px >= W || py >= H) break; if (at(px, py) !== 0) { res.notOuter++; ex(o.seed + ' opening ' + w.o + w.x + ',' + w.y + ' faces a room or passage'); break; } }
        if (!inRoom(r, cx + 0.5 + dx * 0.45, cy + 0.5 + dy * 0.45)) { res.offLine++; ex(o.seed + ' opening in a cut wall'); }
        for (const j of [-1, 0, 1]) { const tx = Math.abs(dy), ty = Math.abs(dx); if (doorK.has(w.o + (w.x + tx * j) + ',' + (w.y + ty * j))) { res.inDoor++; ex(o.seed + ' opening at a door ' + w.o + w.x + ',' + w.y); break; } }
        const wx = w.o === 'v' ? w.x : w.x + 0.5, wy = w.o === 'v' ? w.y + 0.5 : w.y;
        const tall = m.features.find(f => ['hearth', 'fireplace', 'bookcase', 'wardrobe'].includes(f.type) && f.d === w.d && Math.hypot(f.x - wx, f.y - wy) < (Math.max(f.w || 0, f.h || 0) / 2 + 0.3));
        if (tall) { res.behindPiece++; ex(o.seed + ' ' + w.kind + ' behind a ' + tall.type); } }
      for (const t of tw) { let crowd = false; for (let a = -2; a < 2; a++) for (let c = -2; c < 2; c++) { const v = at(t.x + a, t.y + c); /* the squares round the corner, but the room's own quarter */ if (v !== 0 && Math.abs(t.x + a + 0.5 - t.x) < 1.6 && Math.abs(t.y + c + 0.5 - t.y) < 1.6 && !(Math.sign(t.x + a + 0.5 - t.x) === -t.ax && Math.sign(t.y + c + 0.5 - t.y) === -t.by)) crowd = true; }
        if (crowd) { res.towerCrowded++; ex(o.seed + ' tower at ' + t.x + ',' + t.y + ' crowds another room'); }
        if (m.doors.some(d => Math.hypot((d.o === 'v' ? d.x : d.x + 0.5) - t.x, (d.o === 'v' ? d.y + 0.5 : d.y) - t.y) < 0.9)) { res.towerAtDoor++; ex(o.seed + ' tower over a door'); } }
      const gate = (m.exits || []).find(e => e.outer && e.main);
      for (const h of holes) if (!gate || at(Math.floor(h.x), Math.floor(h.y)) !== at(...gate.mouth)) { res.holeOutside++; ex(o.seed + ' murder hole away from the gate'); }
    }
    for (const k in res.perMap) { res.perMap[k] = +res.perMap[k].toFixed(1); res.roomsWith[k] = +res.roomsWith[k].toFixed(2); }
    return JSON.stringify(res);
  }));
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  await b.close();
})();
