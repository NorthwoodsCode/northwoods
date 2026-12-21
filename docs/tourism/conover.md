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

## Next local review

- [ ] Confirm the current shape, color and placement of the Energy Mart sign and canopy with a recent public-facing photo.
- [ ] Confirm the current department names on the Jensen-Akins gables and how the yard changes in winter.
- [x] Model the red-lettered Town Park sign, the log Pioneer Creek trail sign and the brick Conover Center entrance from the [town plan photographs](https://www.ncwrpc.org/wp-content/uploads/Conover_Comp_Plan_021022.pdf#page=1).
- [ ] Verify which signs a visitor sees on the approach to the hill.
- [ ] Check the view from the [Town Park](https://www.conover.org/forests/parks/) hill toward the rink and warming area. Place the rail trail entrance and the park buildings from that viewpoint before replacing the remaining cabin scenery.
- [ ] Ask a resident which view they can recognize before reading the title. Check sightlines again in portrait and landscape after changing a building.

Scene code lives in [conover.js](../../site/lib/conover.js). The [stop list](../../site/lib/winter-lights.js) holds the captions, addresses and Chamber links. After changing the models, run `node scripts/render-winter.js` to refresh the stills for browsers without WebGL. The game does not request external maps or photos during the tour.
