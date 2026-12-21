# Northwoods Journey

A silent, self-guided visitor demo for northern Wisconsin. Run `npm start` and open the [local journey](http://127.0.0.1:4327/#winter-lights/journey/mart) or the [guest tour](http://127.0.0.1:4327/#winter-lights/journey/guest/mart). The same fragments work from the game’s published root after release. The title screen path is **Winter Lights → Northwoods Journey**. From the first mission, choose **Explore Conover → Walk through town**.

| Highway 45 | Hill at night | North Twin Lake |
| --- | --- | --- |
| ![Winter plow passing Energy Mart](../../site/assets/journey-mart.webp) | ![Timber under the Big Dipper](../../site/assets/journey-hill.webp) | ![A loon near the dock](../../site/assets/journey-phelps.webp) |

## Seven milestones in this build

| Milestone | Playable now | Scope for local review |
| --- | --- | --- |
| 1. Geographic Conover | Walk between eight stops via U.S. 45, County K East and a spur to the hill. Use W/S to walk, A/D to turn, or drag. Walk on and Previous guide Timber. Arrive now skips the remaining walk. | Check viewpoints with residents. The road order follows [the county imagery](conover.md). The route compresses distances, keeps Timber outside traffic, and invents paths, the grade and the park layout. |
| 2. Living Northwoods | Snowbanks, tire lanes, smoke, paw prints, water ripples, birches, pines and moving clouds. Morning, sunset and night change the light. | Review snow cover and sight lines against seasonal photos. |
| 3. Community Life | A passing pickup, plow, parked sled, deer, an eagle, a firefighter and skaters or field players. | The people and activity are imagined. No claim of live traffic, weather or business hours. |
| 4. Discover Conover | Reveal a log car on rails, recover a snowshoe, light the pavilion, trace the Big Dipper and read sourced notes. | The [town plan, pages 1 and 3](https://www.ncwrpc.org/wp-content/uploads/Conover_Comp_Plan_021022.pdf) informs the Center, trail signs and historical notes. A rendered train scene illustrates the era. The historical alignment and building footprints are unverified. |
| 5. Four Seasons | Cycle the season and light buttons at any 3D stop. Skating becomes a playing field and open water replaces ice. | A winter activity can restore winter and wildlife encounters can switch to summer. These are visual settings, independent of actual conditions. |
| 6. The Northwoods Journey | M or Map opens a town selector, plus a local route sketch. Collect 16 virtual discoveries. A Field note can download a clean image of the current scene. | Eight destinations beyond Conover offer individual playable scenes. Town pins and dotted connections are approximate. Selecting another community changes scenes immediately. |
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

Place records and saved trip validation live in [journey.js](../../site/lib/journey.js). The separate key `northwoods.journey.v1` stores only discovery and town identifiers. Winter Lights stamps and the campaign have their own saves. No WebGL or a failed scene loads local illustrations and field notes. Fixed illustrations show one season per place and support the passport, map and trip export. Reduced motion skips guided walks and freezes ambient movement.

Run `node scripts/render-journey.js` after 3D changes. Run `npm test` and `npm run test:browser -- --lights` to verify route continuity, storage isolation, the photo download, the map and the winter missions.
