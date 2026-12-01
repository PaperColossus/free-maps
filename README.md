# Paper Colossus Free Maps

Free battle maps from [Paper Colossus](https://papercolossus.com), made with [Tabletop Canvas](https://papercolossus.com/pages/tabletop-canvas).

Download them from the [Releases](https://github.com/PaperColossus/free-maps/releases) page.

## Maps

| Map | Size | Levels |
| --- | --- | --- |
| [Hedge Witch's Cabin](https://github.com/PaperColossus/free-maps/releases/tag/hedge-witchs-cabin) | 15 × 15 squares, 140 px per square, 300 DPI, gridless | Ground, Basement (day and night) |

## Dungeon Sketcher (experimental)

[`dungeon-generator/index.html`](dungeon-generator/index.html) is a browser-based dungeon map generator. Open the file in a browser; it needs no build step or server. It loads the MIT-licensed polygon-clipping library from jsDelivr and still works, more slowly, without it.

- **Layout:** seed, number of rooms, planned groups (14 kinds of purpose-built room clusters such as a basilica, crypt, barracks, courtyard, gatehouse or vault, each furnished for its purpose), symmetry (asymmetric, partly symmetric, symmetric), paths (branching, mixed, or looping, where loops close through shared walls or short halls and the main loop may be gated by a locked door and key or a secret door), room size range, room shapes (circles with optional pools, half circles and apses, capsules, rounded rectangles, octagons, hexagons, diamonds, quatrefoils, keyholes, rooms around a solid centre, irregular hewn polygons, crosses, T and L shapes, caves), niches, water, rivers (crossed by bridges and fords only where needed), chasms (a drop across a room, crossed by a bridge or a natural rock span), flooded halls (water within a walkway round the walls, sometimes with a causeway), elevation (daises and free-standing platforms, sunken floors, terraces, cave ledges, steps and ramps in halls, pits and chimneys, and galleries overhead drawn dashed in naves, great halls, libraries, cloisters and large rooms, each reached by a flight, with catwalks between facing galleries and small upper chambers entered only from a gallery; optional height labels), entrances (one to three: passages off the map edge or extra stairs), extra loops, and door mix. Choose how rooms connect: rooms that share walls, rooms joined by halls, a mix of both, or scattered rooms with winding halls. Hall length and shape are adjustable.
- **Adventure structure:** linked levels (stairs, pits and shafts tagged with the level and room they lead to), named zones of rising danger, one-way doors and drops, and a Ruin slider for collapsed walls (breaches between rooms, drawn in the wall style, and passages choked by fallen walls). Click any door on the map to change its type.
- **Themes:** Classic dungeon, Tomb, Dwarven hold, Temple complex, Natural caverns (camps, grottoes of stalagmites and rimstone pools, fungus, crystals, magma rivers), Monster lair (den, nests, hoard, middens, claw marks), Mine (rough pick-cut chambers and drifts, an adit in from the surface, one track network through every chamber with curved corners, switches and buffer stops, timber props, ore carts, windlasses over shafts, powder stores, sorting floors) Sewer (water channels with walkways, grates, sluice gates, manholes, cisterns, smugglers' holes), Fortress (war rooms with map tables, training yards with dummies and archery butts, bunkrooms, officers' quarters, gatehouses), Manor house (a building of rooms sharing walls, entered by a front door; parlours by the fire, libraries, bedchambers with baths, picture galleries, wine cellars) and Arcane sanctum (summoning circles, an observatory, collections of specimens, laboratories, libraries). Each theme shapes the rooms, groups, doors, furnishings and names.
- **Furnished rooms:** ordinary rooms get a purpose (storeroom, kitchen, dining hall, guardroom, armoury, forge, workshop, laboratory, dormitory, prison, torture chamber, treasury, stables, audience chamber, trophy room, privy, well room, chapel with pews, private quarters, study) placed where it belongs, and furniture for it set out the way a decorator would: set pieces centred on their wall, centre pieces on the room's axis or before their set piece (the anvil before the forge), rows and pairs mirrored, every doorway's two squares kept clear, and nothing blocking the way between doorways. Columns stand in equal bays, mirrored, and never in front of a doorway. Everyday furniture includes bedside tables, bookcases (free-standing and on walls), kitchen dressers, sideboards, fireside armchairs and settees, low tables, bathtubs behind folding screens, coat stands, bunk beds, footlockers, writing tables and map tables. Room numbers are placed last, on the clearest floor near the middle of each room. Props include statues and gargoyles on plinths (facing into the room or watching a doorway), plinths bearing urns, busts, orbs or caskets, coffins (closed or open), pots, urns and amphorae of many sizes, broken pottery, crates of every size (stacked, long), and chests (plain, iron-bound, open with coins, coffers and trunks); tombs also have catacombs of coffins. Furnish rooms (Sparse, Normal, Full) sets how many stay empty.
- **Print:** a title cartouche, scale bar, compass rose and a key to the symbols each map uses.
- **Look:** wall style (solid ink, sketchy, outlined, stone in light, mid or dark tones, fine line), floor (plain, flagstones, planks, checker, cobbles), grid (lines, dots, none), surroundings (hatching, pen hatching, cross-hatch, stipple, solid rock, bare) and palette. Walls are centred on the grid. Shadows fall softly along every wall by default (a contact shadow with no direction, so rooms still read as roofed and underground), or can be cast from a chosen light direction for open-sky ruins. Shadow length is adjustable (long cast shadows fade toward their tips). Walls and every furnishing cast shadows; low pieces such as tables, beds and chests cast shorter ones than columns, statues and shelves. Changing the look never changes the layout.
- **Export:** PNG at 70 to 200 px per square.

The hatching technique (Poisson-disc points, Voronoi cells, a cluster of parallel strokes per cell) follows Watabou's approach for One Page Dungeon, as described by [Red Blob Games](https://www.redblobgames.com/x/1947-dyson-hatching/). The code here is a separate implementation. Room-shape ideas drawn from Brogue CE, Dungeon Crawl Stone Soup and NetHack are listed in [`dungeon-generator/DESIGN-NOTES.md`](dungeon-generator/DESIGN-NOTES.md).

## Terms of Use

- Free for non-commercial use: run them in your own games, at home or online.
- Don't sell, resell or redistribute the files. Link people to this page or [papercolossus.com](https://papercolossus.com/pages/tabletop-canvas) instead.
- Don't use the maps in anything you sell or charge for.

## Map Assets

These maps use art assets by Saki / [DnDungeon](https://dndungeon.com), used under the [DnDungeon Assets License](https://dndungeon.com/pages/dndungeon-assets-license) for their Core asset pack. Paper Colossus is not affiliated with or endorsed by DnDungeon.

© 2026 Paper Colossus, LLC.
