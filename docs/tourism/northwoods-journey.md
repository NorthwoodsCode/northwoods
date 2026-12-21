# Northwoods Journey

A silent, self-guided visitor demo for northern Wisconsin. Run `npm start` and open the [local journey](http://127.0.0.1:4327/#winter-lights/journey/mart) or the [guest tour](http://127.0.0.1:4327/#winter-lights/journey/guest/mart). The same fragments work from the game’s published root after release. The title screen path is **Winter Lights → Northwoods Journey**. From the first mission, choose **Explore Conover → Walk through town**.

| Highway 45 | Hill at night | North Twin Lake |
| --- | --- | --- |
| ![Winter plow passing Energy Mart](../../site/assets/journey-mart.webp) | ![Timber under the Big Dipper](../../site/assets/journey-hill.webp) | ![A loon near the dock](../../site/assets/journey-phelps.webp) |

## From the first mission to a park visit

1. Open [Light the Way](http://127.0.0.1:4327/#winter-lights/conover). Choose **Light the trail** to earn Hill Helper. **Continue at the hill** also works after skipping or riding down. Skipping the entire task leaves the badge unearned.
2. In [the hill scene](http://127.0.0.1:4327/#winter-lights/journey/hill), open **Field note → Save Conover Town Park**. Use **My trip → Explore again** to revisit this view. **Download trip** gives you both the game link and the [park guide](https://www.conover.org/forests/parks/). Use the Winter Lights back button to return to the paused mission.
3. Open **Map** and choose the Town Park sign. The planner shows the existing park entry and which view you saved. Remove it and save again from the sign to change the return view. In the station note, the department link identifies the source. The public outing is to the park.

The Journey passport keeps the same 16 discoveries and storage key. An older town-only Conover choice retains its town name and guide, with **Choose a stop** in place of a guessed return link. The Winter Lights journal and campaign stay separate. When storage is blocked, Journey choices last until the page reloads. Guests start with a clean passport. Reduced motion skips guided travel. Without WebGL, the illustrated route still includes field notes and the trip download. If the scene module fails, choose **See illustrations → Continue at the hill**.

## Ride the snowmobile

For free steering between towns, [start Explore](http://127.0.0.1:4327/#explore) and open **Map → Find sled**. See the [free ride controls](../../README.md#free-ride-on-a-snowmobile). This Journey ride follows a separate scenic loop.

| Third person | First person |
| --- | --- |
| ![Timber speeding along the winter loop with blue light behind the snowmobile](snowmobile.jpg) | ![The trail over the handlebars, with NOS active and the speedometer at 60 mph](snowmobile-first-person.jpg) |

Choose **Ride snowmobile** from [the Conover hill](http://127.0.0.1:4327/#winter-lights/journey/hill), any other Conover stop or [St. Germain](http://127.0.0.1:4327/#winter-lights/journey/st-germain) in winter. Timber hops onto an orange snowmobile at the start of a fictional forest loop. The skis follow the bends while you choose a line between the markers. There's no timer or required lap count.

| Action | Keyboard | Touch |
| --- | --- | --- |
| Hop on or return to the walk | R | Ride snowmobile or Hop off |
| Switch camera | C | First person, then Third person or Overhead |
| Drive | Hold W or ↑ | Drag up, or tap Cruise for a steady 20 mph |
| Steer | A/D or ←/→ | Press the arrow buttons or drag sideways |
| Boost | Tap Space | Boost |
| Brake, then reverse | Hold S or ↓ | Drag down |
| Stop | Shift | Brake |

When the **NOS** meter reads **Ready**, press **Space** once or tap **Boost**. Timber accelerates to about 60 mph. The burst lasts three seconds, then the meter refills over six seconds. If Cruise was on, the sled settles back to 20 mph. Braking or reversing ends the burst early. Switching views keeps it going.

Choose **First person** to see the trail over the windshield. The handlebars turn with you and the dashboard shows your speed. Choose **Third person** to see Timber again. Without WebGL, the same button switches between an illustrated first-person view and **Overhead**. Switching cameras keeps your speed, position and cruise setting. Each ride starts in the outside view.

Tap **Coast** to release cruise control. On a standard gamepad, use the left stick to steer and control speed, the left face button (X or □) to boost and the top face button (Y or △) to switch views. Reduced motion skips the hop, snow spray and camera widening. **Hop off** returns you to your previous viewpoint. The ride is separate from the Mission 1 sled descent and has no effect on stamps, discoveries or trip choices.

## Seven milestones in this build

| Milestone | Playable now | Scope for local review |
| --- | --- | --- |
| 1. Geographic Conover | Walk between eight stops via U.S. 45, County K East and a spur to the hill. Use W/S to walk, A/D to turn, or drag. Walk on and Previous guide Timber. Arrive now skips the remaining walk. | The [road and building study](conover.md) explains the compressed distances and estimates. The walking paths are fictional. Check the [winter and summer views](conover-views/index.html) with residents. |
| 2. Living Northwoods | Snowbanks, tire lanes, smoke, paw prints, water ripples, birches, pines and moving clouds. Morning, sunset and night change the light. | Review snow cover and sight lines against seasonal photos. |
| 3. Community Life | A passing pickup, plow, parked sled, deer, an eagle, a firefighter and skaters or field players. | The people and activity are imagined. No claim of live traffic, weather or business hours. |
| 4. Discover Conover | Reveal a log car on rails, recover a snowshoe, light the pavilion, trace the Big Dipper and read sourced notes. | The [town plan, pages 1 and 3](https://www.ncwrpc.org/wp-content/uploads/Conover_Comp_Plan_021022.pdf) informs the Center, trail signs and historical notes. A rendered train scene illustrates the era. The historical alignment remains unverified. |
| 5. Four Seasons | Cycle the season and light buttons at any 3D stop. Skating becomes a playing field and open water replaces ice. | A winter activity can restore winter and wildlife encounters can switch to summer. These are visual settings, independent of actual conditions. |
| 6. The Northwoods Journey | M or Map opens a town selector, plus a local route sketch. Collect 16 virtual discoveries. A Field note can download a clean image of the current scene. | Eight destinations beyond Conover offer individual playable scenes. Pins use USGS community locations. Dotted lines connect game scenes. Selecting another community changes scenes immediately. |
| 7. Tourism Edition | Guest mode, trip export, a local guide for each town, individual deep links and a clean reset. | No organization has approved these scenes. Check all details and sponsorship language with a local representative before a partner launch. |

## Three-minute visitor center demonstration

1. Start a guest tour at Energy Mart. Send the plow. Walk on to Jensen-Akins and look for dock equipment. Try **Arrive now** for a seated demo.
2. Open **Map** and choose **The old railroad** in Conover. Reveal the rails. Use **Before** to compare. Visit the hill and trace the stars.
3. Travel to Phelps and photograph the loon. Open **Field note**, download the picture and save Phelps. Choose **My trip → Download trip** to take the visitor links with you.
4. Use **Reset guest → Reset for next guest**. Guest stops and choices exist only in the page. Reloading a guest link also starts a clean guest session. Reset leaves downloaded files and browser history in place. For public use, set the device to clear downloads between visitors.
5. Ask which place the visitor recognized before reading its name, what they learned and which guide they would open next. The game sends no survey or trip data.

## Sources and review checklist

The following organizations publish the information used for these stops. Listing a source does not imply a partnership. Each stop has an in-game source link. Content reviewed December 20, 2026.

| Town | Reference for the experience |
| --- | --- |
| Conover | [Buildings and aerial photos](conover.md), [Town Park and trailheads](https://www.conover.org/forests/parks/), [rail trail](https://vilaswi.com/trail/rail-trail/) |
| Eagle River | [Chamber account of the ice castle](https://eagleriver.org/about/ice-castle/). The harvest and castle are combined in the scene. |
| Land O’ Lakes | [Vilas County on the two-state Wilderness Lakes system](https://vilaswi.com/trail/wilderness-lakes-trail-system/). The paired signs illustrate the state line. |
| Phelps | [Great Headwaters Trails on Lakefront Pines Park and North Twin Lake](https://ghtrails.org/trail-system/conover-phelps-trail/) |
| Three Lakes | [Historical Society exhibits](https://www.threelakesmuseum.org/visit.html) |
| St. Germain | [Snowmobile Hall of Fame racing collections](https://www.snowmobilehalloffame.com/museum/) |
| Boulder Junction | [Local visitor guide to the musky statue](https://boulderjct.org/boulder-junctions-most-instagrammable-spots/) |
| Minocqua | [Visitor guide to the trestles](https://minocqua.org/trails/bearskin-trail), [Wisconsin DNR trailhead information](https://dnr.wisconsin.gov/topic/parks/bearskin/info) |
| Rhinelander | [Chamber history of the Hodag](https://www.rhinelanderchamber.com/about-the-hodag/). The green animal is original fantasy artwork. |

- [ ] Arrange a resident walkthrough of the park and the U.S. 45 approach. Verify the grade, the hill, the placement of signs and the view from the brick building.
- [ ] Invite local staff to check wording, attribution, current links and seasonal access. Record contact consent and date of review before displaying partner names or marks.
- [ ] Test on a physical phone and a visitor center kiosk. Check the reset, touch controls, file downloads, screen glare and legibility.

## Maintenance

[Geography](../../site/lib/geography.js) stores the Wisconsin populated place coordinates and feature IDs from [USGS GNIS Domestic Names](https://www.usgs.gov/us-board-on-geographic-names/download-gnis-data). Both regional maps use a north-up projection with longitude scaled by the cosine of the reference latitude. The Conover walking sketch and individual scenes use compressed local distances.

Place records and saved trip validation live in [journey.js](../../site/lib/journey.js). The separate key `northwoods.journey.v1` stores only discovery and town identifiers. Winter Lights stamps and the campaign have their own saves. No WebGL or a failed scene loads local illustrations and field notes. Fixed illustrations show one season per place and support the passport, map and trip export. Reduced motion skips guided walks and freezes ambient movement.

Run `node scripts/render-journey.js` after 3D changes. Run `npm test` and `npm run test:browser -- --lights` to verify route continuity, storage isolation, the photo download, the map and the winter missions.
