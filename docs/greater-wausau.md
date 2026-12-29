# Greater Wausau in Explore

Open **M → Town routes → Greater Wausau**. Tap an amber dot or choose a destination from the list. The list makes it easier to select adjacent downtown stops on a phone. **Wausau** returns to Third Street near the 400 Block. **Game trails** lets you place your own GPS pin. **Journal → Outings → Travel to Weston** starts near the east end of Schofield Avenue.

## What the map represents

The Greater Wausau network contains about 35.4 km of modeled road centerlines, counting both carriageways of the divided highway. The map has 15 destinations, including eight hand-built landmarks. Try these routes in Explore.

- From Third Street, follow Forest Street and Grand Avenue south. Bear left onto Schofield Avenue to reach Weston. The **Weston ↘** link at the edge of the regional map selects the same destination at Camp Phillips Road. The old turn on the Hatley route is labeled **Grand Avenue**.
- From South 17th Avenue, take West Thomas Street across the Wisconsin River to Grand Avenue. The river continues south past the den, two small islands and the Pine Junction area into the wider part of Lake Wausau.
- From either direction on WIS 29, take **Exit 173** for Camp Phillips Road. Four one-way ramps connect the two carriageways. Alderson Street, Birch Street and Camp Phillips Road cross on separate decks. Save and resume on either level.
- From Schofield Avenue, follow Camp Phillips Road north past Ross Avenue and the Municipal Center to cross the Eau Claire River. For the Mountain-Bay trailhead, turn north on Municipal Street instead.

The street layout and building locations use a snapshot of public data. Rib Mountain sits southwest of downtown, with the crest, chairlift, jump and base lodge in a smaller area than in reality. The original 400 Block, downtown river, ski hill, starting bay, quests and northern route keep their own scales. Thomas Street bends around the den. The river outlet curves around the farm and airfield. Grand Avenue bends around Pine Junction. The Hatley trail remains a compressed regional route. Smaller streets, bridge lengths, buildings, lanes and signal timing are approximate. Roads that cross on the map do not always permit a turn.

Building positions and sizes come from 1,515 selected footprints plus eight modeled landmarks. Most buildings have a simplified rectangular outline. Windows, roofs, shop names, traffic light timings, parked vehicles, private houses and the family driveway are artistic interpretations. Imagery dates vary and can predate recent construction. This is a game map and should never be used for travel directions.

## Data and coordinates

- The street control points in [metro-plan.js](../site/lib/metro-plan.js) were reduced by hand from the [2025 Census TIGER/Line files](https://www.census.gov/geographies/mapping-files/time-series/geo/tiger-line-file.2025.html) for Marathon County, Wisconsin. The source layers were [roads](https://www2.census.gov/geo/tiger/TIGER2025/ROADS/tl_2025_55073_roads.zip), [linear water](https://www2.census.gov/geo/tiger/TIGER2025/LINEARWATER/tl_2025_55073_linearwater.zip) and [area water](https://www2.census.gov/geo/tiger/TIGER2025/AREAWATER/tl_2025_55073_areawater.zip). [The shoreline generator](../scripts/metro-water.py) simplifies the banks, fills short gaps between mapped sections and joins the original valley. The terrain, GPS maps and vehicle surfaces sample the resulting rings locally.
- The [Weston corridor plan](https://westonwi.gov/DocumentCenter/View/7901/Schofield-Avenue-Corridor-Plan-Adopted-52421), [Marathon County trail directory](https://www.marathoncounty.gov/Home/Components/FacilityDirectory/FacilityDirectory/166/), [Weston medical center directions](https://www.marshfieldclinic.org/-/media/marshfieldclinic/files/locations/weston-medical-center/mmc-weston_campus_map.pdf#page=6) and [Wausau River Edge Parkway plan](https://www.wausauwi.gov/home/showpublisheddocument/3389/638163189829300000#page=45) inform the turns, trail access and river crossings.
- Local references include the [Weston zoning map](https://www.westonwi.gov/DocumentCenter/View/1339/ZoningMap), [Weston public works projects](https://westonwi.gov/482/Public-Works-Projects), [Second Street reopening](https://greaterwausau.org/second-street-is-now-open-to-two-way-traffic/) and [Foundry on 3rd](https://jla-ap.com/project/foundry-on-3rd/). The former downtown mall site uses the hand-built landmarks.
- [Microsoft Global ML Building Footprints](https://github.com/microsoft/GlobalMLBuildingFootprints) supplied the building data, US quadkey `030222000` from the February 2026 release. The generated [metro-lots.js](../site/lib/metro-lots.js) is distributed with the [CDLA Permissive 2.0 agreement](../site/vendor/CDLA-Permissive-2.0.txt). The [dataset index](https://minedbuildings.z5.web.core.windows.net/global-buildings/dataset-links.csv) can change when a new release appears.

East is positive X and south is positive Z. The starting projection is about one game metre per four real metres. It uses `x = 176 + (longitude + 89.6274) × 19700` and `z = -336 + (44.96037 - latitude) × 27800`. The building generator applies the same eastward bend around Pine Junction. Existing game areas have their own scales.

## Updating the layout

The game loads the checked-in modules locally. Playing requires no GIS tools, network map calls or API keys.

1. Edit street points in [metro-plan.js](../site/lib/metro-plan.js). Repeat an exact coordinate pair wherever drivers can turn between streets. Each width is the half-width of the pavement in game metres. Keep the one-way roundabout points in travel order.
2. When changing a landmark, move its entrance, map stop and parking apron together. Keep scripted family addresses and the outing path in [weston.js](../site/lib/weston.js) aligned.
3. Keep the crossing centers and bearings in [metro-crossings.js](../site/lib/metro-crossings.js) aligned with the divided section of WIS 29. Regenerate nearby lots after moving roads, shorelines, landmarks or sled trails. From the repository root, use Node 20 and Python 3.12 with Shapely 2.2.0. The commands below use the pinned [source tile](https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=UnitedStates/quadkey=030222000/part-00186-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz).

```sh
python3 -m venv /tmp/northwoods-geo
/tmp/northwoods-geo/bin/python -m pip install shapely==2.2.0 pyshp==2.3.1
curl -fL https://www2.census.gov/geo/tiger/TIGER2025/AREAWATER/tl_2025_55073_areawater.zip -o /tmp/area.zip
curl -fL https://www2.census.gov/geo/tiger/TIGER2025/LINEARWATER/tl_2025_55073_linearwater.zip -o /tmp/lines.zip
/tmp/northwoods-geo/bin/python scripts/metro-water.py /tmp/area.zip /tmp/lines.zip
curl -fL 'https://minedbuildings.z5.web.core.windows.net/global-buildings/2026-02-03/global-buildings.geojsonl/RegionName=UnitedStates/quadkey=030222000/part-00186-4feead82-d499-422b-94cb-c036c212127a.c000.csv.gz' -o /tmp/wausau.gz
echo 'de141524d0aeff150b6249d38af540bbdf7baf43911bdc2181f948b198bf4018  /tmp/wausau.gz' | sha256sum -c -
/tmp/northwoods-geo/bin/python scripts/metro-buildings.py /tmp/wausau.gz
node --test tests/metro.test.js tests/gps.test.js
npm run test:browser -- --gps
npm run test:browser -- --gps-webgl
npm run test:browser -- --outings
npm run test:browser -- --annabelle
```

The generator excludes overlapping lots, streets, reserved areas, sled corridors and small outbuildings. It limits building heights and leaves space for alleys. The tests check clearance, road grades, roundabout direction, river crossings, a complete Viper trip from Third Street to Annabelle Court, and migration from the old Weston layout.
