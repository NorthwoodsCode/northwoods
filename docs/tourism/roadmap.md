# Building a Northwoods people recognize

**First release goal** — A resident can recognize Conover from the road. A first-time visitor can help the fire crew, discover how the landscape has changed, and take home a plan to visit the park. Both can do it without a tutorial.

This is the proposed build order for the [tourism backlog](todo.md). The [current Journey demo](northwoods-journey.md) already has eight connected Conover stops, eight other town scenes, four seasons, a passport, guest mode and trip export. Build on that work. Keep Timber, the silent experience and the existing campaign saves.

## What the first visit should feel like

| Time | What the player sees and does | Why it matters |
| --- | --- | --- |
| First minute | Start **Help Conover Fire & Rescue**. Tap once to light the path. Watch the lights climb the hill or skip to the thank-you. | A visitor succeeds immediately. |
| Minutes 1–3 | Choose **Continue at the hill**. Look toward the park, compare winter with summer and save Conover Town Park. | A three-minute visitor center demo ends with a real place to visit. |
| Minutes 3–7 | Walk with Timber to the old railroad discovery. From the same viewpoint, reveal a reconstructed rail scene and return to the modern trail. | The player can explain the connection between the railroad and today's trail. |
| Minutes 7–12 | Follow the roadside landmarks toward Jensen-Akins and Energy Mart. Find the dock equipment and see how the storefronts sit across U.S. 45 from each other. | Locals can judge the view. Visitors learn something by looking. |
| Finish | Take a postcard, open the saved park guide, explore freely or choose Eagle River. | Players decide what to see next. |

These are pacing targets. Keep free exploration, **Walk on**, **Arrive now** and accessible alternatives to the ride. No timers, required jumping, combat or audio. The mission and its lantern path are fiction.

## Build 0 — Release the map correction separately

- [ ] Publish the pending geography changes when deployment is requested. Verify the public site from a cold start in Firefox and Chromium. Check both **Game trails** and **Town locations**.
- [ ] Check Weston and Hatley southeast of Wausau, Marathon City southwest, and the northern towns relative to Conover. Resume an older highway save and follow the route in both directions.

Community coordinates establish bearings. They cannot establish the footprint of a storefront, the slope of the hill or a public walking route.

## Build 1 — Connect the mission to a real outing

Implemented locally. Follow the [mission and trip walkthrough](northwoods-journey.md#from-the-first-mission-to-a-park-visit) to check the handoff, park guide and saved view.

- [x] In [Winter Lights](../../site/lib/winter-tour.js), offer **Continue at the hill** after the lantern mission, including after a skip or ride. Open the existing Journey `hill` scene directly. Preserve the badge, the original entry points and the option to go back.
- [x] In [Journey](../../site/lib/journey.js), keep separate identifiers for the scene, the town and the public destination. Let `hill` and `park` share one Town Park entry. Remember which scene the player chose. Keep older town-only saves readable without guessing which place the player preferred.
- [x] In the [tour and planner](../../site/lib/journey-tour.js), make **Save Conover Town Park**, **Explore again**, the download and the official park link agree. Keep a source link separate from a visitor destination. A mission at the fire hall should never suggest visiting the apparatus bays.
- [x] Preserve the existing 16 discoveries. Guest choices stay in memory, and resetting a guest leaves personal progress untouched. Keep the short route available with reduced motion, unavailable storage and the illustrated fallback.

**Acceptance test** — Start a new session, help the crew, continue at the hill, save the park, reload and open the downloaded trip. Its visitor link opens the park guide and its game link returns to the hill. Save from the park as well and confirm there is only one park entry. Repeat in guest mode without writing personal data.

## Build 2 — Make Conover recognizable from the road

Implemented locally using the [Conover reference inventory and placement study](conover.md#placing-the-connected-walk). The hill layout, signs and sightlines still need resident review.

| View to match | First correction to check |
| --- | --- |
| Northbound U.S. 45 | Side of the road, order and separation of the fuel canopy, twin gables and two County K junctions |
| County K East | Approach to the park, sign placement, brick entrance, five fire hall bays and apron |
| Hill crest looking toward the park | Grade, tree line, visible buildings, rink and warming area. This view still needs local evidence. |

- [x] Trace the road centerlines and building footprints from permitted references. Convert them to local meters around a fixed origin. Record any compression applied to travel distances. Check the order of intersections, side of the road and direction of each entrance against the reference.
- [x] Give each landmark one placement record shared by the [3D scene](../../site/lib/journey-scenes.js), walking paths, map, camera and interaction. Keep the visible building separate from the spot where Timber stands to look at it.
- [x] Match road curves, setbacks, rooflines and sightlines first. Then refine snowbanks, gravel, material texture, shadows, mixed forest and seasonal activity. Test the same camera in winter and summer.
- [x] Add a [driveable snowmobile](northwoods-journey.md#ride-the-snowmobile) for Timber with an optional assisted winter loop, touch controls, an overhead fallback and a return to the walk.
- [x] Compare the three views with titles and floating labels hidden. The [offline review page](conover-views/index.html) includes winter and summer versions of each scene before and after the changes.
- [ ] Ask residents what they recognize and what feels misplaced. Use their answers to prioritize corrections. Keep estimates labeled until verified.

## Build 3 — Give the walk a story

- [ ] Add an optional guided order from hill to park, rail discovery and storefronts. Keep the existing eight-stop free walk and all direct links. Show the next landmark in the world before offering more text.
- [ ] Make the railroad comparison the signature interaction. Hold the camera still as the tracks appear, a log car passes and the present trail returns. Label the historical reconstruction and avoid claiming an exact track alignment without evidence.
- [ ] Give each stop one observation, one short explanation, an optional source and one reason to visit. Separate documented history, nature, folklore and Timber's fiction. Reuse the existing seasonal scenes for a second visit.

## Build 4 — Connect Eagle River

Use the existing [ice castle outing](eagle-river-conover.md) as the second story. Verify the harvest and display locations separately. Offer a short, skippable southbound transition from Conover with a moving map and a recognizable arrival view. Keep instant travel. Let players follow a block from harvest to construction, save the visitor guide and check current availability with the host.

Test whether a visitor can find both towns again, describe what makes each distinctive and reopen either discovery from one trip. Try passenger travel before building a drivable highway, vehicle handling or traffic simulation.

## Build 5 — Test the visitor experience and expand

Run the short demo and full walk with five residents and five first-time visitors. Use the proposed targets below to decide what to improve.

| Question | Proposed target | If it falls short |
| --- | --- | --- |
| Can residents identify two of the three Conover views without the title? | 4 of 5 residents | Correct layout and sightlines before adding detail. |
| Can newcomers finish Mission 1 unaided in a minute? | 4 of 5 newcomers | Simplify the first action and its feedback. |
| Can newcomers explain the railroad discovery and find the park guide unaided? | 4 of 5 newcomers | Revise the visual comparison or the trip controls. |

Prepare a QR link, a resettable three-minute tour, a sample itinerary and a dated source sheet for local review. Test on a physical phone and a shared display. Record corrections and anonymous counts. A saved stop indicates interest. It cannot establish an in-person visit. Obtain permission before publishing partner branding or quotations.

After the pilot, build the [Greater Wausau ginseng discovery](todo.md#next-tour--greater-wausau) first. Then connect the Riverwalk, Rib Mountain and the 45×90 marker. Use the same process to deepen the existing Rhinelander folklore and Minocqua trestle scenes. Choose subsequent towns based on available references, local review and what visitors want to explore.

## How the region grows

Keep the regional map lightweight. Load one town at a time and reuse trees, vehicles, weather, lighting, snow and trail materials. Give each town its own buildings, road layout, signs and story. When the second town is working, extract the common parts into a town template.

For each town, keep a small folder with a source list, north-up layout, three reference views, an original landmark model, a seasonal discovery, a public destination and a review log. Record the evidence for each correction so future scene updates keep the feature that residents recognized. Add a test that follows the walk in both directions and checks the saved visitor destination.

## Release checks for each build

**Builds 1 and 2, local checks on December 20, 2026** — All 19 test files and both Chromium suites below passed. Firefox 162.0.1 passed the Mission 1 handoff, ride, return, badge, trip and guest checks in WebGL and with WebGL disabled. The [snowmobile preview](snowmobile.jpg) came from that Firefox run. Phone sizes, touch and gamepad input were simulated. Physical hardware, resident recognition and the public release remain open.

- [ ] Run `npm test` and the relevant browser checks with `npm run test:browser -- --field` and `npm run test:browser -- --lights`. Check Firefox separately, including cold start and graphics fallback.
- [ ] Verify keyboard, touch, controller, narrow screens, reduced motion, old saves, guest reset and direct links. Keep the previous playable scene available if the next scene fails to load.
- [ ] After visual changes, refresh the affected stills with `node scripts/render-journey.js` or `node scripts/render-winter.js`. Compare the model and fallback from the same viewpoint. Recheck public links after release.
