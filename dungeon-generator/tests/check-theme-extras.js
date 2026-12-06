// Theme extras. Traps (classic and tomb): on floor, never in rock, water, a chasm or the way out, never on furniture or
// stairs, two squares or more apart. Tombs: every sealed door opens into a burial chamber; every burial niche is cut into
// a passage wall with solid rock behind it, never at a doorway. Mines: every ore vein lies wholly in the rock. Caverns:
// every dripstone curtain stands on a cave's floor, clear of doorways; a rope bridge spans only a chasm in a cave. Other
// themes have none of these. Reports how many of each per map.
// Run: node dungeon-generator/tests/check-theme-extras.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const res = { maps: 0, trapBad: 0, trapClose: 0, sealBad: 0, nicheBad: 0, veinBad: 0, curtainBad: 0, ropeBad: 0, stray: 0, perMap: {}, examples: [] };
    const ex = s => { if (res.examples.length < 8) res.examples.push(s); };
    const themes = ['classic', 'tomb', 'mine', 'caverns', 'temple'];
    const count = (th, k, n) => { res.perMap[th] = res.perMap[th] || {}; res.perMap[th][k] = (res.perMap[th][k] || 0) + n; };
    for (let i = 0; i < 70; i++) { const th = themes[i % 5];
      const o = layoutOpts(); Object.assign(o, { seed: 'tx-' + i, theme: th, rooms: [10, 16, 24][i % 3], furnish: ['normal', 'full'][i % 2] });
      const m = generate(o); renderMap(document.createElement('canvas'), m, lookOpts(), 8); res.maps++;
      const { W, H } = m, at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : m.cells[Math.floor(y) * W + Math.floor(x)], F = m.features;
      const caves = m.rooms.filter(r => r.shape.type === 'cave');
      const traps = F.filter(f => f.type === 'trap'), seals = m.doors.filter(d => d.sealed), niches = (m.openings || []).filter(w => w.kind === 'loculus'), veins = m.veins || [], curtains = F.filter(f => f.type === 'curtain');
      const ropes = []; for (const v of m.voids || []) for (const s of v.spans) if (s.kind === 'rope') ropes.push([v, s]);
      count(th, 'traps', traps.length / 14); count(th, 'sealed', seals.length / 14); count(th, 'niches', niches.length / 14); count(th, 'veins', veins.length / 14); count(th, 'curtains', curtains.length / 14); count(th, 'rope', ropes.length / 14);
      const allowed = { classic: ['traps'], tomb: ['traps', 'sealed', 'niches'], mine: ['veins'], caverns: ['curtains', 'rope'], temple: [] }[th];
      for (const [k, n] of [['traps', traps.length], ['sealed', seals.length], ['niches', niches.length], ['veins', veins.length], ['curtains', curtains.length], ['rope', ropes.length]]) if (n && !allowed.includes(k)) { res.stray++; ex(o.seed + ' ' + k + ' in ' + th); }
      const exitCells = new Set(); for (const e of m.exits || []) { for (const c of e.cells || []) exitCells.add(c); if (e.mouth) exitCells.add(e.mouth[1] * W + e.mouth[0]); }
      for (const t of traps) { const v = at(t.x, t.y), j = Math.floor(t.y) * W + Math.floor(t.x);
        const on = F.find(f => f !== t && f.block && f.block.move && f.x !== undefined && !f.pts && Math.abs(f.x - t.x) < 0.5 + (f.w || 2 * (f.r || 0.25)) / 2 - 0.05 && Math.abs(f.y - t.y) < 0.5 + (f.h || 2 * (f.r || 0.25)) / 2 - 0.05);
        const st = F.find(f => f.type === 'stairs' && Math.floor(t.x) === f.x && Math.floor(t.y) === f.y);
        if (v === 0 || v === -2 || (m.wet && m.wet[j]) || (m.void && m.void[j] === 1) || exitCells.has(j) || on || st) { res.trapBad++; ex(o.seed + ' trap at ' + t.x + ',' + t.y + (on ? ' on a ' + on.type : st ? ' on stairs' : ' on bad ground')); }
        if (traps.some(q => q !== t && Math.abs(q.x - t.x) + Math.abs(q.y - t.y) < 2)) { res.trapClose++; ex(o.seed + ' traps side by side'); } }
      for (const d of seals) { const sides = d.o === 'v' ? [at(d.x - 1, d.y), at(d.x, d.y)] : [at(d.x, d.y - 1), at(d.x, d.y)];
        if (!sides.some(id => { const r = m.rooms.find(q => q.id === id); return r && (r.purpose === 'burial' || r.role === 'tomb'); })) { res.sealBad++; ex(o.seed + ' sealed door not into a burial chamber'); } }
      const doorK = new Set(m.doors.map(d => d.o + d.x + ',' + d.y));
      for (const w of niches) { const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][w.d], cx = w.o === 'v' ? (dx > 0 ? w.x - 1 : w.x) : w.x, cy = w.o === 'h' ? (dy > 0 ? w.y - 1 : w.y) : w.y;
        if (at(cx, cy) !== -1 || at(cx + dx, cy + dy) !== 0 || at(cx + 2 * dx, cy + 2 * dy) !== 0 || doorK.has(w.o + w.x + ',' + w.y)) { res.nicheBad++; ex(o.seed + ' burial niche not in a passage wall ' + w.o + w.x + ',' + w.y); } }
      const solid = (x, y) => at(x, y) === 0 && !caves.some(r => inRoom(r, x, y));
      for (const v of veins) if (v.pts.some(([x, y]) => !solid(x, y))) { res.veinBad++; ex(o.seed + ' ore vein out over the floor'); }
      const doorPts = m.doors.map(d => d.o === 'v' ? [d.x, d.y + 0.5] : [d.x + 0.5, d.y]);
      for (const c of curtains) { const r = caves.find(q => q.id === at(c.x + Math.cos(c.a) * 0.4, c.y + Math.sin(c.a) * 0.4));
        const tip = [c.x + Math.cos(c.a) * c.len, c.y + Math.sin(c.a) * c.len];
        if (!r || !inRoom(r, tip[0], tip[1]) || doorPts.some(([x, y]) => Math.hypot(x - tip[0], y - tip[1]) < 2)) { res.curtainBad++; ex(o.seed + ' curtain off the cave floor or by a door'); } }
      for (const [v] of ropes) if (v.kind !== 'chasm' || !caves.some(r => r.id === v.room)) { res.ropeBad++; ex(o.seed + ' rope bridge not over a cave chasm'); }
    }
    for (const th in res.perMap) for (const k in res.perMap[th]) res.perMap[th][k] = +res.perMap[th][k].toFixed(1);
    return JSON.stringify(res);
  }));
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  await b.close();
})();
