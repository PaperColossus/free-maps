// Arcane sanctums: each is built by one school of magic (a conjurer's, a diviner's, an alchemist's, an artificer's, a
// necromancer's, an elementalist's, or an academy), chosen from the seed or the School setting, and has that school's
// signature rooms. Every sanctum has a nexus (a ring with a focus crystal, or the crystal alone in a small room). Ley lines
// are inlaid in the floor of a circle's own room: each starts at the circle's rim and stays in that room, clear of its
// doorways. Teleport circles come in lettered pairs, one
// pair per letter. No circle runs outside its room or over stairs, and nothing that blocks the way stands inside one (but
// the focus at a nexus's heart and a casket on its plinth in a ward). Every stair winds (a tower's spiral stair).
// Reports the schools seen, the signature rooms placed, circle kinds, how many lines, rifts, and the share of empty rooms.
// Run: node dungeon-generator/tests/check-arcane.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const res = { maps: 0, noSchool: 0, schoolIgnored: 0, noSignature: 0, noNexus: 0, unpaired: 0, portalNoCircle: 0, leyBadEnd: 0, circleOut: 0, circleOnStairs: 0, blockedCircle: 0, straightStairs: 0,
      schools: {}, sigPlaced: 0, sigWanted: 0, kinds: {}, ley: 0, rifts: 0, rooms: 0, empty: 0, examples: [] };
    const ex = s => { if (res.examples.length < 8) res.examples.push(s); };
    const names = Object.keys(SCHOOLS);
    for (let i = 0; i < 56; i++) {
      const forced = i % 2 ? names[(i >> 1) % names.length] : undefined;
      const o = layoutOpts(); Object.assign(o, { seed: 'ar-' + i, theme: 'arcane', school: forced, rooms: [10, 14, 20, 28][i % 4], layout: ['scattered', 'shared', 'mixed'][i % 3] });
      const m = generate(o); renderMap(document.createElement('canvas'), m, lookOpts(), 8); res.maps++;
      const at = (x, y) => m.cells[Math.floor(y) * m.W + Math.floor(x)], F = m.features;
      if (!m.school) { res.noSchool++; ex(o.seed + ' no school'); continue; }
      if (forced && m.school !== forced) { res.schoolIgnored++; ex(o.seed + ' school ' + m.school + ' not ' + forced); }
      res.schools[m.school] = (res.schools[m.school] || 0) + 1;
      const purp = new Set(m.rooms.map(r => r.purpose)), sig = SCHOOLS[m.school].sig;
      res.sigWanted += sig.length; res.sigPlaced += sig.filter(s => purp.has(s)).length;
      if (!sig.some(s => purp.has(s))) { res.noSignature++; ex(o.seed + ' no signature room (' + m.school + ')'); }
      const nexus = F.find(f => f.type === 'circle' && f.kind === 'nexus') || F.find(f => f.type === 'focus');
      if (!nexus) { res.noNexus++; ex(o.seed + ' no nexus'); }
      const letters = {}; for (const f of F) if (f.type === 'circle' && f.kind === 'teleport') letters[f.letter] = (letters[f.letter] || 0) + 1;
      for (const [l, n] of Object.entries(letters)) if (n !== 2) { res.unpaired++; ex(o.seed + ' teleport ' + l + ' ×' + n); }
      for (const r of m.rooms) if (r.purpose === 'portal' && !F.some(f => f.type === 'circle' && f.kind === 'teleport' && at(f.x, f.y) === r.id)) { res.portalNoCircle++; ex(o.seed + ' portal room ' + r.id + ' without its circle'); }
      for (const l of m.ley || []) { res.ley++; const a = l.pts[0], src = F.find(f => f.r && (f.type === 'circle' || f.type === 'scrying') && Math.abs(Math.hypot(f.x - a[0], f.y - a[1]) - f.r - 0.05) < 0.02);
        if (!src || l.pts.some(([x, y]) => at(x, y) !== at(src.x, src.y))) { res.leyBadEnd++; ex(o.seed + ' ley line not from a circle\'s rim, or leaving its room'); }
        else if (l.pts.some(([x, y]) => m.doors.some(d => Math.hypot((d.o === 'v' ? d.x : d.x + 0.5) - x, (d.o === 'v' ? d.y + 0.5 : d.y) - y) < 0.85))) { res.leyBadEnd++; ex(o.seed + ' ley line through a doorway'); } }
      for (const c of F.filter(f => f.type === 'circle')) { res.kinds[c.kind || (c.portal ? 'arrival' : 'summon')] = (res.kinds[c.kind || (c.portal ? 'arrival' : 'summon')] || 0) + 1;
        const id = at(c.x, c.y);
        for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; if (at(c.x + Math.cos(a) * c.r, c.y + Math.sin(a) * c.r) !== id) { res.circleOut++; ex(o.seed + ' circle at ' + c.x + ',' + c.y + ' runs out of its room'); break; } }
        if (F.some(f => f.type === 'stairs' && Math.abs(f.x + 0.5 - c.x) < c.r + 0.5 && Math.abs(f.y + 0.5 - c.y) < c.r + 0.5 && Math.hypot(f.x + 0.5 - c.x, f.y + 0.5 - c.y) < c.r + 0.6)) { res.circleOnStairs++; ex(o.seed + ' circle over stairs ' + c.x + ',' + c.y); }
        const bad = F.find(f => f !== c && f.block && f.block.move && f.x !== undefined && Math.hypot(f.x - c.x, f.y - c.y) < c.r - 0.1 && !(f.type === 'focus' && c.kind === 'nexus') && !(f.type === 'plinth' && c.kind === 'ward'));
        if (bad) { res.blockedCircle++; ex(o.seed + ' ' + bad.type + ' inside a ' + (c.kind || 'summoning') + ' circle'); } }
      for (const f of F) if (f.type === 'stairs' && !f.spiral) { res.straightStairs++; ex(o.seed + ' straight stairs ' + f.x + ',' + f.y); }
      res.rifts += (m.voids || []).filter(v => v.kind === 'chasm').length;
      for (const r of m.rooms) if (!r.role) { res.rooms++; if (r.purpose === 'empty') res.empty++; }
    }
    res.sigShare = +(res.sigPlaced / res.sigWanted).toFixed(2); res.emptyShare = +(res.empty / res.rooms).toFixed(2);
    return JSON.stringify(res, null, 1);
  }));
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  await b.close();
})();
