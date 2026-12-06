// Variety of planned groups: for each type, how many distinct plans appear across 30 instances,
// and which of its plan variants were placed at least once.
// A floor plan is the set of room roles and shapes; "distinct" adds sizes and furnishings.
// Run: node dungeon-generator/tests/check-cluster-variety.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  const res = await p.evaluate(() => {
    const out = [];
    for (const key of Object.keys(CLUSTERS)) {
      const plans = new Set(), layouts = new Set(), variants = {}; let n = 0;
      for (let i = 0; i < 600 && n < 40; i++) {
        const o = layoutOpts(); Object.assign(o, { seed: `var-${key}-${i}`, rooms: 14, layout: ['mixed', 'shared', 'halls'][i % 3], clusters: 0.9, river: 'none', symmetry: i % 5 === 0 ? 'full' : 'none' });
        if (CLUSTERS[key].own) o.theme = Object.keys(THEMES).find(t => THEMES[t].clusters && THEMES[t].clusters[key]); // a theme's own plan, in its own theme
        const m = generate(o);
        for (const c of m.clusters.filter(c => c.type === key)) {
          n++; const v = String(c.variant).split('/')[0]; variants[v] = (variants[v] || 0) + 1;
          const rs = c.rooms.map(id => m.rooms.find(r => r.id === id));
          const at = (x, y) => m.cells[Math.floor(y) * m.W + Math.floor(x)];
          const furn = r => [...new Set(m.features.filter(f => at(f.x, f.y) === r.id && f.type !== 'rubble').map(f => f.type))].sort().join('+');
          layouts.add(rs.map(r => r.role + ':' + r.shape.type).sort().join('|'));
          plans.add(rs.map(r => `${r.role}:${r.shape.type}:${Math.min(r.w, r.h)}x${Math.max(r.w, r.h)}:${furn(r)}`).sort().join('|'));
        }
      }
      out.push({ key, n, floor: layouts.size, distinct: plans.size, variants });
    }
    return out;
  });
  let bad = 0;
  for (const r of res) {
    console.log(`${r.key.padEnd(13)} ${String(r.n).padStart(3)} seen ${String(r.floor).padStart(3)} floor plans ${String(r.distinct).padStart(3)} distinct   ${Object.entries(r.variants).map(([k, v]) => k + ' ' + v).join(', ')}`);
    if (r.floor < 5) bad++;
  }
  console.log(bad ? `FAIL: ${bad} types with fewer than 5 floor plans` : 'ok: every type shows at least 5 floor plans');
  if (errs.length) console.log(errs.slice(0, 3));
  await b.close();
})();
