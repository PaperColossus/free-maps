# Dungeon Sketcher checks

These scripts load `../index.html` in headless Chromium through Playwright and generate many maps. Run them from the repository root after changing the generator or the wall drawing.

| Script | What it checks | Expect |
| --- | --- | --- |
| `node dungeon-generator/tests/check-layouts.js` | Every symmetry, paths (branching, mixed, looping), arrangement and shape combination. It checks that every room can be reached from the entrance, that the room count is met, how symmetric the floor is and what share of rooms is mirrored or on the axis (`core`), and it times each map. | `unreach` and `short` are 0; `core` about 0.5 for partial and about 0.98 for full |
| `node dungeon-generator/tests/check-wall-alignment.js [maps]` | Inner wall ends that don't line up with the wall they run straight into on the same grid line (another inner wall or a room's outer wall). All walls are centred on the grid, so every wall end should sit exactly on its line. | A handful out of about 2,000 ends. Short slivers where a curve meets a doorway are tucked in on purpose and count here. |
| `node dungeon-generator/tests/check-dangling-walls.js` | Inner walls that stop in open floor instead of meeting another wall. | 0 or 1 (a straight wall ending against a curve that wraps past it is a known false positive) |
| `node dungeon-generator/tests/check-rivers.js` | Rivers always on, across every arrangement and shape setting: every dry part of every room must be reachable from the entrance, crossing water only at bridges and fords. | `unreachable` is 0 |
| `node dungeon-generator/tests/check-diagonals.js` | Every straight angled wall of every room runs at 45° between whole grid points, so diagonals cross squares corner to corner. | `{}` (no exceptions) |
| `node dungeon-generator/tests/check-clusters.js` | Planned groups: every one of the 14 types gets placed, and private rooms (vaults, cells, closets, sanctums and similar) never open onto rooms outside their own group. | `missing` is empty and `multiEntry` is 0 |
| `node dungeon-generator/tests/check-cluster-variety.js` | Planned-group variety: for each type, about 40 placed groups. It counts distinct floor plans (room roles and shapes) and distinct plans with sizes and furnishings, and lists how often each plan variant was placed. | Every type shows at least 5 floor plans and every listed variant appears |
