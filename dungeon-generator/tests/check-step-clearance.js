// Flights and the things in rooms keep apart. Every flight within the level (steps or a ramp in a passage, a flight just
// inside a doorway, the flight off a landing, a gallery's or servants' stair or ladder) and every stair off the level covers
// its squares; no furnishing (a rug or carpet included, though a ladder may rest on one), set piece, statue, column or other object may stand over any of
// them, and no rise's edge may cross one. Reports each overlap with the kind of flight and the thing on it.
// Run: node dungeon-generator/tests/check-step-clearance.js [maps] [themes,comma,separated] [page.html]   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + (process.argv[4] ? require('path').resolve(process.argv[4]) : require('path').resolve(__dirname, '..', 'index.html'))); await p.waitForTimeout(800);
  console.log(await p.evaluate(([nArg, thArg]) => {
    const res = { maps: 0, flights: 0, overlaps: 0, offFloor: 0, byKind: {}, examples: [] };
    const themes = thArg ? thArg.split(',') : ['classic', 'fortress', 'caverns', 'tomb', 'temple', 'dwarven', 'mine', 'lair', 'manor', 'sewer', 'arcane'];
    const N = +nArg || 132;
    for (let i = 0; i < N; i++) { const th = themes[i % themes.length];
      const o = layoutOpts(); Object.assign(o, { seed: 'sc-' + i, theme: th, rooms: [12, 18, 24][i % 3], elevation: ['some', 'lots'][i % 2], furnish: ['normal', 'full'][i % 2], ruin: [0.3, 0.7][(i >> 1) % 2], oneway: 'some', symmetry: i % 5 === 0 ? 'mirror' : o.symmetry });
      const m = generate(o); res.maps++;
      const F = m.features, D = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const kind = f => f.type === 'ladder' ? 'gallery-ladder' : f.type === 'stairs' ? 'stairs' : f.type === 'flight' ? (f.back ? 'backstair' : f.up ? 'passage-up' : 'gallery-flight') : f.door ? 'doorway-flight' : f.deco ? 'landing-flight' : f.approach ? 'tomb-approach' : f.type;
      const squares = f => { if (f.type === 'ladder') return [[Math.floor(f.x), Math.floor(f.y)]]; if (f.type === 'flight') { const [dx, dy] = D[f.d], out = []; for (let k = 0; k < (f.len || 1); k++) out.push([Math.floor(f.x + dx * k), Math.floor(f.y + dy * k)]); return out; } return [[f.x, f.y]]; };
      const flights = F.filter(f => ['steps', 'ramp', 'flight', 'stairs'].includes(f.type) || (f.type === 'ladder' && f.gallery));
      const things = F.filter(f => f.x !== undefined && !['steps', 'ramp', 'flight', 'stairs', 'drop', 'cavein', 'breach', 'gallery', 'catwalk', 'upper', 'trap', 'squeeze', 'trail', 'ley', 'vein', 'curtain'].includes(f.type) && !f.bands);
      for (const f of flights) { res.flights++;
        if (f.type !== 'ladder' && (Math.abs(f.x % 1) > 0.01) !== (f.type === 'flight')) { res.offFloor++; if (res.examples.length < 12) res.examples.push(o.seed + ' (' + th + ') ' + kind(f) + ' placed off its square at ' + f.x + ',' + f.y); } // a flight by the middle of its square, the rest by the corner
        if (squares(f).some(([x, y]) => m.cells[y * m.W + x] === 0)) { res.offFloor++; if (res.examples.length < 12) res.examples.push(o.seed + ' (' + th + ') ' + kind(f) + ' over rock at ' + f.x + ',' + f.y); }
        for (const [x, y] of squares(f)) {
          const hit = things.find(q => { if (q === f || (f.type === 'ladder' && (q.type === 'rug' || q.type === 'carpet'))) return false; // a ladder may rest on a rug
            if (q.pts) return q.pts.some(([px, py]) => px > x + 0.08 && px < x + 0.92 && py > y + 0.08 && py < y + 0.92) && !(q.landing && f.deco);
            if (q.w !== undefined && q.h !== undefined) { const hw = q.rot && Math.abs(q.rot) > 0.3 ? Math.max(q.w, q.h) / 2 : q.w / 2, hh = q.rot && Math.abs(q.rot) > 0.3 ? Math.max(q.w, q.h) / 2 : q.h / 2; return Math.abs(q.x - x - 0.5) < hw + 0.42 && Math.abs(q.y - y - 0.5) < hh + 0.42; }
            const rad = q.r || 0.2; return Math.abs(q.x - x - 0.5) < 0.42 + rad && Math.abs(q.y - y - 0.5) < 0.42 + rad; });
          if (hit) { res.overlaps++; const k = kind(f) + ' x ' + hit.type; res.byKind[k] = (res.byKind[k] || 0) + 1; if (res.examples.length < 12) res.examples.push(o.seed + ' (' + th + ') ' + k + ' at ' + x + ',' + y); break; } } }
    }
    return JSON.stringify(res);
  }, [process.argv[2], process.argv[3]]));
  if (errs.length) console.log('page errors:', errs.slice(0, 3));
  await b.close();
})();
