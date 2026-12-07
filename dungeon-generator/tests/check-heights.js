// Heights on one level agree. Every square joined on the flat to another (a doorway, an opening, a collapsed wall, open
// cave, a room's floor) stands at its height; a flight or ramp in a passage, a cliff or terrace rise across a room and a
// drop each lift one side above the other. No rise may have both its sides at one height (a room opening onto the
// corridor between two flights and onto the foot of them too), and no ring of rises may climb back to where it began.
// Also: no collapsed wall within four squares of a doorway between the same two places (a second way through, right
// beside the first). A raised landing stands in one room with a door onto it and its flight at its end; a flight inside a
// doorway stands just inside one. Reports how many rises of each kind survive per map, to show they are still made.
// Run: node dungeon-generator/tests/check-heights.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const res = { maps: 0, clashes: 0, breachByDoor: 0, landingBad: 0, doorstepBad: 0, perMap: { steps: 0, ramp: 0, ledge: 0, terrace: 0, falls: 0, approach: 0, breach: 0, drop: 0, landing: 0, doorstep: 0 }, examples: [] };
    const ex = s => { if (res.examples.length < 10) res.examples.push(s); };
    const themes = ['classic', 'fortress', 'caverns', 'tomb', 'temple', 'dwarven', 'mine', 'lair', 'manor', 'sewer', 'arcane'];
    const N = 132;
    for (let i = 0; i < N; i++) { const th = themes[i % themes.length];
      const o = layoutOpts(); Object.assign(o, { seed: 'ht-' + i, theme: th, rooms: [12, 18, 24][i % 3], elevation: ['some', 'lots'][i % 2], ruin: [0.4, 0.8][(i >> 1) % 2], oneway: ['some', 'lots'][i % 2], symmetry: i % 5 === 0 ? 'mirror' : o.symmetry });
      const m = generate(o); res.maps++;
      const bad = heightClashes(m, new Set());
      if (bad.size) { res.clashes += bad.size; ex(o.seed + ' (' + th + ') ' + [...bad].map(f => f.type + '@' + Math.round(f.x) + ',' + Math.round(f.y)).join(' ')); }
      const F = m.features;
      for (const f of F) { const k = f.type === 'ledge' ? (f.falls ? 'falls' : f.terrace ? 'terrace' : f.landing ? 'landing' : f.closed ? null : 'ledge') : f.approach ? 'approach' : f.door ? 'doorstep' : f.deco ? null : ['steps', 'ramp', 'breach', 'drop'].includes(f.type) ? f.type : null; if (k) res.perMap[k] += 1 / N; }
      // a landing: its squares and the flight off its end in one room, along a wall, a door opening onto its first square
      const dEdge = (x, y, d) => { const [dx, dy] = [[1, 0], [0, 1], [-1, 0], [0, -1]][d]; return m.doors.find(q => dx ? q.o === 'v' && q.x === (dx > 0 ? x + 1 : x) && q.y === y : q.o === 'h' && q.x === x && q.y === (dy > 0 ? y + 1 : y)); };
      for (const f of F.filter(f => f.landing)) { const sq = f.lift.map(i => [i % m.W, Math.floor(i / m.W)]).concat([f.flightAt]);
        const fl = F.find(q => q.deco && q.x === f.flightAt[0] && q.y === f.flightAt[1]);
        if (!fl || sq.some(([x, y]) => m.cells[y * m.W + x] !== f.room) || ![0, 1, 2, 3].some(d => dEdge(sq[0][0], sq[0][1], d))) { res.landingBad++; ex(o.seed + ' (' + th + ') landing off its room or with no door onto it'); } }
      for (const f of F.filter(f => f.door && f.type === 'steps')) if (m.cells[f.y * m.W + f.x] !== f.room || !dEdge(f.x, f.y, f.out)) { res.doorstepBad++; ex(o.seed + ' (' + th + ') flight inside a doorway with no doorway'); }
      const { W } = m, sides = d => d.o === 'v' ? [m.cells[d.y * W + d.x - 1], m.cells[d.y * W + d.x]] : [m.cells[(d.y - 1) * W + d.x], m.cells[d.y * W + d.x]];
      const pair = d => sides(d).sort((a, c) => a - c).join(':'), mid = d => d.o === 'v' ? [d.x, d.y + 0.5] : [d.x + 0.5, d.y];
      const mouths = new Set(F.filter(f => f.type === 'breach' && f.mouth).map(f => f.o + f.x + ',' + f.y)); // a robbers' tunnel's broken mouth is its own way in
      for (const br of m.doors.filter(d => d.type === 'breach' && !mouths.has(d.o + d.x + ',' + d.y))) { const [bx, by] = mid(br);
        if (m.doors.some(d => d.type !== 'breach' && pair(d) === pair(br) && Math.hypot(mid(d)[0] - bx, mid(d)[1] - by) < 4)) { res.breachByDoor++; ex(o.seed + ' (' + th + ') collapsed wall beside a doorway at ' + bx + ',' + by); } }
    }
    for (const k in res.perMap) res.perMap[k] = +res.perMap[k].toFixed(2);
    return JSON.stringify(res);
  }));
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  await b.close();
})();
