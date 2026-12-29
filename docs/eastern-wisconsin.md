# Wittenberg and Antigo in Explore

Open **M → Town routes → Wittenberg & Antigo**. Pick a name or tap a dot on the map. Tap the same destination again to clear the route. On the eastern side of the world, **Town routes** opens this map first. **Northwoods & towns** brings back the northern routes.

## A drive from Weston

| Stop | What to look for |
| --- | --- |
| Hatley · County Y | Take WIS 29 east out of Weston. Exit 185 crosses over the highway at County Y. The original Hatley camp and trail keep their saved positions. |
| Wittenberg | Take Exit 195 south to North Genesee Street. Turn onto Grand Avenue for the village storefronts. |
| Walls of Wittenberg | Park near Webb and Vinal. Walk past the Art Park sign to the sculpture, benches and lake mural. |
| Ho-Chunk Gaming | Take US 45 north of the interchange and turn onto Casino Drive. The road loops through the hotel drop-off. Leave the car, follow the crosswalk and walk through the doors on the west side. |
| Birnamwood and Aniwa | Follow US 45 past the farms. Take Birch Street into Birnamwood or Aniwa Road into Aniwa. |
| Antigo | Follow South Superior into town. The downtown pin sits at Fifth and Superior. |
| Langlade County Museum | Walk around the former library on the west side of Superior to find the steam locomotive, caboose and No. 440 sign. |
| Springbrook Trail | Walk north from Second Avenue. The boardwalk crosses the marsh and bends west. |
| Antigo · North side | Follow Neva Road toward WIS 64. Choose Wausau for the trip back via US 45 and WIS 52. |

Look for the gas station canopies in Hatley, Wittenberg, Birnamwood and Antigo. Park a damaged vehicle by the pumps and walk up to one to select **Repair vehicle**. Repairs are free.

### Inside the hotel and casino

The lobby and gaming floor share the outdoor world. Turn left for the front desk and Village Bar, or right for River’s Edge. A bowl of water or a meal restores Timber’s stamina. Walk up to any machine or table and use **E**, controller **B** or the touch prompt. Close the game to keep exploring from that spot. Follow the aisle west to the parking lot.

The seven games use the same free play chips and saved rounds as [Aurora Casino](../README.md#aurora-casino-in-watersmeet-michigan). Chips have no cash value. Robin hosts the Wittenberg floor. Megan B. still hosts in Watersmeet. The hotel tower, museum and shops are exterior landmarks. The lobby, gaming floor, bar and restaurant are accessible on foot.

## Scale and references

The eastern map has 12 destinations including Wausau and Weston. It adds about 27.2 km of road centerlines, counting ramps and both directions of divided highways. The town grids are more detailed than the stretches between them. Road lengths, grades, property lines, shop names, farm plots and the casino layout reflect the needs of the game. The murals, sculpture, staff and dialogue are original to Northwoods. Use the map for play only.

- [WisDOT highway maps](https://wisconsindot.gov/Pages/travel/road/hwy-maps/sth-map.aspx) and [WIS 29 project plans](https://trust.dot.state.wi.us/ftp/dtsd/hcci/plansandproposals/2021/08August_10/20210810024plan.pdf#page=29) informed the highway connections. [Road control points](../site/lib/east-plan.js) follow selected streets from the [2025 Census TIGER/Line files](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html) for Shawano (55115) and Langlade (55067) counties. [Spring Brook and Antigo Lake](../site/lib/east-land.js) use simplified Langlade County water outlines.
- The **Wisconsin** reference map uses [USGS GNIS populated places](https://www.usgs.gov/us-board-on-geographic-names/download-gnis-data). [geography.js](../site/lib/geography.js) records feature IDs and unscaled coordinates separately from the driving map.
- [Walls of Wittenberg](https://www.wallsofwittenberg.com/art-park/) describes Art Park access from Webb and Vinal. [Ho-Chunk Gaming Wittenberg](https://www.ho-chunkgaming.com/wittenberg/) provided the hotel and dining references. The interior and selection of games are fictional.
- The [Langlade County Historical Society](https://www.langladehistory.org/) describes the former Carnegie library, steam locomotive and caboose. The [City of Antigo](https://www.antigo-city.org/walking-trail/) describes the Second Avenue boardwalk. The game models a short section of the trail.

## Rebuilding the surrounding lots

[The generator](../scripts/east-buildings.py) selected 58 building outlines in Wittenberg and 478 in Antigo from [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) under [CDLA Permissive 2.0](../site/vendor/CDLA-Permissive-2.0.txt). It projects each town independently, simplifies each footprint to a rectangle and leaves room for roads, water, landmarks, parked cars and alleys. The [generated array](../site/lib/east-lots.js) ships with the game. Playing requires no GIS tools or external map service.

The two source tiles come from the February 2026 release. Download them in the order shown. The bake used Node 20, Python 3.12 and Shapely 2.2.0.

```sh
base='https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=UnitedStates'
curl -fL "$base/quadkey=030222001/part-00121-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz" -o /tmp/shawano.gz
curl -fL "$base/quadkey=030220223/part-00137-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz" -o /tmp/langlade.gz
python3 scripts/east-buildings.py /tmp/shawano.gz /tmp/langlade.gz
node --test tests/east.test.js
```

| Tile | SHA-256 of compressed file |
| --- | --- |
| Shawano | `c2f01489944ee07f3ddbc2a80e8a8e7f74af88678115f648dcc3aa29b433b940` |
| Langlade | `db4654b151e80852adc7111bae6b5dbc5eece8700dc12c42703cec1f99a9285f` |
