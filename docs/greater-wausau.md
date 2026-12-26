# Greater Wausau in Explore

Open **M → Town routes → Greater Wausau**. Tap an amber dot or choose a destination from the list. The list makes it easier to select adjacent downtown stops on a phone. **Wausau** returns to Third Street near the 400 Block. **Game trails** lets you place your own GPS pin. **Journal → Outings → Travel to Weston** starts near the east end of Schofield Avenue.

## What the map represents

The new streets cover about 26.4 km of driving in the game. The main route runs south on Grand Avenue through Schofield, then east on Schofield Avenue into Weston. Other routes include Camp Phillips Road, Rib Mountain Drive, Stewart Avenue, sections of US 51 and WIS 29, and the Weston Avenue roundabout at Alderson Street. The local map has 14 destinations, including eight hand-built landmarks.

The street layout and building locations use a snapshot of public data. The original 400 Block, ski hill, quest sites and northern route remain compressed. Grand Avenue bends around Pine Junction. The smaller side streets, shorelines, highway ramps and crossings are simplified. A crossing on the map does not always allow a GPS turn. The original regional road toward Hatley still has a Weston exit marker. For the full drive to Weston, follow Grand Avenue.

Building positions and sizes come from 1,422 selected footprints plus eight modeled landmarks. Most buildings have a simplified rectangular outline. Windows, roofs, shop names, traffic light timings, parked vehicles, private houses and the family driveway are artistic interpretations. Imagery dates vary and can predate recent construction. This is a game map and should never be used for travel directions.

## Data and coordinates

- The street control points in [metro-plan.js](../site/lib/metro-plan.js) were reduced by hand from the [2025 Census TIGER/Line files](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html) for Marathon County, Wisconsin. The source layers were [roads](https://www2.census.gov/geo/tiger/TIGER2025/ROADS/tl_2025_55073_roads.zip) and [area water](https://www2.census.gov/geo/tiger/TIGER2025/AREAWATER/tl_2025_55073_areawater.zip). The river south of the old valley uses a reduced set of bank widths in [metro.js](../site/lib/metro.js).
- Local references include the [Weston zoning map](https://www.westonwi.gov/DocumentCenter/View/1339/ZoningMap), [Weston public works projects](https://westonwi.gov/482/Public-Works-Projects), [Second Street reopening](https://greaterwausau.org/second-street-is-now-open-to-two-way-traffic/) and [Foundry on 3rd](https://jla-ap.com/project/foundry-on-3rd/). The former downtown mall site uses the hand-built landmarks.
- [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) supplied the building data, US quadkey `030222000` from the February 2026 release. The generated [metro-lots.js](../site/lib/metro-lots.js) is distributed with the [CDLA Permissive 2.0 agreement](../site/vendor/CDLA-Permissive-2.0.txt). The [dataset index](https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv) can change when a new release appears.

East is positive X and south is positive Z. The starting projection is about one game metre per four real metres. It uses `x = 176 + (longitude + 89.6274) × 19700` and `z = -336 + (44.96037 - latitude) × 27800`. The building generator applies the same eastward bend around Pine Junction. Existing game areas have their own scales.

## Updating the layout

The game loads the checked-in modules locally. Playing requires no GIS tools, network map calls or API keys.

1. Edit street points in [metro-plan.js](../site/lib/metro-plan.js). Repeat an exact coordinate pair wherever drivers can turn between streets. Each width is the half-width of the pavement in game metres. Keep the one-way roundabout points in travel order.
2. When changing a landmark, move its entrance, map stop and parking apron together. Keep scripted family addresses and the outing path in [weston.js](../site/lib/weston.js) aligned.
3. Regenerate nearby lots after moving roads, landmarks or sled trails. From the repository root, use Node 20 and Python 3.12 with Shapely 2.2.0. The commands below use the pinned [source tile](https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=UnitedStates/quadkey=030222000/part-00186-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz).

```sh
python3 -m venv /tmp/northwoods-geo
/tmp/northwoods-geo/bin/python -m pip install shapely==2.2.0
curl -fL 'https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=UnitedStates/quadkey=030222000/part-00186-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz' -o /tmp/wausau.gz
echo 'de141524d0aeff150b6249d38af540bbdf7baf43911bdc2181f948b198bf4018  /tmp/wausau.gz' | sha256sum -c -
/tmp/northwoods-geo/bin/python scripts/metro-buildings.py /tmp/wausau.gz
node --test tests/metro.test.js tests/gps.test.js
npm run test:browser -- --gps --gps-webgl --outings --annabelle
```

The generator excludes overlapping lots, streets, reserved areas, sled corridors and small outbuildings. It limits building heights and leaves space for alleys. The tests check clearance, road grades, roundabout direction, river crossings, a complete Viper trip from Third Street to Annabelle Court, and migration from the old Weston layout.
