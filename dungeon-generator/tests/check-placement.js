// Placement: columns and furniture set out the way builders and decorators do it.
//  - doorways: no column within 2.3 squares in front of a doorway (a square wide), no blocking furniture on the square
//    inside a doorway or the square in front of that (a column at a doorway's jamb is allowed);
//  - columns: in a rectangular room every column has its mirror image across the room's long axis (and across the short
//    axis too, except in halls with a dais or altar end), and each straight row is set out in equal bays (or bays mirrored
//    about its middle, as a nave with aisles);
//  - nothing standing on a room number (its text against each piece's footprint; numbers are placed last, on clear floor);
//  - focal pieces (altar, hearth, forge, throne, desk) centred on the wall they stand against where the wall allows
//    (within half a square of the middle of their straight run of wall);
//  - balance (reported): how far the furniture's centre of weight sits from the room's centre, as a share of its size.
// Run: node dungeon-generator/tests/check-placement.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const res = { maps: 0, colRooms: 0, colInDoor: 0, asymCols: 0, unevenRows: 0, furnInDoor: 0, onLabel: 0, focal: 0, offCentreFocal: 0, balance: 0, balanceN: 0, examples: [] };
    const ex = s => { if (res.examples.length < 10) res.examples.push(s); };
    const themes = ['classic', 'tomb', 'dwarven', 'temple'];
    for (let i = 0; i < 80; i++) { const o = layoutOpts(); Object.assign(o, { seed: 'pl-' + i, theme: themes[i % 4], rooms: 18, furnish: ['normal', 'full'][i % 2] });
      const m = generate(o); res.maps++; const { W } = m, at = (x, y) => m.cells[y * W + x];
      const doorsOf = r => m.doors.map(d => { const own = at(d.x, d.y) === r.id, other = d.o === 'v' ? at(d.x - 1, d.y) === r.id : at(d.x, d.y - 1) === r.id; if (!own && !other) return null;
        return d.o === 'v' ? [d.x, d.y + 0.5, own ? 1 : -1, 0] : [d.x + 0.5, d.y, 0, own ? 1 : -1]; }).filter(Boolean);
      const inFront = (r, px, py, reach, half) => doorsOf(r).some(([mx, my, nx, ny]) => { const a = (px - mx) * nx + (py - my) * ny, c = Math.abs((px - mx) * -ny + (py - my) * nx); return a > -0.3 && a < reach && c < half; });
      for (const r of m.rooms) {
        const inBox = f => f.x > r.x + 0.05 && f.x < r.x + r.w - 0.05 && f.y > r.y + 0.05 && f.y < r.y + r.h - 0.05 && inRoom(r, f.x, f.y);
        const cols = m.features.filter(f => f.type === 'column' && !f.natural && inBox(f));
        if (cols.length) { res.colRooms++;
          for (const c of cols) if (inFront(r, c.x, c.y, 2.3, 0.45)) { res.colInDoor++; ex(o.seed + ' r' + r.num + ' column in a doorway'); }
          if (r.shape.type === 'rect' && !m.features.some(f => f.type === 'gallery' && f.room === r.id)) {
            const cx = r.x + r.w / 2, cy = r.y + r.h / 2, longX = r.w >= r.h, dais = ['great', 'nave', 'gallery'].includes(r.role) && (r.daisEnd || r.altar);
            const has = (x, y) => cols.some(c => Math.abs(c.x - x) < 0.06 && Math.abs(c.y - y) < 0.06);
            let asym = cols.filter(c => !(longX ? has(c.x, 2 * cy - c.y) : has(2 * cx - c.x, c.y))).length;
            if (!dais && !r.role) asym += cols.filter(c => !(longX ? has(2 * cx - c.x, c.y) : has(c.x, 2 * cy - c.y))).length;
            if (asym) { res.asymCols++; ex(o.seed + ' r' + r.num + ' ' + (r.role || r.purpose || '') + ' asymmetric columns'); }
            for (const key of ['x', 'y']) { const rows = new Map(); for (const c of cols) { const k = Math.round(c[key === 'x' ? 'y' : 'x'] * 20); if (!rows.has(k)) rows.set(k, []); rows.get(k).push(c[key]); }
              for (const vs of rows.values()) { if (vs.length < 3) continue; vs.sort((a, b) => a - b); const d = vs.slice(1).map((v, j) => v - vs[j]); if (d.some((g, j) => Math.abs(g - d[d.length - 1 - j]) > 0.06)) /* equal bays, or bays mirrored about the middle (a wider centre aisle) */ { res.unevenRows++; ex(o.seed + ' r' + r.num + ' uneven row'); } } } } }
        const furn = m.features.filter(f => f.block && f.block.move && f.type !== 'column' && inBox(f));
        for (const f of furn) if (inFront(r, f.x, f.y, 1.6, 0.6)) { res.furnInDoor++; ex(o.seed + ' r' + r.num + ' ' + f.type + ' in a doorway'); }
        { const size = Math.min(r.w, r.h) <= 2 ? 0.5 : 0.66, hw = String(r.num).length * size * 0.27, hh = size * 0.36; // the number's text against each piece's footprint
          for (const f of m.features) { if (!['column', 'grate', 'well', 'statue', 'plinth', 'gargoyle', 'brazier', 'pit', 'chimney'].concat(furn.includes(f) ? [f.type] : []).includes(f.type) || !inBox(f)) continue;
            const ex2 = f.w !== undefined && f.h !== undefined ? [f.w / 2, f.h / 2] : f.type === 'coffin' ? ((f.head === 0 || f.head === 2) ? [(f.len || 1.5) / 2, (f.wid || 0.6) / 2] : [(f.wid || 0.6) / 2, (f.len || 1.5) / 2]) : [f.r || (f.s ? f.s / 2 : 0.25), f.r || (f.s ? f.s / 2 : 0.25)];
            if (Math.abs(f.x - r.lx) < hw + ex2[0] && Math.abs(f.y - r.ly) < hh + ex2[1]) { res.onLabel++; ex(o.seed + ' r' + r.num + ' ' + f.type + ' on the room number'); } } }
        for (const f of m.features.filter(f => ['altar', 'hearth', 'forge', 'throne', 'desk'].includes(f.type) && inBox(f) && f.d !== undefined)) {
          // its straight run of wall: squares along the wall with the same wall face, either way from the piece
          const d = f.d, [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d], cxq = Math.floor(f.x - dx * 0.3), cyq = Math.floor(f.y - dy * 0.3), sx = dx ? 0 : 1, sy = dx ? 1 : 0;
          const wallAt = (x, y) => at(x, y) === r.id && at(x + dx, y + dy) !== r.id && !m.doors.some(q => dx ? q.o === 'v' && q.x === (dx > 0 ? x + 1 : x) && q.y === y : q.o === 'h' && q.y === (dy > 0 ? y + 1 : y) && q.x === x);
          if (!wallAt(cxq, cyq)) continue; let a = 0, bb = 0; while (wallAt(cxq - sx * (a + 1), cyq - sy * (a + 1))) a++; while (wallAt(cxq + sx * (bb + 1), cyq + sy * (bb + 1))) bb++;
          const mid = ((cxq - sx * a) * sx + (cyq - sy * a) * sy + (cxq + sx * bb) * sx + (cyq + sy * bb) * sy) / 2 + 0.5, at1 = f.x * sx + f.y * sy;
          res.focal++; if (Math.abs(at1 - mid) > 0.55) { res.offCentreFocal++; ex(o.seed + ' r' + r.num + ' ' + f.type + ' off centre by ' + Math.abs(at1 - mid).toFixed(1)); } }
        const wts = m.features.filter(f => f.block && inBox(f) && f.type !== 'column');
        if (wts.length >= 3 && !r.role) { const wx = wts.reduce((s, f) => s + f.x, 0) / wts.length, wy = wts.reduce((s, f) => s + f.y, 0) / wts.length;
          res.balance += Math.hypot((wx - r.x - r.w / 2) / r.w, (wy - r.y - r.h / 2) / r.h); res.balanceN++; }
      } }
    res.balance = +(res.balance / Math.max(1, res.balanceN)).toFixed(3);
    return JSON.stringify(res); }));
  console.log(errs.slice(0, 3)); await b.close();
})();
