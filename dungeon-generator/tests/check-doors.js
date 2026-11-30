// Door dressing and one-way routes: double doors, one-way doors, drops in halls and cave-ins. One-way doors (a door with an arrow, a door barred from one side, a one-way secret
// door). One-way doors may only go where there is another way back: walking the map with every one-way door
// honoured, every dry square must be reachable from the entrance, and the entrance from every dry square.
// Run: node dungeon-generator/tests/check-doors.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const out = { maps: 0, types: {}, drops: 0, caveins: 0, stranded: 0, examples: [] };
    for (let i = 0; i < 160; i++) {
      const o = layoutOpts();
      Object.assign(o, { seed: 'cd-' + i, oneway: ['some', 'lots'][i % 2], rooms: [10, 16, 24][i % 3], layout: ['mixed', 'shared', 'halls', 'scattered'][i % 4], paths: ['branch', 'mixed', 'loop'][i % 3], symmetry: ['none', 'partial', 'full'][i % 3], river: i % 4 === 0 ? 'always' : 'none', chasms: 'some' });
      const m = generate(o); out.maps++;
      out.drops += m.features.filter(f => f.type === 'drop').length; out.caveins += m.features.filter(f => f.type === 'cavein').length;
      for (const d of m.doors) { const k = d.type + (d.dir !== undefined ? ' one-way' : ''); out.types[k] = (out.types[k] || 0) + 1; }
      const s = startCell(m, m.rooms.find(r => r.num === 1).id), f = walkMap(m, s, false), r = walkMap(m, s, true);
      const banks = new Set(((m.river && m.river.banks) || []).map(([x, y]) => y * m.W + x));
      for (let j = 0; j < m.cells.length; j++) if (m.cells[j] > 0 && !(m.wet && m.wet[j] === 1) && !(m.void && m.void[j] === 1) && !banks.has(j) && !(m.blocked && m.blocked[j]) && (!f[j] || !r[j])) {
        out.stranded++; if (out.examples.length < 5) out.examples.push(o.seed + ' ' + [j % m.W, Math.floor(j / m.W)] + (f[j] ? ' cannot get back' : ' cannot reach')); break; }
    }
    return JSON.stringify(out);
  }));
  console.log(errs.slice(0, 3)); await b.close();
})();
