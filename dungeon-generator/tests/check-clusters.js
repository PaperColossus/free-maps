// Planned groups: every type gets placed (a theme's own plans in that theme), and private rooms (vaults, cells, closets, sanctums...) never open onto rooms outside their group.
// Run: node dungeon-generator/tests/check-clusters.js   (needs Playwright with Chromium)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + require('path').resolve(__dirname, '..', 'index.html')); await p.waitForTimeout(800);
  console.log(await p.evaluate(() => {
    const PRIV = ["vault", "closet", "cell", "sanctum", "ossuary", "alcove", "study", "officer", "armory", "guard", "shrine", "chapel", "warden", "court-room"];
    const tally = {}; let maps = 0, groups = 0, privRooms = 0, multiEntry = [];
    for (const symmetry of ['none', 'full']) for (const layout of ['shared', 'mixed', 'halls']) for (let i = 0; i < 12; i++) {
      const o = layoutOpts(); Object.assign(o, { seed: `cc-${symmetry}-${layout}-${i}`, layout, symmetry, rooms: 18, clusters: 0.7, river: 'none' });
      const m = generate(o); maps++;
      for (const c of m.clusters) { tally[c.type] = (tally[c.type] || 0) + 1; groups++; }
      const at = (x, y) => m.cells[y * m.W + x];
      for (const r of m.rooms) if (PRIV.includes(r.role)) {
        privRooms++;
        // doors leading outside the room's own group (a vault opening into an inner vault is fine)
        const group = new Set((m.clusters[r.cluster] || { rooms: [] }).rooms);
        const outside = m.doors.filter(d => { const s = d.o === 'v' ? [at(d.x - 1, d.y), at(d.x, d.y)] : [at(d.x, d.y - 1), at(d.x, d.y)];
          if (!s.includes(r.id)) return false; const other = s[0] === r.id ? s[1] : s[0]; return other > 0 && !group.has(other); }).length;
        if (outside > 0) multiEntry.push(`${o.seed} ${r.role} #${r.num}: ${outside} doors out of its group`);
      }
    }
    // a theme's own plans: placed in that theme
    for (const key of Object.keys(CLUSTERS).filter(k => CLUSTERS[k].own)) { const th = Object.keys(THEMES).find(t => THEMES[t].clusters && THEMES[t].clusters[key]);
      for (let i = 0; i < 12; i++) { const o = layoutOpts(); Object.assign(o, { seed: `cc-own-${key}-${i}`, theme: th, rooms: 18, clusters: 0.7, river: 'none' }); const m = generate(o); maps++; for (const c of m.clusters) if (c.type === key) { tally[key] = (tally[key] || 0) + 1; groups++; } } }
    const missing = Object.keys(CLUSTERS).filter(k => !tally[k]);
    return JSON.stringify({ maps, groups, missing, privRooms, multiEntry: multiEntry.length, examples: multiEntry.slice(0, 5), tally });
  }));
  console.log(errs.slice(0, 3)); await b.close();
})();
