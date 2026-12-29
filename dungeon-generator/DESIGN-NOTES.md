# Dungeon Sketcher design notes

Before adding a new shape or generation feature, check how established open-source generators handle it. This file records what was looked at, what was adopted, and the license status. Everything here is a separate implementation of the ideas; no third-party code is copied.

## Sources

| Source | License | What it covers |
| --- | --- | --- |
| [Red Blob Games, "Dyson hatching"](https://www.redblobgames.com/x/1947-dyson-hatching/), after [Watabou's One Page Dungeon](https://watabou.itch.io/one-page-dungeon) | Apache 2.0 (Red Blob code) | Hatching: Poisson-disc points, Voronoi cells, a cluster of parallel strokes per cell |
| [Brogue CE `Architect.c`](https://github.com/tmewett/BrogueCE/blob/release/src/brogue/Architect.c) | AGPL-3.0 | Room designs (cross, symmetrical cross, small, circular, chunky, cavern), door sites, hall attachment, loops |
| [Dungeon Crawl Stone Soup `geoelf_rooms.lua`](https://github.com/crawl/crawl/blob/master/crawl-ref/source/dat/dlua/layout/geoelf_rooms.lua) | GPL (DCSS project) | Square, diamond, cross, triangle, hexagon and octagon rooms; per-shape exit directions; symmetric decorations |
| [NetHack themed rooms](https://nethackwiki.com/wiki/Themed_room) | NetHack General Public License | L, T, S, cross, circular and four-leaf rooms; blocked centres; rooms within rooms |

## Adopted

- **Cross, T and offset-cross rooms** are two overlapping bars, a full-width one and a full-height one. Centred bars make a cross; a bar at an edge makes a T. (Brogue's cross rooms, NetHack's T and cross.)
- **Near-regular octagons** cut each corner back about 0.29 of the shorter side. DCSS cuts at |x| + |y| ≤ 1.4r.
- **Hexagons** take exits only on their flat sides. DCSS restricts each shape to its own exit directions; here `doorOK` enforces it by checking that the wall is straight across most of the square.
- **Blocked centre:** large rotundas sometimes get a sunken pool, with the column ring moved outward and the room number moved above the pool. (Brogue's circular rooms with a hole, NetHack's "blocked center".)
- **Loops by walking distance:** extra links only go between rooms that are three or more rooms apart along existing links. Brogue's `addLoops` only opens a wall where the path distance between its two sides exceeds a threshold.
- **More symmetric shapes:** capsule (a long hall rounded at both ends), rounded rectangle (corners rounded by 1 or 2 squares), diamond (a square turned 45°, its points cut flat one square wide so doors can sit there; DCSS), quatrefoil (a square core with a half-circle lobe on each side; NetHack's four-leaf clover), keyhole (a round chamber with a three-square neck), and solid-centre rooms (a square or round walk around a block of rock, which is hatched solid; extends the blocked-centre idea). Holes are subtracted from the merged floor outline, so walls wrap them in every style. Quatrefoils and keyholes may get a statue or well as a centrepiece.
- **Hewn rooms:** irregular polygons cut from the footprint. Each corner gets its own cut: a 45° angle 1 to 3 squares deep, a whole-square step, or none; at least three corners are cut and not all alike. Every angled wall runs corner to corner through whole grid squares (uneven slopes and half-square cuts looked off and were dropped). Hexagons follow the same rule. Each side keeps straight wall for doors; they mirror in symmetric layouts.
- **Cave rooms** grow from a core circle by adding overlapping lumpy circles, each centred on floor that already exists. This follows Brogue's chunky rooms, which accept a new radius-2 circle only where floor already is. Smooth "mouth" lobes touch each side so halls and doors have a straight face to attach to.
- **Lakes** are lumpy blobs with a shallow rim (Brogue's "wreath"). Brogue keeps a lake only if the level stays connected. Here every lake keeps at least a square of dry floor between it and the walls, so it can never cut a room's doors off from each other.
- **Connectivity check:** in the Scattered arrangement, any room the winding halls could not reach is joined to its nearest connected rooms. If its shape offers no reachable doorway, it falls back to a rectangle.
- **Walls centred on the grid:** every wall sits on its grid line. Outer walls are stroked centred on the merged outline of all floor shapes, computed with the MIT-licensed [polygon-clipping](https://github.com/mfogel/polygon-clipping) library from jsDelivr; without it the page falls back to growing the rock mask, which is slower. Inner walls between rooms are stroked on the line between them, and wall ends meet at the line. All walls go onto one layer before styling, so outlined and stone walls have no seams at joints. (An earlier version drew outer walls just outside the floor so one-square halls kept a full square of floor; lining the offsets up at every junction proved fragile, so this was dropped.)
- **Niche patterns:** about half the rooms that get niches use a pattern: niches symmetric about the centre of one wall, spread evenly with the end gaps about half the middle gaps (1, 2, 1 squares on a six-square wall), or the same pattern repeated on the facing wall. The rest place niches freely.
- **Natural connections:** caves never get built doors between them. Caves that touch merge without a wall, and a hall between two caves is drawn as a rough tunnel. A hall or built room meeting a cave usually gets a plain opening (75% for halls, 50% for rooms), otherwise a door.
- **Door sites** have to be on a straight face. Brogue accepts a door site only when exactly one direction faces into the room, which rules out corners.

## Not yet adopted, worth trying

- **Cellular-automaton caverns:** Brogue's other cave method, for large open caverns.
- **Diamond and triangle rooms** from DCSS, which exit at corners or along flanks.
- **Symmetric decoration sets** from DCSS: rings of 8 pillars, centre features, glass partitions with doors.
- **Rooms within rooms:** NetHack's mausoleum and nesting rooms.
- **Lakes that touch walls, with bridges** placed only where they save a long walk. This needs a connectivity check like Brogue's (`lakeDisruptsPassability`).

## Layout structure: symmetry and loops

| Source | What it says |
| --- | --- |
| [Watabou, One Page Dungeon comments](https://watabou.itch.io/one-page-dungeon/comments?after=236) | Rooms grow recursively. An expanded room usually gets identical wings left and right of its entrance, one child opposite the entrance, or both. Children are occasionally made asymmetric because "perfect symmetry doesn't look good". The result is still a tree, so loops are added afterwards by joining adjacent rooms and adding tunnels. The goal is local symmetry that makes a dungeon look planned. |
| [Boris the Brave, "Dungeon generation in Unexplored"](https://www.boristhebrave.com/2021/04/10/dungeon-generation-in-unexplored/) | Cyclic generation: start with a start, a goal and a big loop between them. The two arcs become two routes, and the cycle type decides how they are used (alternative routes, lock and key, hidden shortcut, hub). Minor cycles add short detours, then dead ends are added. |
| [Boris the Brave, "Lock and key dungeons"](https://www.boristhebrave.com/2021/02/27/lock-and-key-dungeons) | Locks and keys can be anything that blocks or enables progress. Gating one arc of a loop turns a redundant loop into a meaningful choice. |
| [The Alexandrian, "Xandering the dungeon"](https://thealexandrian.net/wordpress/13103/roleplaying-games/xandering-the-dungeon-part-2-xandering-techniques) | Branches still play linearly; loops are what make a dungeon non-linear. Too many loops make choices meaningless. |

Built:

- **Symmetry** (Asymmetric / Partly symmetric / Symmetric). There is a centre axis. Spine rooms sit on it with shapes made symmetric about their own centre line. Wing rooms come in mirrored pairs, with mirrored shapes, halls and door types; the right-hand room is grown and its reflection added. Extra links, carved halls, niches, furnishings and lakes are mirrored too. Partly symmetric mirrors a core of 40-60% of the rooms (planned groups and the main loop are sized to fit it), then grows the rest freely as a wing off one side or end of the core, so the map reads as a formal mirrored block plus an irregular extension. On test maps, about 50% of rooms are mirrored or on the axis in Partly symmetric maps (33% to 58% per map), against about 98% for Symmetric. Floor symmetry is about 0.97 for Symmetric, about 0.65 for Partly symmetric and about 0.53 for Asymmetric.
- **Looping and mixed paths.** One arc of rooms grows from the entrance; a second arc bows out the other way and then heads back toward the first, and the loop closes as soon as one of its rooms can link straight to a room on the first arc (a door in a shared wall, or a short straight hall). If no room manages that, any already-touching pair across the two arcs is linked; only then is a goal room placed and joined by dug halls. Minor loops are short detours of one or two rooms that rejoin the arc further on. The main loop is gated as before: lock and key, secret door, or two open routes. **Mixed** builds one small loop near the entrance (arcs of up to 3 rooms, at most one minor loop) and grows the rest as branches. On test maps, dug loop halls dropped to about a third of the earlier count.
- **Optional links never wander.** Detours and extra links are skipped when their carved hall would be longer than about twice the gap between the rooms. Carving avoids running alongside an existing hall without joining it.
- **Connectivity repair runs for every arrangement:** any room the entrance can't reach is joined to its nearest connected rooms, or made rectangular and retried.

## Dyson Logos influence (researched)

Sources: his [ENWorld tutorial](https://www.enworld.org/threads/old-fashioned-hand-drawn-maps-with-tutorial.332594/post-6058522), [Beyond Fomalhaut's analysis of The Winter Tombs](https://beyondfomalhaut.blogspot.com/2020/05/blog-anatomy-of-dungeon-map.html), and his [map copyright page](https://dysonlogos.blog/about/copyright/). His licence covers his maps, not his style; we borrow conventions only, copy no map, and don't use his name in the tool.

Built:
- **Ink & graph preset:** heavy ink walls (his second, thickening pass), pen hatching (short groups of strokes, each slightly shortened and off-angle, neighbours at contrasting angles), blue graph-paper grid, bare white paper beyond the hatching, no shadows, and grit (dots and small stones) on cave floors.
- **Entrances:** one to three ("a good dungeon has at LEAST two entrances"). Extra entrances are a passage from an outer room straight off the map edge (a cave mouth for caves), kept apart and on different sides, or else a stair up in a room far from the first entrance.

- **Rivers (Winter Tombs' barriers):** a meandering band of water across the whole map, through rooms, halls and rock (a hatched channel), flowing off both edges. Crossings go only where they join parts the river has cut off, so the river works as a barrier: a bridge in built rooms and halls, a ford of stepping stones in caves and tunnels. Every dry part of every room must stay reachable or the river is tried elsewhere (up to 14 times, so "Always" occasionally gives none). In symmetric maps the meander and its crossings are mirrored. Doors that would open straight into the water are removed, and room numbers and furnishings keep to dry floor.

- **Elevation within a level:** raised daises against a doorless, nicheless wall of built rooms (one or two squares deep, half the wall wide, with step lines along the front), or filling the curved end of an apse; ledges across larger caves (a firm line with tick marks on the low side and a flight of carved steps through it); and short flights of steps partway along straight halls. Every flight is drawn as a wedge narrowing toward its low end; only stairs that leave the level carry an arrow (toward the wall, the way off the map). None change where you can walk. They stay clear of stairs, furnishings, water and room numbers, and are mirrored in symmetric maps. The Elevation setting (None, Some, Lots) defaults to Some.

Not built: passages that run over or under each other (needs layout support for crossing halls that don't connect), and a side-view inset.

## Planned groups (smart clusters)

### Research

| Source | What we take |
| --- | --- |
| [Brogue: Brian Walker's level-design talk (notes)](https://github.com/mebusy/notes/blob/master/dev_notes/pcg_brogue.md) | "Machines" are themed groups that claim an area with a **single chokepoint**; features inside are placed by relation (near, far, in the doorway, in the wall), not by coordinates. Reward rooms sit behind key-guarded doors. Specs stay minimal. |
| [Edgar (Nepožitek): level graph plus room templates](https://ondrejnepozitek.github.io/Edgar-DotNet/docs/introduction) | A group is a **small graph of roles**; each role has its own pool of room shapes with fixed door positions; corridors are rooms with two doors. Keep groups small. |
| Zoned floor-plan methods ([Cambridge 2025](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/17830B95C3A0B8120CE87C6F8610AA66/S0890060425000022a.pdf/automated-generation-of-circulations-within-a-floorplan.pdf), [Lopes et al.](https://graphics.tudelft.nl/~rafa/myPapers/bidarra.GAMEON10.pdf), from search summaries; the papers would not load) | **Public rooms first, private rooms attached behind them**; private rooms are never a thoroughfare; circulation (halls) connects zones. |
| Real architecture | Cloister and courtyard, basilica (narthex, nave, aisles, apse), cellblock, crypt with loculi, barracks, gatehouse, keep, temple with sanctum, bathhouse, library stacks, vault with antechamber. |

### Model

A **stamp** is a small group of rooms in local coordinates: the entry is at local (0, 0) and the group grows "up" (away from where it is entered). Each room has a **role**. Internal links are shared-wall doors, short halls or spine corridors, with a set door type (archway, locked, portcullis). Stamps are random within their rules (sizes, counts, optional parts, shape choices), and most have a symmetric version.

**Placement** reuses the growth engine: pick a parent room and side (and a connecting hall in the hall arrangements), then rotate and mirror the stamp so its entry meets that door. The group is placed only if every room and hall fits; otherwise it tries again or falls back to a single room. The group is entered through **one door** (Brogue's chokepoint), and private roles (vault, closet, cell, sanctum) only open inward. In symmetric layouts, groups sit on the axis (symmetric stamps) or in mirrored pairs.

**Roles drive furnishing:** altar, sarcophagus, bed, shelf, basin, chest, table, plus the existing columns, daises and niches. Rooms in a group skip random lakes and random clutter.

### Types (14)

Each type picks one of several plans, then varies sizes, shapes, door types and furnishings within it, so the same type rarely reads the same way twice. The plan rules keep each design logical: public rooms in front, private rooms behind, and one way in.

1. **Gallery:** a long hall (straight or with cut corners) lined with side rooms.
   - Side rooms: cells with beds, statue alcoves, small shrines, or a mix.
   - Arrangement: both sides, one side, staggered, or spaced with solid wall between.
   - Columns: none, a double row, or engaged columns down the walls.
   - Far end: nothing, a shrine, an apse, or a statue on the hall's axis.
2. **Cell block:** a one-square corridor with cells along it.
   - Corridor: straight, bent at the far end, or splitting into a T.
   - The warden's room sits at the end or beside the way in. When the warden is by the entrance, the far end may hold an interrogation room or a locked oubliette.
   - Prison cells have barred or locked doors; a cloister's cells have plain doors.
3. **Temple (processional):** built from interchangeable parts so no two read alike.
   - Approach: a plain antechamber, a short passage, an antechamber flanked by two vestries, two antechambers in a row, or a forecourt with statues or braziers.
   - Great hall: rectangular, octagonal, cross-shaped or hewn, with two or four column rows, a ring of columns, lines of statues or braziers, or nothing.
   - Holy end: a sanctum (round, apse, square, octagonal or four-lobed), a cross plan with transept chapels, three chapels side by side, a sealed reliquary behind the sanctum (secret or locked), or no sanctum at all, where the hall ends in a dais.
   - Centrepiece: an altar, a statue, a font, or an altar flanked by braziers.
4. **Hub and chapels:** a round, octagonal or four-lobed hub.
   - At its heart: a pool, a statue, a font, a ring of braziers, a ring of columns, or a well.
   - Plan: chapels left, ahead and right; a pair either side; one deep chapel ahead with a reliquary or vault behind it; or small statue alcoves all round.
   - Chapels sit on short halls or against the hub, square or apsed, each with its own altar, statue, font or braziers.
5. **Courtyard:** a gate room, then an open court.
   - The court holds a cloister walk of columns, a pool, a well, a statue, or nothing.
   - Ranges of rooms: on three sides, the two long sides, all round (with guard rooms either side of the gate), only the far side, or one side.
   - Far range: a row of rooms, one long hall (often a refectory), or a chapel between two rooms.
   - The ranges are living rooms, monks' cells or storerooms.
6. **Suite:** private rooms.
   - Plans: a chamber with closets and perhaps a bedchamber behind; an antechamber first; a chain (chamber, bedchamber, closet); or wings with bedchambers or a study either side.
   - The chamber may have cut corners. It holds a table; bedchambers hold a bed and chest.
7. **Vault:** treasure behind locks.
   - Plans: an antechamber and a vault, sometimes with an inner vault; a strongroom hall with locked vaults off both sides; a guard post with a short passage to the vault; or a narrow passage that may turn, ending at a locked vault with a secret one behind.
8. **Crypt:**
   - Plans: a long hall with deep loculi and ossuaries; a narrow loculi gallery leading to a tomb; twin burial halls with a shared tomb across their far ends; or a round, octagonal or apsed tomb with ossuaries either side.
   - A tomb holds one great sarcophagus with braziers.
9. **Barracks:**
   - Plans: a long dormitory with the officer beyond and armouries off the side; a mess hall with dormitories either side and an officer or armoury behind; or a corridor of small bunkrooms ending in the mess.
   - Mess halls have long tables with benches.
10. **Gatehouse:**
    - Plans: a passage flanked by guard rooms (whole, or a guard room and an armoury each side); a passage between eight-sided towers; a barbican forecourt in front of the passage; or a double gate with a narrow killing yard between two portcullises.
    - The yard beyond may have a well.
11. **Basilica:** a narthex, then a nave with two or four rows of columns, then an apse or square chancel. Optional transept arms, towers beside the narthex, and side chapels.
12. **Bathhouse:**
    - Plans: one great bath with statue alcoves; a sequence (changing room, then the bath, then a hot room that may be round); a round pool hall with a ring of columns and alcoves; or twin baths behind a changing room, sharing a hot room at the back.
    - Hot rooms hold a plunge pool and braziers; changing rooms have lockers.
13. **Library:**
    - Plans: a reading room in front of the stacks with a study behind; a reading room between two wings of stacks; a scriptorium of writing desks with a locked archive (and perhaps stacks) behind; or a long reading gallery lined with study carrels, the stacks at the end.
    - Stacks are shelved in rows across, long aisles, or around the walls.
14. **Keep:** the core is a great hall, often with a throne (flanked by braziers) on a dais, and columns in rows, a ring, or none.
    - Plans: a ring walk all round the keep, with the door ahead, behind or to the side, and towers on its sides, at its back corners or behind; a hall keep with an entrance room, the lord's rooms in the back corners and side chapels; or a tower keep in a walled bailey with a gate, yard and corner towers.

**Setting:** Planned groups (0–100%, default 35%) sets how often growth places a group instead of a single room. The line under the map counts groups.

### Built (notes)

- Stamps live in `CLUSTERS` (global); placement (`planCluster`, `resolvePlan`, `commitCluster`, `tryCluster`, `tryClusterSym`) sits next to the growth code. Groups are tried from ordinary growth at a rate set by the slider, in every arrangement except Scattered, and in branching, looping and mixed paths (after the loop is built).
- Private roles (`PRIVATE_ROLES`) are never parents for further growth, extra links or extra entrances, so a vault, cell or sanctum only opens within its group. The checks confirm this on 72 maps.
- Crypt loculi are carved when the crypt is placed, and the crypt keeps a square of clearance so they fit. Later doorways keep clear of existing niches.
- Small group rooms get real doors, not archways, so two openings never sit side by side.
- Each stamp reports its plan (`variant`) in `map.clusters`, and `tests/check-cluster-variety.js` counts distinct floor plans and confirms every plan of every type gets placed.
- A doorway (including a loop corridor's) never lands on a wall between two of a room's niches, where it would leave stubs of niche wall.
- New furnishings for the new roles: a throne, long mess tables (chairs scale with table length), writing desks, wall shelving, lockers, a great sarcophagus, a hot plunge pool.
- Rivers may not swallow a room: each room keeps at least 40% of its floor dry.
- Room numbers in altar and treasure rooms sit toward the entrance, leaving the far end for the altar or chests.

## Level changes within rooms (all four phases built)

### Research

| Source | What we take |
| --- | --- |
| Architectural plan convention ([Board & Vellum: line types](https://www.boardandvellum.com/?p=21968), [Studio Matrx: the cut plane](https://www.studiomatrx.org/students/drawing-fundamentals/what-is-a-floor-plan-cut-plane), [Graphisoft forum: overhead floors](https://community.graphisoft.com/t5/Modeling/Display-of-floors-overhead/m-p/298980)) | A plan is a slice at about chest height. Anything **above the slice is drawn dashed** (short dashes just overhead, longer dashes for things much higher). Solid means at or below the floor you stand on. This is how we show balconies, galleries and catwalks: their edge is dashed, and the floor beneath stays walkable. |
| Classic TSR mapping ([Dungeon Geomorphs](https://ia601004.us.archive.org/2/items/tsr09048dungeongeomorphs/tsr09048%20-%20Dungeon%20Geomorphs.pdf), [Page by Page: the DMG](https://www.paperspencils.com/page-by-page-gary-gygaxs-dmg-part-11/), [classic dungeon map symbols](https://markgosbell.itch.io/classic-dungeon-map-symbols)) | Pits, trap doors, sloping passages and balconies have their own symbols, used sparingly. The DMG itself asks how to show "a balcony 7 ft off the ground". |
| The Alexandrian ([Better Dungeon Maps: stairs](https://thealexandrian.net/wordpress/4826/roleplaying-games/better-dungeon-maps-part-2-stairs), [ceilings](https://thealexandrian.net/wordpress/4997/roleplaying-games/better-dungeon-maps-4-ceilings), [pits and chimneys](https://thealexandrian.net/wordpress/5011/roleplaying-games/better-dungeon-maps-5-pits-and-chimneys), [level connections](https://thealexandrian.net/wordpress/13141/roleplaying-games/xandering-the-dungeon-addendum-dungeon-level-connections)) | Show which way stairs go. Mark heights on cave maps with spot numbers. Large vertical chambers make good hubs, with ways in at several heights. Pits and chimneys are level connections too. |
| Dyson Logos (see above) | Ledges are a firm line with ticks on the low side; daises have step lines along the front. We keep these for every rise or drop within a level. |
| VTT tools ([Dungeondraft level settings](https://dungeondraft-encyclopaedia.gitbook.io/guide/all-the-tools/settings-tab/level-settings), [Dungeon Alchemist: multi-level request](https://dungeonalchemist.upvoty.com/b/feature-requests/multi-level-support)) | Separate whole floors are drawn as separate maps (Dungeondraft shows one level over a faint reference level). That is a different feature from level changes inside one map; out of scope here. |

### Drawing rules (one language for every height change)

- **A rise or drop within the floor** (sunken area, terrace, ledge): a firm line along the top, then the face below it as a row of hachures, after [hachure maps](https://en.wikipedia.org/wiki/Hachure_map): short strokes along the steepest slope, close together and even because the drop is sheer, over a faint shade. The face is about a quarter square for a 5 ft rise and a third for a cave ledge.
- **Something overhead** (balcony, gallery, catwalk, bridge above): a dashed outline, with its supports (columns, brackets) drawn solid where they reach the floor. The floor beneath is drawn as normal and may get a faint soft shadow under the edge.
- **A void** (chasm, open pit, shaft): a ragged firm rim; inside it the rock walls are lit at the rim and fall away into dark, with hachures running from the rim down into the depths and fading as they go.
- **Every flight** is a wedge narrowing toward its low end. Only level exits carry an arrow. Ramps and sloped passages use a long thin chevron pointing down the slope.
- **Optional spot heights**: small "+10" or "−5" labels on raised and sunken areas (a Look checkbox, off by default).

### Features

| # | Feature | What it looks like | Where it goes | Changes where you can walk? | Size |
| --- | --- | --- | --- | --- | --- |
| 1 | **Raised platforms** | A dais away from the wall: an island stage with steps on one or more sides; a stepped platform under a throne or altar | Great halls, keeps, temples, hubs, large plain rooms | No | S |
| 2 | **Sunken areas** | A lowered floor inside a room, ticked edge, steps down: a sunken pool surround, a ritual circle, a sunken arena or cistern floor | Baths, hubs, courts, round rooms, caves | No | S |
| 3 | **Terraces and tiers** | Two or three parallel rises across a room (an amphitheatre or a stepped hall) | Long rooms, temples, large caves | No | S |
| 4 | **Ramps and sloped passages** | A chevron along a hall run instead of steps | Halls (the Elevation setting chooses steps or ramps) | No | S |
| 5 | **Pits and chimneys** | A pit is a void square with a rough edge; a chimney (a shaft up) is a dashed circle. Both are level exits, like stairs | Rooms and dead-end halls; caves get natural sinkholes | No (they lead off the map) | S |
| 6 | **Balconies and galleries** | A dashed band one or two squares deep along one, two or three walls of a tall room, reached by a flight inside the room; columns where the gallery is held up | Basilica naves (aisle galleries), libraries (an upper gallery of shelves), keeps (a minstrels' gallery), courtyards (an upper walk), temples, large caves (a natural shelf) | No, the floor under it stays walkable | M |
| 7 | **Chasms and bridges** | A void cutting through a room or cave, crossed by a bridge or a narrow natural span; sometimes a walkway along the chasm edge | Large caves and big built halls | **Yes**: only the walkway and both sides are floor | M |
| 8 | **Walkways in sunken or flooded halls** | A raised walk along the walls of a flooded cistern or sunken hall, with a bridge across | Water rooms, the river | **Yes** (water below the walk) | M |
| 9 | **Upper-level links** | A door on a balcony into a neighbouring room, or a catwalk crossing a hall from gallery to gallery | Rooms with galleries | **Yes**: a second route at a different height | L |

### How it fits the generator

- **Decorative heights (1-6)** extend `addElevation`, seeded separately so the layout never changes. Each feature is a polygon plus a height (`z`, in steps of about 5 ft), its edge lines, and its access (steps or a ramp). Placement keeps clear of doors, niches, stairs, water, furnishings and room numbers, and is mirrored in symmetric maps, as daises and ledges are now. Furnishing runs after it, so tables and altars can sit on a platform but not across its edge.
- **Groups pick their own heights**: a basilica can get aisle galleries, a library a shelved upper gallery, a keep a minstrels' gallery and a throne platform, a bath a sunken pool, a hub a sunken centre, a temple a raised sanctum, a crypt a raised tomb, a gatehouse a walk above the passage (dashed, with murder holes).
- **Voids (7, 8)** reuse the river machinery: a void mask beside the water mask, crossings placed only where a side would otherwise be cut off, and the same union-find check that every dry part of every room stays reachable.
- **Upper links (9)** need the room graph to know about heights: a balcony becomes a node reached by its stair, and an upper door joins balconies, not floors. The reachability test learns the same rule.
- **Settings**: the existing Elevation setting (None, Some, Lots) scales features 1-6; a new Chasms setting (None, Some, Always) like River; galleries follow Elevation and planned groups; spot heights are a Look checkbox.
- **Shadows**: raised platforms cast a short soft shadow on the lower floor; balconies cast a faint shadow under their dashed edge; voids are dark.
- **Tests**: a new `check-levels.js`. Every raised or sunken area and every gallery has a way up; nothing overlaps a door, niche, stair or another feature; features stay clear of room numbers; symmetric maps stay symmetric. `check-rivers.js` extends to chasms: 0 unreachable.

### Scope and order

1. **Phase 1: heights on the floor** (features 1-5). Small. Mostly new shapes for the dais and ledge code we have, plus the pit, chimney and ramp symbols and spot heights.
2. **Phase 2: galleries** (feature 6). Medium. A new overhead drawing layer (dashed), a stair inside the room, supports, and group hooks.
3. **Phase 3: chasms and walkways** (features 7, 8). Medium. Reuses river crossings and their checks.
4. **Phase 4: upper-level links** (feature 9). Large, and optional: it changes the room graph and every reachability check. Recommended only after 1-3 are settled.

### Built (phases 1 and 2)

- **All in `addElevation`**, seeded separately, so the Elevation setting never changes the layout. Lots doubles each chance. One height per room (pits and chimneys aside), and every shape keeps clear of doorways, niches, stairs, water, furnishings and the room number.
- **Raised platforms**: rectangular ones in the middle of plain rooms 5 squares or more across (a square of floor left all round), with step lines on every side or on the sides facing doors; round ones in round rooms, and under the statue, font, braziers or well at the heart of a hub, with steps in rings all round.
- **Sunken floors**: an inset rectangle or circle drawn as a closed ledge (ticks inward, a faint shade inside) with a square-wide flight cut through the side nearest a door. Plain rooms, and courts and hubs with nothing at their centre.
- **Terraces**: one or two rises across plain rooms 6 or more squares long, on grid lines, rising away from the room's doors, each with a flight through its middle.
- **Ramps**: about a third of the flights placed in halls become sloped passages (three chevrons pointing down the slope).
- **Pits and chimneys**: rare (2.5% per kind per room, 5% on Lots), on a square with floor all round it, well clear of doors. A pit is dark with a rough rim (round in caves); a chimney is a dashed circle with a cross.
- **Galleries**: one or two squares deep along chosen walls, drawn as the room's floor in shade with a dashed edge. Basilica naves get galleries over both aisles (the nave's column rows sit on the edge and hold them up); great halls a minstrels' gallery over the way in; library stacks a gallery round three or four walls; cloistered courts an upper walk over the cloister; large plain rooms (6 or more squares) one wall, two facing walls or three. Galleries without columns under them get columns on the edge every two squares. Every gallery has a two-square flight rising to its edge; symmetric rooms get a matching flight on each side.
- **Drawing order**: heights on the floor first (platforms, rises, pits, the gallery shade), then furnishings, then anything overhead (gallery edges and chimneys, dashed), then height labels.
- **Height labels**: a Look checkbox (off by default) prints "+5 ft", "+10 ft", "+15 ft" or "−5 ft" on raised and sunken areas, terrace tiers and galleries, placed clear of edges, furnishings and room numbers.
- **Checks**: `tests/check-levels.js` (120 maps): every gallery has a flight; no edge crosses a doorway, a room number or a furnishing; pits keep clear of doors; symmetric maps match side for side; every map renders with labels on.

### Built (phase 3: chasms and flooded halls)

- **`addVoids`** runs after the river and before furnishing, seeded separately. It marks `map.void` (1 impassable, 2 a span) and lists `map.voids` with each one's room, kind, drawn outline and spans. The placement helpers (`wetAt`, `wetNear`) count voids as water, so stairs, furnishings, lakes, heights and room numbers keep off them without further changes.
- **Chasms**: a ragged band two or so squares wide crossing one plain room or cave the short way, at most 30% of its floor, never within reach of a doorway. About half are tried as an **open gap**, for a choice between crossing and going round: wider (10 to 15 ft at the narrowest, the width printed there), with no bridge, kept only if walking round from one side to the other takes 10 squares or more and at least four times the jump. If the far side has no way in of its own, a door (or archway, or now and then a secret door) is opened from it into a neighbouring room or hall to make the way round, again only if that way is long enough. Every dry square must stay reachable from the entrance. Otherwise one crossing goes near the middle (on the axis in symmetric rooms): a wooden or a stone bridge in built rooms, a natural rock span in caves. Drawn dark, with a firm ragged rim and short light strokes down the cliff. The Chasms setting (None, Sometimes, Always) defaults to Sometimes: about 40% of maps get one; Always gives one or two.
- **Flooded halls**: a rectangular room under water with a walkway a square wide round its walls, often with a causeway across the long way (on the axis in symmetric rooms). Their number follows the Water slider.
- **Rules every try must pass**: the room's dry floor and spans stay in one piece; every doorway opens onto dry floor; the first room, rooms with stairs off the level, group rooms and mirrored pairs are left alone; rooms the river already crosses are skipped. A try that fails is dropped.
- **Drawing**: voids are clipped to their room's own outline, so walls trim them; spans share one drawing routine with river bridges and fords.
- **Checks**: `check-levels.js` adds, for every void, that the dry floor is one piece, no doorway opens onto it, every chasm has a crossing, nothing stands in it, and symmetric maps keep voids on the axis; `check-layouts.js` and `check-rivers.js` treat void squares as impassable.

### Built (phase 4: routes at gallery height)

- **Upper chambers**: a door in a wall a gallery runs along may open at gallery height into a small room (30 squares or less) whose only door it is. That room then stands 15 ft up and is reached only by climbing to the gallery (`room.upper`, `door.upper`). It is never the first room, a cave, a room with a chasm or flood, or a room with stairs off the level. Its "+15 ft" is always printed, whatever the Height labels setting, because the route depends on it. In symmetric plans the matching door on the other side must qualify too, or neither is made.
- **Catwalks**: where a room has galleries on two facing walls, an overhead walk a square wide may cross between them (dashed and shaded like the galleries), kept off the room number; on the axis in symmetric rooms.
- **Why this keeps every room reachable**: an upper chamber already hung off the gallery room by that one door, so no route is lost; the change is that the way in now runs up the gallery's flight. Catwalks add a second way across a room at height without touching the floor routes.
- **Checks**: `check-levels.js` confirms each upper chamber has exactly one door, marked as at gallery height, in a wall its gallery runs along, with a flight up to that gallery; each catwalk ends on its room's gallery edges; and symmetric maps match side for side.

### Crossings

Rivers and chasms are crossed only where the map needs it, so open water and open gaps are choices: cross here (swim, jump, climb) or go round to a crossing or another door. A river gets a crossing only where it cuts parts of the dungeon off from each other, so the stretches it crosses elsewhere are left open; a chasm left as an open gap always has a long way round (see Chasms). Four kinds:

- **Wooden bridge** (built rooms and halls): planks across, rails along both sides.
- **Stone bridge** (built rooms and halls): a paved deck between stone parapet walls, with posts at the ends of each parapet and midway on a long one.
- **Natural span** (caverns, over a river or a chasm): rock floor between two ragged edges.
- **Ford** (caverns, rivers only): stepping stones.

Built crossings are wooden or stone at even odds, cavern rivers a ford or a span; in symmetric maps a mirrored crossing takes the same kind.

### Water and gaps that need no crossing

- **Streams**: about three maps in ten with a river get a stream instead: in from one edge of the map and ending partway across in a sinkhole pool (a dark swallow-hole ringed by ripples), so it cuts nothing off and is crossed only where it happens to. Decided once per map, so retries cannot drift toward streams.
- **Rifts**: about a fifth of chasms are rifts, a crack in from one wall that narrows to nothing partway across the room. The room stays in one piece round the tip, so a rift has no bridge.
- **Scraps of bank**: where a river cuts a small doorless corner off a room or hall (at most a fifth of it, or three squares), that corner is left as dry bank across the water, reached by wading or a jump; no bridge is built for it. These squares are listed in `map.river.banks` and the reachability checks skip them.
- **No walls in the water**: where a river runs through a room or hall it has broken the walls there. The wall layer is cut away inside the water near room and hall squares (the river outline drawn 0.06 square inside the banks), so no wall stands in the water while the banks through the rock keep their width.
- **Checks**: `check-rivers.js` now requires every dry square of every room to be reached (except listed banks), and reports streams and banks; `check-levels.js` requires a rift to leave its room in one piece.

## Print polish and adventure structure (built)

Chosen for print first, with the data kept structured for a tabletop (VTT) export later.

- **Map furniture**: a title cartouche (name, level, room count, "one square is 5 feet", a double rule); below the map a scale bar in 10 ft segments, a compass rose, and a key to only the symbols this map uses, drawn with the map's own symbol code and wrapped to the map's width (`legendFor`, `mapFrame`). Look option: Scale, compass and key (off by default; it also brings the title's subtitle and rule). Zone names, zone tint, level links (the L2·7 tags) and height labels are each a Look option, all off by default, so a plain map is the default and the annotations are opt-in.
- **Doors** (`dressDoors`): double doors between large rooms and into grand halls; one-way doors (a door with an arrow, a door barred from one side, a secret door that opens from one side). One-way doors and drops are placed only where `walkMap`, a walk that honours them, still reaches every dry square from the entrance and the entrance from every dry square. Layout setting: One-way doors (None, Some, Lots).
- **Drops** (`addDrops`): a ledge across a straight hall, 5 to 15 ft, jumped down but never climbed; drawn as a rise with no steps, its depth printed on the low side.
- **One height per place** (`heightModel`, `settleHeights`, `fixHeights`). Squares joined on the flat (a doorway, an opening, a collapsed wall, open cave, a room's floor) stand at one height. A flight or ramp in a passage, a cliff or terrace rise across a room (each square is on its high or low side), a raised landing, a flight just inside a doorway, and a drop each put one side above the other, by any amount. So the squares joined on the flat are grouped, and each rise is an arrow from the lower group to the higher. The heights agree when no rise has both sides in one group and no ring of rises only ever climbs (strong components of the arrows). The case that breaks it: a corridor with a flight at each end and a room opening onto the stretch between them, while that room also opens at the foot of the flights.
  - **Mended, not taken away.** A rise that clashes gets a counter-rise on the way round: the walk on the flat from its high side back to its low side is found, and on it, in this order of preference and well away from the rise itself, goes a *raised landing* inside a doorway into a lower room (the door opens onto a walk one square deep and two long along the wall, a rise with ticks toward the room, and a flight runs down from its end along the wall), a *flight just inside the doorway* (one square, falling into the room or down to the door), or a *flight in a straight stretch of passage* falling the other way, so the loop climbs once and comes down once. Up to four, for places reached round several loops. In a mirrored map each comes with its mirror; landings only where they can be mirrored.
  - **Then moved.** A flight in a passage that can't be mended moves to the nearest straight stretch (within ten squares, four from any other flight) where it fits, facing whichever way works; a mirrored pair moves as a pair.
  - **Then dropped**, if neither works (mostly cliffs in caves open on both sides, where no landing or flight can go).
  - Every rise is tested as it is placed (a cave cliff, a room's terraces, a flight in a passage, which first tries facing the other way, the flight down to a tomb, a waterfall). `fixHeights` then runs after ruin and drops and again after the theme works, in the order rises across rooms, flights, the tomb approach, collapsed walls, drops. A feature, its mirror and its counter-rises (`hgrp`) stand, move or go together. If a collapsed wall goes, the drops are tested for both-way reachability again. An upper chamber is a dead end off its gallery, so it never clashes. Before: 116 clashing rises in 132 maps. Now none, with as many flights and ramps as before (1.33 and 0.76 a map), terraces a touch more, and 0.18 landings and 0.11 doorway flights a map doing the mending.
- **Flights keep clear of things** (`footBox`, `squareTaken`). Every flight and stair takes its whole square (a flight of several squares, each of them), and nothing on the floor may overlap one: furniture, a rug or carpet, a set piece, a statue or column, clutter, or a rise's edge. Before this, the checks sampled a few points in a square (a chest at the foot of a bed, or the end of a bed poking out from under a gallery, fell between them), let the servants' stair stand on a rug, and took a flight's recorded corner for its middle (so wall lights, and bones and dung along a lair's trail, landed on steps). Now each test is footprint against square, with turned pieces boxed as turned. A pilaster is never set into the wall beside a stair, nor copied there in a mirrored room. Whatever a room's own furnishing put on a stair square (a shrine's statue, a reliquary's plinth, an ossuary's heap) is taken away at the end of furnishing. A mirrored rise (a sunken floor, a dais, a terrace) whose copy would cross a stair in the twin room is not placed at all, and a room's terraces are placed all together or not at all. Over 330 maps, no overlaps.
- **Ladders up to galleries**. A gallery can be reached by a ladder instead of a two-square flight: one square against the gallery's edge, leaning up to it. A room takes a ladder by chance (a library's stacks half the time, a fortress wall walk about a third, other galleries a quarter), and always when no flight fits. A ladder may rest on a rug or carpet, but never on furniture, in water, by a door or on the room number. An axis room takes its ladders in mirrored pairs. A gallery's ladder is part of the layout: it is drawn when furnishings are hidden, drawn more firmly than a ladder fixed to a wall, and named in the key. On the sample maps about a third of galleries use a ladder.
- **A landing's end is not a cut flight**. A landing's edge stops where its flight leaves, with a gap of no width there. The ledge drawing used to draw a flight cut through every gap, so at a landing it collapsed to a stray line a square long into the room (into a sunken floor beside the landing, it looked like a crack across the pit). A cut flight is now drawn only through a gap that has width; the landing's flight is drawn on its own square.
- **The flight up a stair passage**. A stairway way in ends in a flight up out of the level. It was placed by its square's corner, but a flight is placed by the middle of its top square, so it was drawn half a square off: across the passage's wall, half in the rock. It now sits in the passage and stops one square short of the map edge, leaving that bare square for the arrow on (which no longer lies across the treads). A drop in a passage now also keeps three squares from any flight, as it already did from steps and ramps, so a passage no longer drops just below the flight up. `check-step-clearance.js` counts any flight placed off its square or over rock (`offFloor`); the old placement gave 35 in 132 maps.
- **Reading a gallery room**. Three changes so a gallery room says what is up and what is down. A catwalk is never laid over (or hard by) the gallery's flight or ladder, which it used to hide. The columns holding a gallery up are laid out as one set: equal bays along each edge, set out to miss doorways and furniture, and a column stands only where its mirror along the same edge and the same spot on every edge running the same way, as long, are clear too (they used to drop out one by one wherever a bookcase stood, leaving one here and two there). Where nothing fits so, the gallery has no columns. And a door in a wall a gallery, catwalk or wall walk runs along, which opens beneath it, has its half on the gallery side drawn dashed, as everything under an overhead walk is; the key names it. An upper chamber's door, which opens onto the gallery, stays solid (its room is marked +15 ft). `check-levels.js` counts a catwalk over a way up as `catwalkBad`.
- **Above and below a gallery**. A gallery or catwalk is seen from above, so it is drawn over what is beneath it: first everything on the floor below (the stacks running under it, a rug, a table), then the walkway itself, a wash of floor colour that fades what is below and its shade, then what stands up on the walkway and the columns that hold it up, crisp over the wash. Galleries now carry things of their own (`onGallery`): a library's is lined with bookcases along its walls (three times in four), a minstrels' gallery has stools for the players. Each keeps to squares with nothing below it, clear of doorways and of the corners where two galleries meet. The key's entry reads "Gallery above: what is beneath it shows faded, what stands on it is drawn over it".
- **Statues face into the room**. Statues, gargoyles, suits of armour and busts on plinths look into the room, never into a wall, rock or the thin wall of an adjoining room. Door guardians stand either side of the doorway facing each other across it; one whose partner was cleared away faces into the room. A last pass (`faceIntoRooms`, after every feature is placed) turns any other figure whose face is against a wall: about, back to the wall, if the floor runs that way, else to the side with more floor. `tests/check-figures.js` holds it to this.
- **Figures in corners**. A figure in a corner faces away from one wall, away from the other, or (half the time) away from both: back in the corner, looking out along the diagonal (`f.turn`), across the corner of a square plinth. The way is chosen once for a room, so a pair in two corners matches and mirrored rooms do too. Figures in a rank keep the rank's facing, and door guardians keep to their doorway.
- **Round plinths**. About a third of rooms have round plinths, a drum with a ring for its edge, in place of square ones (`f.round`): every statue, gargoyle and urn on a plinth in the room alike. Suits of armour keep their square stands.
- **Seeds**. The New button (and each opening of the page) makes a seed from the moment it was made and fresh randomness: `YYMMDD-HHMMSS-` in local time, then six characters drawn from the browser's cryptographic source (`crypto.getRandomValues`; `Math.random` only where that is missing) out of 32 letters and digits with no i, l, o or u. It used to be two of 18 fixed words and a number, and the page always opened on the same seed, so the same names and the same first map kept coming round. A seed is still only a name: the map is built by hashing the whole string, so any seed typed in (the old word seeds too) rebuilds the same map. Ten thousand made in one second came out all different.
- **Room numbers off**. The Room numbers checkbox (Look) hides the numbers on the map. The zone list in the key then leaves out its room ranges as well, since they would point to numbers that are not on the map.
- **Ruin** (`addRuin`, slider, default 25%) means fallen walls. A wall between two rooms (or a room and a hall) collapses into a ragged gap a square or two wide, a new way through (a `breach` door, open like an archway): broken stubs at both ends and long pieces of the wall lying tumbled either side, drawn in the map's own wall style (stone pieces show their joints). Never into private rooms, upper chambers or rooms with a chasm or flood, never at a corner or by a doorway, and five squares or more apart. Never within four squares of a doorway between the same two places either: a hole beside the door into the same stretch of passage is no new way through. (The broken mouth of a robbers' tunnel, a way in from outside, is its own thing and exempt.) Passages choke with their fallen walls (dig through or go round), placed only where both-way reachability holds (`map.blocked`). Loose stones are no longer scattered about the floors (ossuaries keep their heaps of bones).
- **Zones** (`addZones`): rooms dealt into 2 to 4 areas by depth from the entrance, a planned group kept whole, sizes even. Each is named from what it holds and its state (The Drowned Crypts, The Forgotten Library) with a tier; names sit in clear rock beside their own rooms (left off the map where there is no room, always in the key with their room numbers). Look options: Zone names, Zone tint.
- **Levels** (Layout: Level 1 to 5): deeper levels derive their seed from the dungeon's, so a level is always the same. Stairs down lead to room 1 of the next level, whose stairs up return to the room they came from; pits land in a room below; shafts rise to a room above (the surface from Level 1). Tagged "L2·7" (Level 2, room 7) on the map and in the key. Neighbouring levels are generated to number the links (`levelInfo`, cached).
- **Hand edits**: click a door on the map to cycle its type; edits are kept per layout.
- **Light** (`addLights`): torch sconces on the walls of some built rooms, and `map.lights` listing sconces and braziers with a bright-light radius, for the VTT export to come.

## Themes and furnished rooms (all phases built)

### Research

| Source | What we take |
| --- | --- |
| D&D 5e DMG, Appendix A ([PDF excerpt](https://media.wizards.com/2014/downloads/dnd/DMG_292_3.pdf), [reference copy](https://timbomckay.github.io/5eTools/book/dungeon-masters-guide/appendix-a)) | **A room's purpose drives its contents.** Purpose tables per dungeon type (lair, mine, stronghold, temple, tomb, vault...): storage for goods, kitchens, guardrooms "fortified against intruders", and for mines a guardroom and a kitchen feeding the workers. We take a purpose table per theme and furnish each room from its purpose. |
| AD&D 1e DMG, Appendix A ([1eonline](https://1eonline.info/3dmg/xa.htm), [Delta's D&D](https://deltasdnd.blogspot.com/2010/08/dmg-appendix.html?m=0)), White Box stocking ([SRD](https://anostus.github.io/WhiteBoxSRD/pages/dungeon-stocking-optional.html)) | Room contents fall into empty, monster, monster and treasure, special, trick or trap, treasure. **Many rooms are empty**: keep some rooms unfurnished on purpose. |
| Dungeon ecology ([Hal Johnson](https://haljohnsonbooks.substack.com/p/anatomy-of-a-dungeon), [Archives of Nethys](https://aonprd.com/Rules.aspx?ID=793), [D&D Beyond](https://www.dndbeyond.com/posts/1992-cobblehook-cove-what-dragon-delves-teaches-us)) | A dungeon needs an origin, a history and an ecology: lairs sized to their occupant, stores where there is no food nearby, a way out, occupants reshaping their space. A theme is the dungeon's origin; zones and ruin are its history. |
| Ruined holds and tombs ([Randroll](https://www.randroll.com/dungeon-from-solo-delves/), [Loopy Tombs](https://www.goodreads.com/author_blog_posts/25882599-loopy-tombs)) | A ruined dwarf hold carries an older history; tombs get loops from burrowing creatures and decoy tombs. |
| Mine plans ([NM Bureau of Geology](https://geoinfo.nmt.edu/statemap/datamodel/symbology/points/mine-features.html), [Bisbee plan legend](https://www.bisbeeminingandminerals.com/_files/ugd/6ae83b_a94aedc1af2c478ba5eb68c3d13dc918.pdf?index=true), [1919 mine symbols](https://makingmaps.net/2013/06/25/mine-map-symbols-1919/), [Historic England](https://historicengland.org.uk/images-books/publications/iha-preindustrial-mines-quarries/heag223-pre-industrial-mines-and-quarries)) | Adits (drainage tunnels out to a hillside), shafts sunk from above, winzes sunk from a working, raises driven up, stopes (worked-out chambers, blacked or outlined), windlasses over shafts, timbered entrances. |
| Sewers ([combined sewers](https://en.wikipedia.com/wiki/Open_sewer), [Cleveland's split sewer](https://clevelandhistorical.org/files/show/6539), [gate chamber report](https://legacy.winnipeg.ca/finance/findata/matmgt/documents/2016/125-2016/125-2016_Appendix_B_Gate_Chamber_Concept_Design_Report_Ruby_and_Aubrey_Locations.pdf)) | Channels with side walkways, junction chambers, sluice gates with a stop-log slot, overflow weirs to an outfall, channels that split in two near the outlet. |
| Cave survey symbols ([NSS standard symbols](https://legacy.caves.org/pub/journal/NSS%20Bulletin/Vol%2041%20num%202.pdf), [UIS](https://uis-speleo.org/index.php/mapping-symbols), [NPS formations](https://home.nps.gov/maca/learn/nature/stalactites-stalagmites-and-cave-formations.htm)) | Standard speleothem symbols: stalagmite, column (small, large), flowstone, rimstone dam round a pool. |

### Rules every theme and room follows

- **Purpose first**: each room gets a purpose from its theme's table, chosen by size, depth, zone and neighbours (a kitchen next to the dining hall, a guardroom near the way in, stores near the kitchen, the lair or burial chamber deepest). The purpose sets its furniture; the role is recorded on the room (`room.purpose`) for a room key later.
- **Restraint**: about a third of ordinary rooms stay empty. No scattered clutter: every piece has a reason and a place (against a wall, in a corner, in rows, at the centre, on the far wall).
- **Lanes kept clear**: inside a room, every doorway must still reach every other doorway with furniture counted as solid; pieces stay off doorways, stairs, heights' edges, water, voids and the room number.
- **Symmetry**: rooms on the axis are furnished symmetrically; mirrored pairs are mirrored.
- **Future VTT**: each piece records its footprint and whether it blocks movement and sight.
- **Settings**: a **Theme** setting (Layout); **Furnish rooms** (Sparse, Normal, Full) replaces the single Furnishings checkbox's all-or-nothing; the key (when on) lists the furniture symbols used.

### Furnished rooms: purposes and pieces

| Purpose | Furniture (new symbols in bold) | Where it goes |
| --- | --- | --- |
| Storeroom | **crates** (square with an X), **barrels** (circle with a hoop), **sacks**, stacked in rows along the walls | Near kitchens, entrances, workshops |
| Pantry / larder | barrels, sacks, **shelves** with jars, hanging meat (lair) | Off a kitchen |
| Kitchen | **hearth** (recess in the wall with fire), **oven**, worktable, barrels | Next to a dining hall or mess |
| Dining hall | long tables (have), a high table on a dais | Middle zones |
| Guardroom | table (have), **weapon rack** on a wall, bunks | By the way in, at zone borders |
| Armoury | weapon racks in rows, **armour stands**, chests | Behind a guardroom |
| Workshop | **workbench**, tool racks, crates | Near stores |
| Forge / smithy | **forge** (hearth with bellows), **anvil**, **quench trough**, coal heap | Against an outer wall |
| Laboratory | bench with **flasks**, **cauldron**, shelves | Deep, private |
| Dormitory | bunks in rows (have) | Living quarters |
| Prison | cells (have), **manacles** on the walls | Deep or by the guards |
| Torture chamber | **rack**, brazier (have), manacles | Off the prison |
| Trophy room | statues (have), **mounted trophies** on the walls | Near the lord's rooms |
| Audience chamber | throne on a dais (have), columns | Deepest of the formal rooms |
| Stable / kennel | **stall partitions**, **troughs** | By the way in |
| Privy | **privy seat** in a small room | Off quarters |
| Well room | well (have) | Anywhere, one per map |
| Treasury | chests (have), strongboxes | Deepest, locked |
| Empty | nothing | About a third of rooms |

### Themes

Each theme is a profile over the existing generator: room shape mix, arrangement and hall style, which planned groups appear, how often water, chasms, heights and ruin occur, its purpose table, its special features, and the words used for zone names and titles. Classic (today's dungeon) stays the default.

| Theme | Shape and layout | Groups and purposes | Special features (new symbols in bold) |
| --- | --- | --- | --- |
| **Tomb** | Symmetric bias, built rooms, apses, long halls | Crypts, temple, vaults; antechamber, embalming room, offering chapel, false tomb, burial chamber deepest | Burial niches in most rooms, sealed doors (more locked and secret), **guardian statues** flanking doors, sarcophagi |
| **Dwarven hold** | Symmetric halls, rectangles and octagons, wide (two-square) halls, steps and ramps | Keep, gatehouse, barracks, library (hall of records), vaults; forge-hall, brewery, mushroom farm, cistern | Column rows, great gates, **brewing vats**, **mushroom beds**, chasms with stone bridges, a mine wing |
| **Natural caverns** | All caves, tunnels, few built rooms | Few groups; camps (bedrolls, campfire), an underground lake | Speleothems: **stalagmites**, **columns**, **flowstone**, **rimstone pools**; **fungus groves**, **crystal clusters**; ledges and rifts more often; optional **magma** in place of a river |
| **Lair** | Caves with a few ruined built rooms | The den (largest, deepest), nests, larder, midden, trophy hoard, guard posts | **Nests**, **bone heaps** (only in the den and midden), claw-scored tunnels, ruin high |
| **Mine** | Long winding tunnels, small hewn chambers | Foreman's office, bunkhouse, mess, tool store, powder store, sorting floor, smithy, mule stalls, payroll vault | **Rail tracks** with sleepers down the main tunnels, **ore carts**, **timbering** (paired posts and a cap beam every few squares), **windlass** over shafts, **lift** to the next level, worked-out **stopes**, a drainage **adit** to the map edge, more cave-ins, flooded lower workings |
| **Sewer** | Long straight channels on a grid, junction chambers | Cistern, maintenance room, thieves' or smugglers' den behind secret doors | **Channel halls** (water down the middle, walkways each side: a new hall type built on the flooded-hall code), **sluice gates**, **overflow weirs**, **floor grates**, an **outfall** at the map edge, **ladders** up to the street (shafts tagged to the surface) |

### Scope and order

1. **Phase A: furnished rooms** (all themes). Purposes, the placement relations, the lane check, about fifteen new symbols. Medium. Biggest visible gain on its own.
2. **Phase B: theme framework, Tomb and Dwarven hold**: mostly profiles over what exists, plus a few symbols. Medium.
3. **Phase C: Natural caverns and Lair**: speleothems, fungus, crystals, nests, magma. Medium.
4. **Phase D: Mine and Sewer**: they need new hall structures (rails and timbering along tunnels; channel halls with walkways, gates and weirs). Large.
5. **Checks**: `check-themes.js` (every theme generates and stays reachable, its features appear) and `check-furniture.js` (lanes between doorways stay clear, nothing on doorways, water, voids, height edges or room numbers, pieces inside their room).

### Built (phase A: furnished rooms)

- **Purposes** (in `furnish`): ordinary rooms (no planned role; not caves, pools or rooms with a chasm or flood) get a purpose. Set pieces first, each placed where it belongs and only if a room suits it: a guardroom near the way in, a dining hall, a kitchen beside the dining hall (or a mess or great hall), a storeroom beside the kitchen or guardroom, an armoury beside the guardroom, a forge, a dormitory, a prison deep down with a torture chamber off it, a laboratory deep down, a treasury deepest, a workshop, stables near the way in, an audience chamber deep down (when there is no great hall), a trophy room, a privy, a well room. Then more stores and quarters, and the rest empty. Furnish rooms (Sparse, Normal, Full) sets the empty share (about 55%, 33%, 15%) and how much each room holds. A mirrored pair shares a purpose. `room.purpose` is kept for a room key later.
- **Placement**: pieces take whole squares (against a wall, in rows along it, or in the middle), set pieces take the middle of their wall first, and a piece is kept only if every doorway (and the square before any stairs, and the room number) still reaches every other through free squares. On the axis both halves are claimed together; a mirrored pair keeps clear the doorways of both rooms.
- **New symbols**: crates (boxed X), barrels (lid, hoop, bung), sacks, hearth (fireplace in the wall), domed oven, cauldron, workbench (tools, or flasks in a laboratory), forge with bellows, anvil, trough, weapon rack, armour stand, manacles, torture rack, mounted trophy, privy, stall partitions, a carpet runner to the throne. Each piece records whether it blocks movement and sight (`block`), for a VTT export; tall pieces cast full shadows and low ones short shadows.
- **Elsewhere**: zone names draw on purposes (The Outer Guardrooms, The Lower Forges); lakes keep out of furnished rooms; the key lists the furniture used when it is on.
- **Checks**: `tests/check-furniture.js` (90 maps): every purpose turns up; in each furnished room every doorway reaches every other past the furniture; nothing stands on water or outside its room.

### Built (phase B: theme framework, Tomb and Dwarven hold)

- **`THEMES`**: a profile per theme over the generator; `THEME` holds the profile of the level being generated. A profile may set: room shape weights (`shapes`, and `rectBias` to keep more rectangles), planned group weights (`clusters`), the door mix (`doors`), a floor for the Niches setting and the niche style, room size (`sizeUp`), the chance of chasms and the bridge they get, columns in empty halls, raised elevation, guardian statues by doorways, the purpose list and the everyday rooms that fill the rest, and words for titles and zones. Classic sets none of these and comes out exactly as before.
- **Tomb**: apses, octagons, crosses and rounds; crypts, temples, vaults, galleries, hubs and basilicas; more locked and secret doors; deep burial niches in most rooms; fewer chasms; a third more rooms left empty. Purposes: burial chamber (a sarcophagus on the room's long axis, grave goods on the far wall, braziers), offering chapel (altar between braziers, a statue), embalming room (stone slabs, a natron trough, jars), hall of guardians (two ranks of statues), false tombs, grave-goods stores and treasuries. Pairs of guardian statues stand just inside about a third of the doorways. Titles: The Mausoleum of the Priest-King, Catacombs of the Silent Kings.
- **Dwarven hold**: mostly rectangles and octagons, larger rooms; keeps, gatehouses, barracks, libraries, vaults; plain doors and archways; columns in most empty halls; Elevation "Some" raised to "Lots"; more chasms, always crossed by stone bridges; a few guardian statues. Purposes: forge-hall (two forges, anvils, a trough, racks), brewery (brewing vats, casks along the walls), mushroom farm (raised beds in rows), hall of records (cases, a reading table), with dining halls, kitchens, stores, armouries, guardrooms, dormitories, workshops and audience chambers. Titles: The Stonehalls of Clan Hrolm, Deeps of the Sunken Forge.
- **Dwarven hold, angled (later)**: about two rooms in three are now angled. The shape pool leans on cut corners (chamfers and octagons), with some hexagons, diamonds and crossed halls, and any plain rectangle of 4×4 or more gets its corners cut at 45° unless a door or an open passage sits too close to a corner. Mirror twins get the same cut. Plain rectangles survive mostly where doors crowd the corners. Pillars are big and square (sometimes octagonal). Forge-halls run a channel of molten metal along a wall in a stone kerb. About a third of the larger rooms have a grated air shaft. Stone doors carry a cut rune, and the key says so.
- **New symbols**: brewing vat, mushroom bed, embalming slab.
- **Not done** (from the spec): two-square-wide halls for holds, a symmetry lean for tombs (left to the Symmetry setting so the theme never overrides it), and a mine wing (with Phase D).
- **Checks**: `tests/check-themes.js` (40 maps per theme): every dry square reachable both ways, groups only from the theme's list, plain rooms only in the theme's shapes, every theme purpose turns up. `check-furniture.js` now cycles the themes.

## Stone walls, rubble and shadows (revised)

- **Stone walls as rubble masonry** ([random rubble and ashlar](https://www.thehistoryofart.org/architecture/materials/rubble-masonry/), [Modern Buildings Construction: stone walling](https://chestofbooks.com/architecture/Modern-Buildings-Construction-V1/Chapter-XI-Stone-Walling.html), [rubble masonry overview](https://www.bricknbolt.com/blogs-and-articles/construction-guide/random-rubble-stone-masonry)). Classic masonry is either ashlar (cut blocks, thin even joints) or rubble (roughly dressed stones of many sizes, "beyond knocking off sharp corners", in joints of uneven width). The stone wall style now lays rounded stones of mixed lengths along every wall in dark mortar (the ink band showing through), one course, or two staggered courses when the wall is heavy, each stone a little lighter or darker. Before, the wall was a grey band cut by straight joints. Three tones: Stone (light), Stone (mid), Stone (dark); the tone is mixed from the palette's stone colour toward its lighter or darker end (worked out by brightness, so dark palettes such as Lantern come out the right way round) and carries to stone columns and fallen rubble.
- **Rough-hewn detail**: each stone's outline is irregular (corners knocked off unevenly, faces a little bowed or dented), it sits slightly off line and askew so faces don't line up, a crisp dark joint runs round it, and about half are chipped at a corner or an edge. The mortar between stones is a dark mix of stone and ink rather than pure ink (the ink stays as the wall's edge). Stones start before and run past the ends of each wall, stopping at the middle of the wall they meet, and a squarer quoin is set at every corner and wherever walls meet, so no bare patches show.
- **Rubble as worked stones**: fallen walls and choked passages are drawn as dressed stones with rounded corners, grey and outlined in every wall style (no more solid black shards on ink walls). A cave-in is a heap: its outer stones first, the crown on top.
- **Cave-ins** stay out of the passages that lead off the map (they had been chosen often there, because blocking a dead end cuts off no room), and are rarer (Ruin × 2 per map, rounded).
- **Shadows from the wall's face**: the outer walls are centred on the floor's edge, so half their thickness lies on the floor. The shadow layer now counts that half as solid, as it already did for inner walls, so shadows start at every wall's face and move with the wall's weight and style (the cache key already carried the wall width).
- **Stone walls, final form** (to a reference the user supplied: a hand-inked battlemap with block walls). One course of pale dressed blocks of mixed lengths filling the wall from face to face, thin ink joints, a heavy ink line along both faces, a square block at every corner and at both ends of every inner wall (where walls meet), and a chip, nick or scratch inked on about half the blocks. The wall is a little thicker than the other styles (0.3 square). Fallen rubble is drawn as the same blocks. This replaces the rubble-masonry version above.

## More furnishings (built)

- **New symbols**: pews (a back on the side away from what they face), benches beside long tables, round tables with three to five chairs, square tables with four, desks (a chair before them, a sheet and an inkwell on top), standing lanterns, candelabras, chandeliers (dashed, as overhead), fire pits, tapestries and banners (hung on walls; banners end in a swallowtail), rugs, wardrobes, dressers, washstands, lecterns and candle racks. Each records what it blocks; the key lists the ones a map uses.
- **New purposes** for ordinary rooms: chapel (altar on the best wall for it, candelabras either side, a lectern, rows of pews facing it with an aisle down the middle; a room with no wall to take an altar stays empty), private quarters (a bed, wardrobe, washstand, chest, rug) and study (a desk, bookcases, a candelabra, a rug; placed beside quarters or bedchambers where it can be).
- **Richer rooms**: dining halls are laid with long tables, long tables with benches, round tables or square tables, under a chandelier; guardrooms get a square table and a lantern; audience chambers tapestries and a chandelier; dormitories washstands and lanterns; storerooms now and then a lantern. In planned groups: banners flank the far end of great halls and naves, keep halls hang tapestries down their long walls, temple halls and naves get pews between the aisle and the columns, halls get chandeliers, bedchambers a wardrobe and rug, studies a desk, chapels candelabras by the altar.
- Rugs are placed clear of the room number.

### Built (phase C: Natural caverns and Monster lair)

- **Profile options added**: `forceShapes` (the theme sets the room shapes), `caveAll` (every room a cave, the first included), `clustersOff` (no planned groups), `riverMin` (at least Sometimes a river), `ruinMin`, `cavePurposes` (caves take room purposes), `filler` (the everyday purposes that fill the rest), `magma`.
- **Natural caverns**: a cave system of rounded chambers and tunnels, more chasms, raised elevation, a river at least sometimes; about a third of rivers run with **magma** (an orange flow with a bright core and dark crust at the banks, crossed only by rock spans and stone bridges, "Magma" in the key). Purposes: camps (a fire pit, bedrolls round it, packs by the walls), grottoes (stalagmites in clusters, natural columns, a rimstone pool), fungus gardens (patches of caps of several sizes and colours), crystal caves (clusters of pale blue shards). Symbols after the cave-survey conventions (NSS, UIS) for speleothems.
- **Monster lair**: caves with a few hewn rooms, Ruin at least 50%. Purposes: the den (deepest and largest: a great nest with eggs, the hoard of coins and a strongbox, bones), nests, larders (stores and bones, beside the den where it can be), middens (heaps of bones), trophy rooms; claw marks gouged in the tunnels.
- **New symbols**: stalagmite, natural column, crystal cluster, fungus patch, rimstone pool, bedroll, fire pit, nest, bone heap, hoard, claw marks.

### Built: Temple complex

- Apses, octagons, crosses, rounds and quatrefoils; temples, basilicas, cloistered courts, libraries, cell blocks (monks' cells), hubs, crypts; doors and archways, columns in most empty halls, niches.
- Purposes: chapels (altar, candelabras, lectern, pews), vestries (wardrobes of robes, chests, a washstand; beside a chapel or temple hall where they can be), bell towers (the bell drawn dashed overhead with its rope, a ladder up the wall; in squarish rooms), reliquaries (a relic on an altar between candelabras, chests of offerings, candle racks; deep), refectory and kitchen, dormitories, studies, priests' quarters, stores. Names: The Sunken Cathedral, Priory of the Silent Kings.
- New symbols: bell, ladder.

### Built (phase D: Mine and Sewer)

- **Profile options added**: `layout` (a "shared walls" layout becomes halls, so there are tunnels), `hallShape`, `hallLonger`, `pits` and `chimneys` (more shafts), `floodBoost`, `tunnels` (how the tunnels are dressed), and `map.theme` for the renderer.
- **Mine**: cut from the living rock, not built: every chamber is a cave drawn in a few flat, uneven faces (pick-cut, not water-worn like the caverns), joined by rough drifts in the same faceted style, and the first chamber is rock too (cave themes now start in a cave); Ruin at least 35%; four times the shafts, each with a windlass over it. Every tunnel carries rails (sleepers and two rails, crossing at junctions) and timber props every few squares on straight runs (a post at each wall, the cap beam drawn dashed overhead); ore carts stand on the tracks. Purposes: foreman's office (desk, strongbox, shelves, lantern), bunkhouse, mess and kitchen, tool store (racks, a workbench, crates), powder store (rows of kegs), sorting floor (picking benches, ore carts, spoil heaps), smithy, mule stalls, payroll treasury.
- **Sewer** (since reworked: see "Sewers: one run of water" below): mostly rectangular chambers on straight tunnels, no planned groups, flooded cisterns three times as likely, five times the shafts drawn as manholes with ladders up to the street. Every tunnel has a water channel down its middle with walkways either side; grates where channels meet; sluice gates across some straight runs. Purposes: junction chambers (a great floor grate, sometimes a ladder up), maintenance rooms (tool racks, workbench, crates, lantern), smugglers' holes (crates and kegs, a counting table, a lantern; deep), stores.
- **New symbols**: ore cart, spoil heap, grate, windlass, manhole; rails and props, channels and sluice gates (in the key when the theme is on).
- **Rooms keep their ways in clear**: furnishing now protects every way into a room, including where caves and tunnels open into it and where a doorway's own square is cut by a cave's curving wall. `check-furniture.js` cycles all eight themes and counts only routes that furniture itself breaks (a river may part a room).
- **Natural walls in the stone style**: where a wall borders a cave or a natural tunnel it is the living rock, not laid stone: one rough pale band with the odd crack, no joints and no corner blocks (cusps between lobes are filled right out). Built walls next to them keep their blocks.
- **Cave sizes for purposes**: a cave's purpose is judged on its own floor squares, not its bounding box, and small-room purposes (powder store, treasury) allow a little more room in cave themes.

### Built: mine track

- **One network through the whole mine** (`addRails`, before furnishing). Every chamber and every drift is a region; the ways between them (open cave mouths, drifts running into chambers, doorways that aren't secret or one-way, adits) are its ports, one per pair of regions, at the middle of a wide opening. Inside a region the ports are joined by the straightest track the floor allows (Dijkstra over square and heading, a turn costs 2.5; in chambers the track keeps a square off the walls where it can and goes round the room number). So the track runs through every chamber it reaches, not just along the drifts. A chamber or drift with one way in gets a spur to its far end (kept off the room number) and a timber buffer stop. A secret door parts the network; a spur running up to a blank wall is the clue.
- **Drawn square by square** from each square's set of directions: straight through, a quarter curve centred on the square's corner where it turns (rails at radius 0.35 and 0.65, sleepers radial), a curve off each side where a branch meets a straight (a switch; its sleepers left to the straight), a buffer stop at an end, and straight on past the map's edge out of an adit. Rails are 0.3 apart on sleepers every quarter square, so curves meet straights flush.
- **The way in is an adit**, not a stair: a passage from the entrance chamber to the edge of the map, two squares wide 60% of the time where the chamber allows, straight where it can, otherwise bending through solid rock (keeping clear of every other room and passage). If the entrance chamber is boxed in, the adit comes in to the nearest chamber that can reach daylight, and the rooms are numbered again in walking order from there (`renumberFrom`). Extra entrances are adits too (now and then two wide), and the track runs out of each.
- **Everything else keeps off the track**: furniture claims, stairs, set pieces and pits avoid track squares; chambers with track get no ledges, platforms or terraces (the track runs level). Ore carts stand on straight track, in the drifts and on sorting floors.

## Placement: columns and furniture

Research. Published furniture-layout work treats interior-design guidelines as costs and searches for the layout that
costs least: Merrell, Schkufza, Li, Agrawala and Koltun, *Interactive Furniture Layout Using Interior Design
Guidelines* (SIGGRAPH 2011) - clearance, circulation, pairwise relations, alignment, focal point, balance, symmetry;
Yu, Yeung, Tang, Terzopoulos, Chan and Osher, *Make It Home* (SIGGRAPH 2011) - accessibility space in front of each
piece, pathway clearance, pieces backed against walls, pairwise distance and facing. Rule-based layout (Tutenel et al.,
*Rule-based layout solving and its application to procedural interior generation*, 2009) places pieces in order by
relations such as "against a wall" and "in front of". Roguelikes do the same with blueprints (Brogue's machines: near or
far from the door, in walls, "treat as blocking" kept only if the level stays connected - our lane check). Columns
follow classical setting-out rather than any paper: a regular bay grid on the room's axes, the same setback from both
ends, mirrored about the centre, rows along the long axis (aisles either side of a nave), and a doorway always opening
onto a bay, never onto a column.

Built.
- **Columns** (`colonnade`): every row is laid out in equal bays with the same setback from both ends (a row that stops
  short of a dais may differ by half a square), on the grid (grid lines, or square centres when the setback is a half),
  choosing spacing (2 or 3) and setback (1 to 2) to keep columns out of doorways' lanes. Used by plain rooms (two rows
  down the long walls), cloisters (a ring, corners shared), great halls and naves (two or four rows, rings, pilasters,
  statue and brazier rows) and gallery supports (which give way to the room's own columns under the same edge). A column
  that still meets a doorway, water, a chasm, stairs or the room number goes with its mirror partners, so the set stays
  symmetric. Round rooms pick six or eight columns and turn the ring (`ringFit`) so each doorway faces a gap. Breaches
  from ruin never open onto a column (or furniture).
- **Doorways**: each keeps its own square and, where the room runs three or more squares in from it, the square before
  it (hard); nearness to a doorway is also a soft cost.
- **Wall pieces by score** (`put`): each candidate run is scored - centred on its whole wall (strongly for set pieces on
  a named wall, lightly for clutter), distance from doorways, crowding against pieces already placed, the balance of the
  room's furniture about its middle, and a bonus for mirroring a like piece across the room - with seeded jitter, and
  the best run that can be claimed wins.
- **Centre pieces**: on the room's axis (`onAxis`; toward the far wall first, clear of the room number), in front of
  their set piece (`inFrontOfLast`: the cauldron before the hearth, the anvil before each forge), or in centred rows and
  mirrored pairs (`axisRow`: vats, embalming slabs, armour stands, braziers either side of a sarcophagus). Dining halls
  have long tables centred down the hall (a pair either side of the middle, or one down the middle with the room number
  moved toward the way in) or round and square tables on a grid centred on the room, each mirrored set placed together.
- `check-placement.js` measures it: before this work, 196 columns stood in doorways' lanes, 34 rooms had asymmetric
  columns, 28 rows had uneven bays, 81 pieces blocked doorways and 50 of 202 focal pieces were off the middle of their
  wall; now 0, 0, 0, 0 and 4 (stairs or a doorway in the middle of the wall).

## Props: statues, plinths, gargoyles, coffins, pots, crates and chests

Drawn in the same ink as the rest, from above:
- **Plinth**: a square block with a bevelled top (corner lines to an inner square). Empty, or bearing an urn, a bust,
  a crystal orb or a casket (a small coffer).
- **Statue**: always on its plinth now; a figure seen from above (shoulders, hands, head) that faces a way (`d`): into
  the room, toward the hall's middle line, toward the altar, or watching a doorway.
- **Gargoyle**: crouched with wings swept back and scalloped, a hunched body, a horned head and a tail; on a plinth or
  on the floor.
- **Coffin**: the six-sided shape, wide at the shoulders; closed with an inner panel and a cross on the lid, or open
  (dark inside, the lid pushed half off to one side).
- **Pots**: jars, urns and amphorae (with two handles) in sizes from a hand-jar to a great storage pot; dark mouth, or
  a lid with a knob (tombs and temples). Broken pottery (shards) for lairs and middens.
- **Crates**: small (in pairs), medium, a big planked crate filling its square, a small crate stacked on a big one,
  and long crates two squares long against a wall.
- **Chests** (`kind`): plain, iron-bound (banded, riveted, darker), open (coins heaped inside, the lid up at the
  back), coffer (small, domed) and trunk (strapped, with handles).
All have key entries and cast shadows (statues, gargoyles, plinths and big pots tall; coffins, chests, small pots low).

Where they go: storeroom clutter now draws from crates of every size, stacked crates, barrels, sacks and pots (pots more
often in tombs and temples), with a long crate now and then; kitchens keep jars; treasuries hold iron-bound and open
chests and a casket, urn or orb on a plinth; quarters, dormitories, vestries and records keep trunks; a mine foreman's
office an iron strongbox. Tombs: burial chambers have the sarcophagus on the axis with braziers at its flanks, chests
and urns of grave goods; false tombs sometimes hold plain coffins (open now and then) instead; offering rooms have the
statue on its plinth facing the altar and urns on plinths either side; guardian halls set two ranks of statues on
plinths facing each other in matching places, gargoyles at the ends; a new purpose, the catacomb, lays coffins side by
side along both long walls, heads to the wall. Temples: saints on plinths flank the altar of a wide chapel, reliquaries
keep relics on plinths and an iron-bound chest, and gargoyles on plinths watch some doorways (tombs' door guardians are
gargoyles now and then too). Audience chambers may have statues of forebears flanking the throne; trophy rooms a statue
or gargoyle with busts or orbs on plinths either side; statues in great halls and naves face the hall's middle line.
Lairs: broken pottery among the stolen stores and refuse, a chest broken open by the hoard. Smugglers keep an
iron-bound chest, trunk or open chest among their crates. A breach from ruin may now fall where only loose clutter
stood (crates, barrels, sacks, pots, chests), burying it; never onto a column, a statue or a set piece.

## Scale of furniture and props

A square is 5 ft. Pieces are drawn true to their real size, about a tenth larger so they read at print and VTT scale,
never filling a square unless the thing itself is that big. Loose clutter is set down by hand: crates are turned a
few degrees and shifted a little, and rugs are laid a little off centre and turned up to about 14 degrees (some square),
always wholly on the floor, clear of the room number and under nothing standing (checked at every corner of the turned rug).

| Piece | Real size | Drawn (squares) |
|---|---|---|
| Small crate | 1.5-2 ft | 0.36 (in pairs) |
| Crate | 2.5 ft | 0.54 |
| Big crate (planked) | 3.5 ft | 0.70 (a small one may sit on a 0.64 one) |
| Long crate | 6 x 2.5 ft | 1.30 x 0.52 |
| Barrel | 2-2.5 ft across | 0.40-0.54 |
| Chest | 3 x 2 ft | 0.62 x 0.42 (iron-bound 0.58; trunk 0.74 x 0.44; coffer 0.38 x 0.28) |
| Coffin | 6.5 x 2.4 ft | 1.32 x 0.48 |
| Sarcophagus | 7.5 x 3.75 ft | 1.50 x 0.76 |
| Bed | 6.6 x 3 ft single, 6.8 x 4.5 ft double | 1.32 x 0.6, 1.36 x 0.9 (a hand's gap at the wall) |
| Long table | 3.3 ft wide, 2.5 ft of edge a place | 0.66 wide, a chair every 0.5 |
| Round table | 3-3.8 ft across, by its 3 to 5 chairs | radius 0.30 / 0.34 / 0.38 |
| Square table | 2.8 ft, four chairs | 0.56 |
| Chair | 1.25 ft seat, every style the same | 0.25 (a stool 0.25 across; a back rail 0.05 behind; an armchair's arms inside the seat) |
| Statue on plinth | 3.3 ft plinth | 0.62-0.66 |

## Chairs

Tables carry their chairs, drawn before the table so a chair pushed in sits under its edge. Each table picks a style
(a chair with a back rail, a stool, a plain seat, now and then armchairs); a long table may have a carver at either end.
Each chair is set at its own small angle (up to about 9 degrees); about a third are pushed in under the table, some
pulled out, about one in eight left turned askew, and now and then one is missing. Round and square tables and desks do
the same. All of it is seeded from the table's position, so a map always draws the same.

Dining halls now run their long tables along the room's longer side, and, where a single table down the middle moves
the room number toward the way in, the number's old square is freed for the table (it was kept reserved before, which
left some halls with no tables). Irregular halls (caves, quatrefoils) get a few small tables near the middle instead.

## Beds in the state they were left

A bed is drawn with its frame and a headboard, and in one of four states (`f.state`, or picked from the bed's own seed):
made (the blanket smooth with the sheet turned over at the top and a crease down the middle, pillows square; a double
bed has two), turned down (one top corner of the blanket folded back diagonally, its underside up, the sheet showing),
unmade (the blanket pulled down and across with a rucked edge, creased, the pillow knocked crooked) and stripped (the bare
ticking of the mattress, the blanket folded at the foot, the pillow gone or tossed down). Private quarters and bedrooms
are mostly made or turned down; dormitories and barracks show the whole mix.

## Everyday furniture

Drawn from above, true to size, each with a key entry and a shadow:
- **Bedside table** (2 ft): a candle or a book on it, at the head of a bed in quarters, bedchambers, officers' rooms.
- **Bookcase**: free-standing and double-sided (books on both faces, spines of uneven width), in rows either side of a
  centre aisle in libraries and library stacks; single-faced against a wall in studies, observatories and summoning rooms.
- **Kitchen dresser**: plates stood on the rack at the back, jugs and bowls on the counter (kitchens, some dining halls).
- **Sideboard**: a long low cabinet, a candlestick at each end, a platter and a jug (dining halls, parlours).
- **Fireside group**: a fireplace centred on its wall, two armchairs drawn up before it and turned a little toward each
  other, a low table between, a rug at their feet (quarters, bedchambers, studies, parlours). Armchairs and settees are
  upholstered: a thick back, rolled arms, a seam between cushions.
- **Bath**: a tub along a wall with a four-panel folding screen standing before it (quarters, bedchambers).
- **Coat stand**: in the corner beside a doorway, a cloak hung on it now and then (quarters, guardrooms, vestries,
  dormitories, war rooms).
- **Bunk beds**: the upper bunk drawn as the bed (in its state, made to stripped), posts at its corners, the lower bunk's
  frame dashed beneath; in barracks (most often in a Fortress) and dormitories. A footlocker at the foot of some beds.
- **Stools** at workbenches and laboratory benches; **writing tables** each with its stool, sheet, inkwell, in
  scriptoria and records halls; **map tables** with a chart, a road, markers and chairs round them (war rooms, some
  guardrooms, officers' quarters, a mine foreman's office, observatories for star charts).
- **Theme props**: training dummies and archery butts, summoning circles (two rings, runes, a five- or six-pointed star,
  a candle at each point; walked across, never furnished), a telescope on its tripod, wine racks of bottle ends,
  paintings in gilt frames on the walls, and the dresser (already drawn) now placed in quarters and vestries.

## Fortress, Manor house and Arcane sanctum

- **Fortress**: mostly rectangular, chamfered or hexagonal rooms; barracks, gatehouses, keeps, courtyards and cell
  blocks; more portcullises and locked doors; bunks in four barracks of five. New rooms: war room (a great map table
  with chairs round it, banners, a weapon rack, an iron-bound strongbox of dispatches), training yard (dummies in a row
  or pairs, archery butts against the far wall, racks of practice arms, a bench to wait on), officers' quarters (a bed
  and its bedside table, a desk, a map table, a strongbox, a cloak stand). Names like "The Bastion of the Seventh Legion".
- **Manor house**: rectangular rooms, suites and courtyards and a library; mostly ordinary doors. New rooms: parlour (the
  fireside group, a settee across the room facing the fire, paintings, a sideboard, a chandelier), library (rows of
  bookcases either side of a centre aisle, a reading table down it, armchairs in the corners), bedchamber (a double bed,
  bedside table, wardrobe, dresser, often a fire and a bath, a painting), picture gallery (paintings along both long
  walls, statues and busts on plinths down the middle, a settee), wine cellar (racks of bottles, casks, a tasting
  table). Names like "The Hollow Estate".
- **Arcane sanctum**: round, octagonal, quatrefoil and hexagonal rooms, libraries, vaults and hubs, more secret doors.
  New rooms: summoning room (the circle in the middle, a lectern outside it on the room's axis facing it between
  candelabras, a case of the books of the rite), observatory (most often a round room: the telescope in the middle, star
  charts on a map table, a writing table, bookcases), collection (shelves of jars, specimen jars on the floor, a
  dissecting slab, a bench of flasks and its stool). Names like "The Sanctum of Magister Orrin".

### Outer walls of fortresses and manors

A fortress or a manor stands in the open, so its outer walls are pierced. An outer wall is a room's straight wall on the grid line with nothing but open ground straight out from it to the map's edge, which leaves out walls that face into a yard between the building's wings. Openings go every other square, symmetric about the middle of the wall and never at its ends. A short manor wall gets a pair of windows. Nothing goes in a doorway or beside one, in a cut or curved wall, behind furniture standing against the wall, or near a collapsed wall.

- **Fortress**: arrow slits, drawn as a narrow slot at the outer face splayed wide on the inside. A round corner tower (solid masonry with its parapet walk) stands on each outer corner where two outer walls of three squares or more meet, with open ground round it and no doorway at that corner, at least four squares from the next tower. A slit near a tower is dropped. Murder holes (dashed, since they are overhead) lie over the first two squares inside the main gate.
- **Manor**: windows, drawn as a frame through the wall with the pane along the middle.
- **Fortress wall walk**: a yard or court whose walls face solid rock carries the wall walk along those walls. It is drawn the way a gallery is (overhead, dashed, +20 ft) and reached by a flight of steps. It cannot be walked on this map, which shows only the ground.
- **Manor main corridor**: a manor may have a wing laid out along a corridor. The corridor is three squares wide and nine to thirteen long. Bedchambers, studies, closets and chambers open off both sides, here and there with a blank wall between them, and a room lies across the far end. The corridor is a long room, not a passage through rock, so the house still needs no passages.
- **Manor servants' stair**: a two-square flight runs up along a wall into a corner of the kitchen or another service room, or of a plain room if none has space. It keeps clear of doors, windows and furniture. It leads to the floor above, which is not on the map, so it is drawn as a flight within the level and keyed as a servants' stair, not as a way off the level.
- The key lists arrow slits, windows, corner towers, murder holes, the wall walk and the servants' stair when a map has them.

### Trails

Some themes carry a route across the floor, from room to room. Each route is the cheapest walk: it goes through doorways and open cave mouths, round water, chasms, lakes and furniture, and keeps off the walls.

- **Monster lair**: a worn trail (a darker band, scuffed) runs from the far end of the main way in to the den's nest. Claw marks and bones lie along it, and two to four heaps of dung sit beside it against the wall. Drag marks (three thin furrows) run from the den to the larder or midden.
- **Temple**: a processional way (a paved band with a kerb each side, laid under the doorways) runs from the main gate to the high altar. The high altar is the nave's, else the deepest altar in the greatest room. With no altar, the way runs up the nave's centre line to its far end. Turns cost extra, so the way keeps straight. It is dropped if it would cross furniture, wind through more than five rooms, or run longer than 48 squares, so roughly three temples in five have one.
- **Temple ambulatory**: an apse sanctum wide enough has a ring of columns set in from its curved wall, with a walkway behind them. The ring is placed whole or not at all: never where a column would stand on a doorway, on wet ground or on something already there. The basilica can end in a chevet, an apse with the altar set forward so the ring can go round behind it.
- **Baptismal pool**: in about two temples in three, a small side room near the way in gets an octagonal font. It is a kerb and water with three treads stepping down into it on the side facing the nearest door. The room becomes the baptistery if it had no other use.

### Traps, seals, niches, veins and cave formations

- **Traps (classic, and tombs a little less often)** are marked where they would be laid. One goes on the way to the treasure: the square outside the door of a treasury, a vault, the goal or a room with a chest or hoard, or one further along its passage. Darts from the walls guard the doorway itself. Now and then a straight corridor of five squares or more gets one, a third of the way along. The kinds are a pressure plate, a hidden pit (dashed lid with crossed lines), a falling block (dashed, overhead, the block drawn inside) and darts (a plate with a dart flying in from each side). Traps go only on clear floor, at least two squares apart. A classic map averages three or four. The Traps tick-box in the look options hides the markings and their key entries, for a copy to show the players.
- **Tombs**: doors into a burial chamber are sealed: a round seal across the door with a ring and cross cut in it. Straight passage walls with solid rock two squares deep are lined with burial niches every other square (on about three runs in four), each a shelf cut back into the rock with a shrouded body in it, away from doorways.
- **Mines**: five to eight ore veins of one ore (gold, copper, iron or silver) show in the rock along the walls. Each follows the wall's own outline a third of a square into the rock, has nuggets in it, and never runs out over the floor.
- **Caverns**: one to three dripstone curtains run in a square or so from a cave wall, rippled along one face. One never leaves less than a square and a half to pass its tip, and keeps clear of doorways, water, furniture and the trails. Half the chasm crossings in caves are rope bridges: loose planks, a sagging hand rope each side, a post at each corner.
- **Tomb approach**: the passage leading to the deepest burial chamber falls toward its door by a flight of steps, two squares long and a square short of the door. The steps are drawn as one long run with straight treads from wall to wall. Any flight already partway along that stretch becomes this one. About two tombs in five have one: the rest enter their main burial from another room, not a passage.
- **Mine flooded workings**: the deepest chamber, and in a large mine sometimes the next deepest, is flooded at the end farthest from every way in. The water runs up to the rock and under it, the wall drawn over its edge, but never through into another room or tunnel. It stays more than two squares from every way in. Clutter standing in the water is removed, the track runs on under it, and its zone may be named for the wet.
- **Mine ladderways**: about three winzes in five have a ladder pinned down one side of the shaft instead of a windlass over it. The key lists them as a ladderway down.
- **Cavern waterfalls**: where the stream runs through a cave, the floor may drop across it. A cliff runs from wall to wall across the stream, with the low side downstream. Where the water goes over, the cliff is the fall itself: a white lip, the sheet pouring down the face, spray below. A way down (steps, a slope or scree) cuts the cliff on the longer bank. The waterfall is kept away from bridges and fords.
- **Cavern islands**: now and then a great lake fills most of the biggest open cave, centred where the cave is widest. A lake with room to spare (a square and a half and more of water all round) may hold a small rocky island with a rim of shallows and a few boulders.
- **Cavern squeezes**: a passage a square wide with at least two squares of straight run each side may pinch to a squeeze. Two bosses of flowstone bulge in from the walls, leaving a crawl about a third of a square wide. A map has one or two, at least eight squares apart.
- **Dwarven passages** turn on the diagonal. Where a passage a square wide bends with rock on both outer sides, about five bends in six have the outer corner cut back at 45 degrees and the inner corner eased a little. A bend next to a niche or the way out stays square.

### Schools of magic

Each sanctum belongs to one school (`SCHOOLS`), chosen from the seed (`"|school"`) or by the School setting, the same on
every level. A school gives its signature rooms (always placed, the first one before anything else but the nexus), the
rest of its plan, the rooms it fills out with (an apprentice's cell where a room is small), the zone nouns and its names
("The Retort of the Red Lion", "The Bone Vaults", "College of the Old Kings"). Empty rooms are fewer than elsewhere.

| School | Signature rooms | Also |
|---|---|---|
| Conjurer | summoning, containment | menagerie, library, reagents, study, treasury, archive |
| Diviner | scrying, orrery, observatory | library, archive, study |
| Alchemist | stillroom, reagents, laboratory | conservatory, specimens, library, storeroom |
| Artificer | golem forge, workshop, forge | storeroom, study, library, treasury |
| Necromancer | preparation, ossuary, phylactery vault | specimens, library, summoning, containment |
| Elementalist | chambers of fire, water, air and earth | library, study, observatory, treasury |
| Academy | lecture hall, dormitory, library | dining, laboratory, study, archive, summoning, observatory |

New rooms and what is in them:

- **Nexus** (every sanctum, placed first, near the middle and in a round, hexagonal, four-lobed or chamfered room when
  there is one): a great ring with an eight-pointed star and spokes, the focus crystal on its eight-sided dais at the
  heart, candles, wards on the doors. In a room too small for the ring, the crystal alone.
- **Teleport circles**: one pair (two in a big sanctum) in the two rooms farthest apart, each with the letter of its pair.
- **Containment**: a binding circle staked out with four chains, or a cage with something in it; manacles; the
  binder's lectern; wards. **Phylactery vault**: a casket on its plinth in a ward circle, a statue either side of each
  way in facing whoever comes through, wards on the threshold.
- **Scrying**: a dark pool in a carved rim (or a great mirror on the far wall), candles, a chair to watch from, books.
  **Orrery**: the orrery in the middle (planets on arms over dashed orbits, a moon on one), star charts, a telescope.
- **Stillroom**, **reagent store**, **golem forge** (a golem in its frame of beams, or stood against a wall; the forge
  and anvil, a bench of gears), **menagerie** (cages along the walls, a great cage in a big room, a trough),
  **archive** (scroll racks of pigeonholes, a reading table, a lectern), **lecture hall** (pews facing a lectern and a
  slate), **preparation room**, **ossuary** (bones stacked against the walls with a row of skulls, heaps of bones, an
  urn on a plinth), **apprentice's cell**.
- **Elemental chambers**: fire (a great fire pit, braziers), water (a fountain, wall fountains), air (a bound whirlwind
  in a ring of runes), earth (a ring of standing stones, or stones along the walls of a narrow room; boulders, rocks).

Circles are inscribed in the floor and kept clear of furniture and stairs (`circleSpot`); they are walked across, so they
do not block. Their kinds draw differently: summoning (a star), binding (a square seal, chains to iron rings), ward
(rings within rings, a hexagon), nexus, teleport (inward ticks and the letter).

**Ley lines** (`addLey`, switched off for now: the generator does not call it, so no map has them; the drawing, the key entry and the test stay ready for when they come back): inlaid in the floor of a circle's own room, as decoration. They used to run from the nexus to
every circle and working across the whole sanctum (the cheapest way over the grid, through doorways and halls), which
read as a trail threaded through the map rather than as part of any room. Now each circle (but a teleport circle, whose
letter is enough) and each scrying pool gets its own: a line from its rim out to each candelabrum, brazier, column,
standing stone or crystal round it in the room, or, where those are fewer than two or all stand to one side, four even
spokes toward the room's corners, as far as the floor runs clear. No line leaves its room, passes within a step of a
doorway or crosses furniture. They are drawn as before: a faint glow in the floor, clipped to the floor and kept out of
the circles, under the furniture and walls. `check-arcane.js` checks that each starts on a circle's rim and stays in
its room, clear of doorways.

**Spiral stairs**: every stair in a sanctum winds round a newel post, the landing open toward the room, the arrow
following the turn (the far treads dark going down). **Rifts**: a chasm in a sanctum glows from below along its middle,
with stones floating over it (their shadows far below) and motes rising, kept off the bridges.

## Room numbers are placed last

Furnishing, columns, level changes and set pieces no longer keep clear of room numbers. Once everything else is in
place (`placeLabels`), each number goes on the clearest floor nearest where it would like to be (the room's middle; the
walk of a ring room or round a pool): its text and a little room round it clear of every piece, column, statue, stairs,
ledge and gallery edge, height label, doorway, water, chasm, lake and the room's walls, tested as boxes against each
piece's footprint. A rug under a number is allowed but avoided. A number on a symmetric map's axis stays on it, and a
mirrored room's number mirrors its twin's. Where no spot is wholly clear, the one with least in the way. An upper
chamber's "+15 ft" goes just below its number. This frees dining tables, summoning circles and the like to take the
middle of the room, where before the number had to be moved aside for them.

## Each piece decides how it was left, as it is placed

When the furnishings are done (the end of `furnish`), every piece gets its own seed, and every loose piece decides
whether it stands square or a little turned: about half square, the rest turned a few degrees (free-standing pieces up
to about 7-11 degrees, tables less, pieces against a wall at most about 3; round things like barrels, pots and sacks any
way round). Drawing only reads what was decided: how a table's chairs are drawn up, the state of a bed, the spines on a
bookcase, the coins in an open chest all come from the piece's own seed, not from where it stands, so two like pieces
are never drawn alike. A seed still gives the same map every time. In a symmetric map a mirrored room's pieces turn the
mirror way.

## Manor house: a building, not a dungeon

A manor's rooms always share walls (whatever the layout setting): no halls or tunnels through rock. Where the plan would
need one to join every room, it is laid out again (the same way each time for a seed) until none is needed. Its way in
is a front door (double where the wall allows) in an outer wall of the entrance room, with open ground straight out to
the map's edge; extra entrances are side doors the same way ("Door to the outside" in the key). No river, chasm or
flooded room runs through a house. `check-themes.js` checks all three.

### The foyer

The front door is set in the middle of an outer wall of a room fit to greet visitors (plain-shaped, modest in size, near
the heart of the house), and that room is always the foyer (room 1). It is furnished in one of four ways: a vestibule
(small: a mat, a bench or a trunk, a lantern), an entrance hall, a stair hall (the staircase up on the wall facing the
door, as near its middle as the doorways allow, candelabras either side) or a grand foyer (the stair, a statue on its
plinth facing the door, urns on plinths flanking the way in). Every one has a coat stand either side of the door and,
in all but the vestibule, a runner in from the door (to the foot of the stair), portraits on the side walls, a console
table, sometimes a settee, and a chandelier.

## Symmetry is construction, not furnishing

A symmetric layout mirrors the building: walls, room shapes, doorways, level changes, columns, pillars built into the
walls, and pools, basins, fountains, wells and fonts that were built with a room by its plan (a court's fountain, a
hub's pool), and lakes. Furniture and props are each room's own: mirrored rooms choose their own purposes, rooms on the
axis are furnished freely, and a twin's furniture that would stand on a copied column, pool or rise is taken away.

## Pillars, wall pillars, plants, fountains and armour

- **Pillar shapes**: round, square, octagonal, clustered (a shaft with four engaged shafts) or fluted. Every pillar in a
  room (and its mirrored twin) shares one shape, picked from the theme's leanings: holds and fortresses square, temples
  fluted and clustered, manors fluted, sanctums octagonal and clustered, tombs square.
- **Pillars built into the walls** (pilasters): construction, laid out before any furniture. In plain rectangular rooms
  (more often in temples, manors, sanctums and holds; never in caves, mines or sewers) and halls planned with them, they
  stand on the grid lines between squares in equal bays on the long walls (all four in a square room), the same on
  opposite walls, never beside a doorway; half the room's pillar shape (half-round, or square-cut, or with a chamfered
  face). Wall pieces fit between them: never across one, and shortened evenly where one stands at an end.
- **Plants**: ferns, palms, pots of flowers and small potted trees, in corners (drawn in toward the corner), and planter
  boxes along walls. As many as the theme runs to: manors most, then sanctums and temples, a few in classic dungeons and
  fortresses. In parlours, libraries, bedchambers, dining halls, picture galleries, foyers, studies, audience chambers.
- **Fountains**: round, octagonal, four-lobed or square; a rim, the water with its ripples, a pedestal with its upper
  bowl and spout. At the heart of courtyards and hubs (built with them), in conservatories and some grand foyers; wall
  fountains (a half basin under a carved head) in conservatories and as the lavabo of a temple vestry.
- **Suits of armour** on their stands, facing a way, a halberd held upright: lining great halls in fortresses, holds and
  manors, between the paintings of a picture gallery, flanking a grand foyer's way in or a throne, a pair in a war room,
  an officer's own harness, on stands in armouries, and standing guard at doorways (fortresses most).
- **Conservatory** (manors and sanctums): a fountain in the middle or one in the wall, planters along the walls, potted
  trees and palms in the corners, a settee.

## Ways in, by theme

Every theme has its own kinds of way in (`ENTRY`), weighted for the main way in and for the others (the Entrances
setting asks for one to three), and the main way in leads into a room fitted out as an entrance:

| Theme | Main way in | Other ways in | Entrance room |
|---|---|---|---|
| Classic | stair, stair passage, built tunnel, gate | built tunnels, stair passages, stairs, a secret passage | guardroom |
| Tomb | sealed great door down a passage, stair passage | robbers' rough tunnels breaking through a wall, a secret way | antechamber |
| Dwarven hold | great gate down a wide passage | built tunnels, stair passages, stairs | gate hall |
| Temple | great doors down a processional way, stair passage | stair passages, a side passage, a secret way | narthex |
| Natural caverns | winding cave passage, a shaft from above | cave passages, shafts | (a cave) |
| Monster lair | wide cave mouth, cave passage | cave passages, a mouth, a shaft | (the den's mouth) |
| Mine | adit (wide, straight or bending), a shaft | adits, shafts | pithead |
| Sewer | manhole and ladder, outfall culvert behind a grate, stair passage | manholes, outfalls | junction |
| Fortress | gate in the outer wall | sally ports, a secret escape | gate hall |
| Manor house | front door | side doors | foyer |
| Arcane sanctum | stair, great doors, an arrival circle | an arrival circle, secret passages, stairs | anteroom |

Kinds: a **stair** up in the room; a **stair passage**, a short built passage with steps up out of the level at its far
end; a **built tunnel**; a **gate** (great doors or a portcullis) in a building's outer wall or at the mouth of a passage,
two squares wide where the theme runs to it; a **door** or **sally port** in an outer wall; a **cave passage**, winding
through the rock (the cheapest way out with turns cheap and each square's cost rough, so it wanders) and drawn as a
natural tunnel; a **cave mouth**, a wide natural tunnel; **robbers' tunnels**, rough and winding, breaking through a wall in
a ragged breach; a **secret passage** behind a secret door (rough and winding in a tomb); an **adit**; an **outfall**, a
culvert barred by a grate (a sewer's channel runs down it); a **shaft** or **manhole** from above with its ladder (in a
mine with its windlass overhead); an **arrival circle** in the floor. A main way in tries the theme's kinds in weighted
order (in-room kinds in the first room, or for shafts and circles the nearest roomy one; passages from the first room or
the nearest that can reach out; doors and gates in a building from the room fit to greet visitors), falling back to a
stair; other ways in go far from the first, on other sides of the map.

Entrance rooms: a **gate hall** has guards either side of the gate (suits of armour, or a hold's ancestors in stone),
weapon racks, a bench, braziers; a **narthex** the holy water by the door, benches, a rack of candles, the god's image
facing the door; an **antechamber** guardians on plinths either side of the way in, braziers, urns on plinths, jars of
offerings; an **anteroom** the arrival circle (for a sanctum entered by magic) or a bench, a lectern with the visitors'
book, candelabras, a cloak stand; a **pithead** the clerk's tally table, lamp and tool racks, crates of gear; a classic
dungeon's way in leads into a guardroom, a sewer's into a junction, a manor's into the foyer.

(A star once marked the start; it was removed, as a star reads as an object on the map, not a marker.)

## Cave shapes and sizes

Caves come in five styles, picked by the theme (`caveStyles`): **chamber** (the lumpy blob), **gallery** (a long
winding cave, 10-18 squares, along a wandering spine that swells and narrows, with side pockets), **lobed** (a central
chamber with two to four arms reaching to the walls), **twin** (two chambers joined by a narrow neck) and **grand** (a
vast cavern of many lobes, 13-17 by 11-15, with pillars of living rock standing in it, hatched like the rock outside;
one to a level). Every cave's walls are rough (bulges and dents, not circles) and broken by small nooks and crevices
pushed out from the floor's edge. Natural caverns lean to galleries, lobed and twin caves and are a little larger;
lairs keep more chambers; a mine's chambers stay mostly hewn chambers with some galleries. The median cavern floor rose
from about 39 to 59 squares, the largest from 78 to about 160. Cave outlines are worked out once per shape and tested
against boxes first, so the larger caves generate in about the same time as before.

## Cave ledges: curving cliffs, ramps left blank, steps down the face

Hachure maps mark a slope with strokes down its steepest fall, packed close where it is steep, and leave gentle ground
blank (Lehmann's system; see Wikipedia, "Hachure map"); battle-map cliff tutorials (Fantastic Maps) likewise read
close-set edge lines as a sheer drop and spread ones as a gradual rise. So:
- **Cliffs curve**: walked out both ways from a point in the cave, the heading bending steadily (a sweep, sometimes an
  S) and wavering until it meets the cave wall, never looping back. A big cave may step down more than once: two cliffs
  (three in the largest), each a square and more from the others.
- **A ramp is blank floor**: a gap 1.75-2.5 squares wide where the cliff dies away. At each side the cliff's top line
  curls back into the high ground and its hachures shorten to nothing round the curl. Scree is the same gap strewn
  with loose stones.
- **Steps run down the face**: a flight from the cliff's top edge straight down the fall to the low floor, its treads
  across the fall (along the cliff), narrowing toward the bottom as every flight on the map does.
- **Slivers**: rough cave lumps that don't quite meet could enclose a crumb of rock inside a cave, drawn as a black
  wedge of wall; any enclosed pocket under a square in area is now floor.

## Ladders up cliffs, kitchens, laid tables and trap doors

- **Ladders**: a quarter of cave cliffs are climbed by a ladder set against an unbroken cliff: two rails from the top
  edge down past the foot of the face onto the low floor, rungs across, the feet splayed a little ("Ladder up a cliff"
  in the key). The ways across a cliff are now ramps 3 in 8, steps and ladders 2 in 8 each, scree 1 in 8.
- **Kitchens** have, besides the hearth with its cauldron, the domed oven, the work table, the dresser of plates and
  jars of oil and grain: a **cooking range** of brick (fire holes, pots on some, the fire door) in larger kitchens, a
  **sink** (a basin of water and a jug) and a **chopping block** (a round of trunk, its rings, a cleaver in it).
- **Laid tables**: dining tables are laid for a meal three times in five: a plate (or a bowl) and a cup at most
  places, a dish of food in the middle of long and large round tables.
- **Trap doors** (boards, strap hinges, a lifting ring) on open floor, now and then: kitchens, storerooms, wine
  cellars, smugglers' holes (half of them), larders, cells and maintenance rooms, rarely guardrooms, studies, quarters,
  dining halls and bedchambers. Never in a doorway's lane; they don't block the way.
- Cave formations (stalagmites, crystals, fungus) keep inside rough cave walls that dent in close.

## No overhead objects

Objects hung overhead and drawn dashed (chandeliers, the bell in a bell tower, the cap beams of a mine's timber props,
the windlass over a mine's entrance shaft) read as something standing on the floor, so they are no longer drawn. A
bell tower's ringing chamber shows the bell rope's end coiled on the floor instead; mine props are their two posts.
Galleries, catwalks and shafts up stay dashed: they are architecture, a floor or an opening above, not objects.

## Floors

- **Flagstones**: courses half a square deep, stones of mixed lengths (a third of a square to a square and a quarter)
  laid broken-bond across the grid, corners a little out of true, some shaded or cracked.
- **Cobbles**: small rounded setts, about seven to a square in staggered rows, packed close, each a little lumpy.
- **Dungeon tiles**, a square each or four to a square: square-cut stone on the grid with a mortar joint; some
  cracked, some with a corner broken off, the odd tile missing (its bed of earth and grit showing).

## A working mine's clutter

Mine battle-map sets carry carts, track, timber props, lanterns, picks and shovels, buckets, wheelbarrows, boulders and
rubble, ore heaps, barrels and crates; the mine already had the first four. Now every chamber (busiest on a sorting floor
or at the pithead, sparsest in an office or bunkhouse) gets boulders fallen against the rock (the bigger ones block
sight), loose rocks, picks and shovels left lying by the wall, buckets (of ore, water, or empty), a wheelbarrow (laden or
not), now and then an ore heap glinting with metal, and crates and barrels of stores. A cave's walls are its edge squares
(a usable square beside one that isn't). Along the drifts, by the wall and off the rails and props: a bucket, a pick or
shovel, a few rocks. Nothing stands on the track or in a doorway's lane.


## Sewers: one run of water, rooms off to the side

Fantasy sewer maps (2-Minute Tabletop's sewer sets, the Roll20 and Dungeonscrawl sewer battle maps, the ProFantasy
forum's sewer threads) agree on a shape: the main lines are long, narrow tunnels following the streets above, water
running down a channel with a walkway either side, the channels meeting in junction chambers; the interesting places
are off to the side and dry, a cellar broken into, a smugglers' store, a thieves' den, a cult's shrine, reached by a
side passage or a hidden door. Pipes come in through the walls, grates take water down, planks cross the channel.

- **Layout**: tunnels four squares longer, rooms a size smaller, always rooms joined by halls (a "mixed" or "shared"
  layout becomes halls), extra links at least 45%, so the tunnels form loops.
- **One network of water** (`addRails(map, true)`, the mine's track network laid in water). Every tunnel and every room
  between two wet tunnels carries it; side branches are peeled off from their far ends in (a room with one way in, and
  any passage or room whose only other way leads to side rooms), so a whole hidden complex hanging off one tunnel stays
  dry. A plan with almost no loops would be peeled bare, so there only end rooms and the passages to them are dry. The
  water passes any door type: a door, locked or secret door, or one-way door it runs through becomes an archway or a
  grating; a door into a dry side room is made secret three times in ten. It never runs over a bridge.
- **Flow**: counted down to an outfall (an exit off the map) or, without one, to a drain at the dead end farthest from
  the way in. Chevrons in the water point downstream on straight runs.
- **Ends**: a channel that stops at a wall comes in from a pipe in it (water rings below the mouth); one that stops in
  open floor, and the lowest point, drains down a round grate.
- **Dressing the water**: a square grate where channels meet, sluice gates across some tunnel runs, small pipes in the
  tunnel walls trickling into the channel, planks across it in each junction chamber (on a straight run, away from the
  doors and the number). Room numbers keep off the water; furniture keeps off the channel squares.
- **Rooms**: plain rooms the water runs through are junctions (a pipe run along a wall with a valve wheel, sometimes a
  ladder up; a dry junction keeps its great floor grate). Dry rooms: thieves' den (bedrolls, table and stools, chests,
  a weapon rack, a brazier), hidden shrine (altar between candles, a circle on the floor, bones, a bench), cellar
  (barrels, a wine rack or shelves, crates, the ladder up to the house above), rat nest (refuse heaps, nests, bones),
  smugglers' hole, maintenance room (its pipes and valves), store.
- **New symbols**: pipe with valve wheel, refuse heap, inflow pipe, round drain, planks; key entries for each.
- **Rooms sharing walls**: with every room reached by a tunnel, too many links were a square or two of tunnel between
  two rooms. A sewer now takes the mixed layout with most links tunnels: at the default setting about three in ten
  rooms open straight into a neighbour through a shared wall (the halls-and-walls slider moves that between six in ten
  and none, and the "halls" layout keeps it all tunnels). A door in a wall between two rooms is an archway or a barred
  gate most of the time (the theme's `wallDoors`: archway 42%, gate 28%, door 16%, secret 10%, locked 4%); where the
  channel runs through one, a grating lies on either side of the doorway so the walkways meet through it. Dry side
  rooms sharing walls make the hidden complexes the research called for: a run of cellars and dens off one tunnel.
- **Wide tunnels and walkways** (`widenTunnels`, sewer only, before the water is laid): a straight tunnel of four
  squares or more is widened to two or three squares along most of its length (long runs more often to three), the
  added squares on one side or both. A widened stretch is at least two squares long, never touches a room, a door
  across the tunnel or an exit, and never reaches another tunnel. The channel keeps to the tunnel's first row, so the
  new squares are walkway beside it; the water widens where there is floor beside it (a third of a square in a
  one-square tunnel, half in a two-square, nearly three quarters in a three-square), tapering between.
- **Cisterns**: a big junction room (five squares or more on its short side) is a cistern six times in ten: a
  rectangular basin, or a round one in a round room, with a walkway one square wide all round it, an outer kerb line,
  and, on a side with no channel, a small platform with a ladder down into the water. The water in its room is laid
  again once the basin is chosen: every channel that reaches the room runs straight across the walkway into the basin
  (one turn at most, from a doorway at a corner), and the channels join under the water, so the cistern is fed by the
  tunnels and feeds the ones leaving it; none runs along the walkway past it. Seven times in ten a pipe through a bare
  wall pours straight into the basin as well. Its room is labelled a cistern (pipe runs, a ladder up, a lantern); no
  planks cross it. The flow is counted after this, so it runs through the basins.
- **Settling pools**: in a smaller junction room, four times in ten, the channel widens into a round pool on the
  square nearest the room's middle that has floor all round. Furniture, numbers and raised floors keep off the pool
  and the squares round it.
- **Timber decks**: on straight channel in a tunnel three squares wide, a broad deck on posts over the water, eight
  squares or more from the next.
- **Gratings between walkways**: a room or a wide stretch of tunnel with walkways is often joined to the next by a
  square or two of tunnel too narrow for one, where the channel filled the passage and the way on went through the
  water. There the channel now runs under an iron grating (darkened water, bars, a frame), so a party walks from
  walkway to walkway. The grating runs on one square into the room or wide tunnel at each end, so its sides meet the
  walkways there (it stopped at the doorway at first, leaving open water between it and them). Where channels cross
  the walkway round a cistern they run under a grating too, so the walk round the basin is unbroken. Where channels
  meet (off a settling pool) the crossing is grated, an arm a square down each channel: a tee or a cross. A square of
  open water between two gratings, or a meeting of channels two of which are grated, is grated too, and planks beside a
  grating are dropped, so the gratings join up. They are drawn as one piece: one width throughout (0.86 of a square),
  bars across the flow on straight squares, a square of lattice at a bend, tee or cross, and the frame only round the
  outside, closed where open water or a basin begins. Only those joints are covered: a long narrow tunnel keeps its open channel and the ledges beside it, the
  tight runs the sewer is built round. A T-junction square that is such a joint is covered instead of its small grate.
- **Pipes stand out**: an inflow pipe is drawn after the walls, so its dark iron barrel and rim sit over the wall line
  with a shadow under them, as wide as the channel it feeds. Small trickle pipes are drawn after the walls too.
- `check-sewers.js` checks the network on 50 sewers: one piece every time, about 42% of rooms dry. It also checks that
  nothing blocking or stairs stand in a cistern or pool, that a cistern keeps its walkway all round, that no pool's
  water reaches a door, that each cistern room is labelled one, that every channel reaching a cistern's room runs into
  the basin and none along its walkway, that every settling pool lies on the channel,
  that no single narrow square between two walkways is left open, that each grating
  runs on to the walkway at both ends, that no channel crosses a cistern's walkway uncovered, and that
  every meeting of channels off a pool is grated.
