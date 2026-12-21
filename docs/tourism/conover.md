# Conover from U.S. 45 to County K

Open [Light the Way](https://northwoodscode.github.io/northwoods/#winter-lights/conover) and choose **Explore Conover**. Drag sideways or use the arrow keys to turn, and select **Zoom in** for a closer look. **Previous** and **Next stop** move between scenes. **Back to trail** or Escape returns to Timber. The tour is optional and has no effect on stamps or mission progress.

| Energy Mart | Jensen-Akins | Conover Fire & Rescue |
| --- | --- | --- |
| ![White fuel canopy and the hanging sign](../../site/assets/winter-mart.webp) | ![Paired gables and blue entrance](../../site/assets/winter-hardware.webp) | ![Five apparatus bays and the fire engine](../../site/assets/winter-hall.webp) |

## How the town fits together

The [2025 Vilas County aerial](<https://maps.vilascountywi.gov/vilasgis/rest/services/CachedMaps/AirPhoto_2025/MapServer/export?bbox=-89.264,46.044,-89.246,46.0535&bboxSR=4326&imageSR=3857&size=1512,1152&format=jpg&f=image>) shows two stretches of County K meeting U.S. 45 at different points. The highway runs roughly north through a wooded corridor with scattered yards, driveways and utility lines. Energy Mart is on the west side. The hardware store stands farther north across the highway. County K East leads toward the park and the fire hall. Look at the [US 45 detail](<https://maps.vilascountywi.gov/vilasgis/rest/services/CachedMaps/AirPhoto_2025/MapServer/export?bbox=-89.2617,46.0444,-89.2553,46.0485&bboxSR=4326&imageSR=3857&size=1152,1060&format=jpg&f=image>) and [County K detail](<https://maps.vilascountywi.gov/vilasgis/rest/services/CachedMaps/AirPhoto_2025/MapServer/export?bbox=-89.2517,46.0478,-89.2455,46.052&bboxSR=4326&imageSR=3857&size=1100,1072&format=jpg&f=image>) with north at the top.

Each view faces its building. The player changes viewpoints without crossing traffic. The lantern path to the hill remains a fictional shortcut. A stop in the game does not imply public access to the fire station or a partnership with the businesses.

## Evidence and interpretation

References checked December 20, 2026. The game uses original geometry, lettering and materials. All winter lighting, dimensions, snow conditions and camera distances are artistic estimates. The photos span different years.

* **[Energy Mart, 4127 U.S. 45](https://www.conover.org/directory-members/listing/energy-mart/)**. The [Chamber exterior photo](https://www.conover.org/wp-content/uploads/2018/06/EnergyMart1.jpg) shows a low roof, brown siding above a stone base, two dispensers, a white canopy, a bench and ice cabinets. A [winter roadside view](https://s9.localdatacdn.com/wi/conover/2514075/original/zE5RykLqGj.jpg) in the [local photo listing](https://www.loc8nearme.com/wisconsin/conover/energy-mart/2514075/) shows the braced frame and hanging sign with Jensen-Akins visible across the road. The model turns the sign toward the viewer. Fuel prices are omitted.
* **[Jensen-Akins Hardware & Appliance, 156 U.S. 45](https://www.jensenakins.com/locations/conover)**. The [business’s exterior photo](https://www.northernwidockandlifts.com/wp-content/uploads/2023/09/jensen-akins-conover-wi.jpg) shows twin gables, a blue Home Center entrance, outdoor stock, a trailer and aluminum frames. The [county close-up](<https://maps.vilascountywi.gov/vilasgis/rest/services/CachedMaps/AirPhoto_2025/MapServer/export?bbox=-89.2591,46.04645,-89.2575,46.0475&bboxSR=4326&imageSR=3857&size=766,720&format=jpg&f=image>) shows two connected wings of unequal depth. The [Chamber](https://www.conover.org/directory-members/listing/jensen-akins-hardware-appliance/) confirms rentals and dock sales. Use Jensen-Akins on signs. The store and Chamber listings do not identify it as Jenkins Ace.
* **[Conover Fire & Rescue, 4661 County Road K East](https://www.conover.org/directory-members/listing/conover-fire-rescue-department/)**. The [department aerial](https://www.conover.org/wp-content/uploads/2023/10/cfd-station-areial-1024x768.jpg) shows red vertical siding, a pale roof with dark green trim, five bays, a white side door and the apron. The [2022 town plan cover](https://www.ncwrpc.org/wp-content/uploads/Conover_Comp_Plan_021022.pdf#page=1) shows the ribbed brown doors, two small windows per bay and yellow bollards. The game imagines the parked engine and volunteer. The smaller hall in Mission 1 uses the same design.

Choose **Walk through town** in a landmark view to enter the [connected seasonal walk](northwoods-journey.md). The three original views remain available for close inspection.

## Placing the connected walk

The [Conover layout](../../site/lib/conover-layout.js) uses metres east and south of **46.0457731° N, 89.2591111° W**, on U.S. 45 opposite Energy Mart. North is up. These are rounded traces of road centers and roof edges from the county imagery above, checked December 20, 2026. At this latitude, one degree of longitude spans about 77.4 km and a degree of latitude about 111.1 km. Use the north-up crop bounds and image dimensions to reproduce the offsets. They are estimates for scene design.

| Reference point | Approximate metres east, south | Game X, Z | Shape or direction |
| --- | ---: | ---: | --- |
| Energy Mart storefront | −40, 0 | −21, 0 | About 18 × 8 m, canopy facing east |
| Jensen-Akins storefront | 39, −134 | 30, −33 | West-facing. About 41 m across, north and south wings roughly 27 m and 50 m deep |
| County K West | 7, −205 | 2, −45 | T junction on the west side |
| County K East | 64, −604 | 14, −133 | T junction after the northward bend |
| Road by park access | 486, −595 | 107, −131 | Park to the south |
| Conover Center front | 653, −549 | 143, −101 | North-facing, two offset wings spanning about 41 × 30 m |
| Fire hall front | 712, −562 | 182, −106 | Five doors facing north, about 25 × 19 m, smaller buildings behind |
| Possible crest | 451, −259 | 99, −57 | Looking north toward the clearing. Illustrative |

Long gaps use 22% of the traced distance, rounded to whole game metres. The stretch between the two County K junctions shortens from about 400 m to 89 m. The road widths, entrances and forecourts need more space than that scale allows. The layout shifts the four storefront and civic building fronts after scaling, and the models use approximate dimensions. For example, the hardware store is about 30 m wide in the game with 17 m and 32 m wings. The brick Center and fire hall retain nearly full-size fronts. The local map shows the game paths and the points where Timber stands. The tail ends of roads, paths and old rail alignment are illustrative. Never use this map for directions.

The [park aerial](<https://maps.vilascountywi.gov/vilasgis/rest/services/CachedMaps/AirPhoto_2025/MapServer/export?bbox=-89.258,46.045,-89.249,46.0515&bboxSR=4326&imageSR=3857&size=1200,1245&format=jpg&f=image>), [2013 contours](<https://maps.vilascountywi.gov/vilasgis/rest/services/CachedMaps/2013_Topography/MapServer/export?bbox=-89.255,46.047,-89.251,46.0515&bboxSR=4326&imageSR=3857&size=620,1000&format=jpg&f=image>) and [2022 hillshade](<https://maps.vilascountywi.gov/vilasgis/rest/services/CachedMaps/2022_DEM_Hillshade_Colored_MIL1/MapServer/export?bbox=-89.255,46.047,-89.251,46.0515&bboxSR=4326&imageSR=3857&size=620,1000&format=jpg&f=image>) suggest a rise south of the clearing. The [Chamber guide](https://www.conover.org/forests/parks/) and [county visitor story](https://vilaswi.com/winter-fun-at-conover-town-park/) describe recreation at the park. The 7.1 m rise in the game, exact crest, rink position, warming shelter, pavilion and summer field are artistic choices. The lantern mission keeps its separate, simplified course.

## Compare the same viewpoints

Open the [offline review page](conover-views/index.html) in a browser. Names stay hidden until you reveal them. Look at the scene first, write down what you recognize, then switch seasons and compare the earlier build. The form downloads a text file locally. It sends no responses. These are renders of the game with the interface hidden. Signs on the buildings remain visible.

| View | Evidence to check | Still uncertain |
| --- | --- | --- |
| [U.S. 45 looking north](conover-views/mart-winter.webp) | County aerial and storefront photos above. Fuel pumps on the left, twin gables farther ahead on the right, separate County K turns | Sign angles, trees, snowbanks and yard equipment |
| [County K East looking southeast](conover-views/hall-summer.webp) | Department aerial and town plan. Compare the five doors, apron and separation from the brick building | Current paint, vehicles, landscaping and the view from the road |
| [Hill looking north](conover-views/hill-winter.webp) | Terrain references and park guides above. Look at the fall of the ground toward the park | Actual sightlines, signs, tree line, rink and shelter |

Run `node scripts/render-journey.js --review` to refresh the six current frames. The six `-before.webp` files preserve the earlier build. The camera uses the same offsets from each stop in both seasons and follows the revised hill orientation. Run `node scripts/render-journey.js mart hardware grade pioneer park hill center hall` to refresh the eight Journey illustrations.

## Next local review

- [ ] Confirm the current shape, color and placement of the Energy Mart sign and canopy with a recent public-facing photo.
- [ ] Confirm the current department names on the Jensen-Akins gables and how the yard changes in winter.
- [x] Model the red-lettered Town Park sign, the log Pioneer Creek trail sign and the brick Conover Center entrance from the [town plan photographs](https://www.ncwrpc.org/wp-content/uploads/Conover_Comp_Plan_021022.pdf#page=1).
- [ ] Verify which signs a visitor sees on the approach to the hill.
- [ ] Check the view from the [Town Park](https://www.conover.org/forests/parks/) hill toward the rink and warming area. Place the rail trail entrance and the park buildings from that viewpoint before replacing the remaining cabin scenery.
- [ ] Ask a resident which view they can recognize before reading the title. Check sightlines again in portrait and landscape after changing a building.

Scene code lives in [conover.js](../../site/lib/conover.js). The [stop list](../../site/lib/winter-lights.js) holds the captions, addresses and Chamber links. After changing the models, run `node scripts/render-winter.js` to refresh the stills for browsers without WebGL. The game does not request external maps or photos during the tour.
