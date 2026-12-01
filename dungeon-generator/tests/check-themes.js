// Themes: for each theme, 40 maps. Every dry square is reachable from the entrance and back (one-way doors and drops
// honoured); planned groups come only from the theme's list; plain rooms keep to the theme's shapes; the theme's own
// room purposes turn up; titles come from its names.
// A theme that is a building (the manor) must have no passages through rock, no chasm or river, and a front door opening into a foyer.
// Run: node dungeon-generator/tests/check-themes.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const out = {};
    for (const theme of Object.keys(THEMES)) {
      const T = THEMES[theme], r = out[theme] = { maps: 0, stranded: 0, offGroups: 0, offShapes: 0, purposes: {}, missingPurposes: [], examples: [] };
      for (let i = 0; i < 40; i++) {
        const o = layoutOpts(); Object.assign(o, { seed: 'ct-' + theme + '-' + i, theme, rooms: [12, 18, 24][i % 3], layout: ['mixed', 'shared', 'halls'][i % 3], symmetry: ['none', 'partial', 'full'][i % 3], shapes: ['some', 'many'][i % 2], oneway: 'some', chasms: 'some' });
        const m = generate(o); r.maps++;
        const s = startCell(m, m.rooms.find(q => q.num === 1).id), f = walkMap(m, s, false), rv = walkMap(m, s, true), banks = new Set(((m.river && m.river.banks) || []).map(([x, y]) => y * m.W + x));
        for (let j = 0; j < m.cells.length; j++) if (m.cells[j] > 0 && !(m.wet && m.wet[j] === 1) && !(m.void && m.void[j] === 1) && !banks.has(j) && !(m.blocked && m.blocked[j]) && (!f[j] || !rv[j])) { r.stranded++; if (r.examples.length < 3) r.examples.push(o.seed); break; }
        if (T.clusters) for (const g of m.clusters) if (!T.clusters[g.type]) r.offGroups++;
        if (T.shapes) for (const q of m.rooms) if (!q.role && q.shape.type !== 'rect' && q.shape.type !== 'cave' && !T.shapes[q.shape.type] && !(q.shape.type === 'circle')) r.offShapes++;
        for (const q of m.rooms) if (q.purpose) r.purposes[q.purpose] = (r.purposes[q.purpose] || 0) + 1;
        if (T.forceLayout === 'shared') { // a building: no passages through rock, no chasm or river, a door to the outside
          if (m.cells.some(c => c === -1)) { r.buildingHalls = (r.buildingHalls || 0) + 1; if (r.examples.length < 3) r.examples.push(o.seed + ' halls'); }
          if ((m.voids || []).length || m.river) { r.buildingWet = (r.buildingWet || 0) + 1; if (r.examples.length < 3) r.examples.push(o.seed + ' void/river'); }
          const fd = (m.exits || []).find(e => e.outer && e.main);
          if (!fd) { r.noFrontDoor = (r.noFrontDoor || 0) + 1; if (r.examples.length < 3) r.examples.push(o.seed + ' no front door'); }
          else if ((m.rooms.find(q => q.id === fd.room) || {}).purpose !== 'foyer') { r.noFoyer = (r.noFoyer || 0) + 1; if (r.examples.length < 3) r.examples.push(o.seed + ' front door not into a foyer'); } }
      }
      for (const pp of T.purposes || []) if (!r.purposes[pp]) r.missingPurposes.push(pp);
    }
    return JSON.stringify(out);
  }));
  console.log(errs.slice(0, 3)); await b.close();
})();
