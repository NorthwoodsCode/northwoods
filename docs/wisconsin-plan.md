# Building Wisconsin into Northwoods

Start in **Explore** at 5:30 a.m. From the den, a player sees three warm windows to the left of the trapped wolf. Snowmobile tracks curve between the shacks. After the pack reunites, the north hut guides an angler home through a whiteout.

The [feature checklist](../todo.md) tracks scope and completion. This plan proposes ten milestones. Each ends with something a player can try. Keep the opening, arcade crossing, portfolio and shared howls working independently of Explore.

For future Explore builds, use the [Explore to learn checklist](todo.md). Design a visual question, a walkable way to investigate it and an optional sourced journal entry. Test the discovery without weapons, precise jumps, timers or audio. Keep existing campaign choices and saves available.

## 1. Lake Wausau at first light

**Implemented in Explore.** Lake Wausau shares Eagle River's shanty model. The three shacks also host the rescue in milestone 2. This milestone leaves audio and the save format unchanged.

| Work | Implementation | How to check it |
| --- | --- | --- |
| 1. Capture the current view and walk the route. | [Explore camera](../site/lib/valley.js), [movement tests](../tests/roam.test.js) | Record dawn and squall views at 1280×720 and 390×844. Measure frame times on the same route and preset before and after. |
| 2. Place three huts and define their solid footprints once. | [Waystations](../site/lib/waystations.js), [streamed obstacles](../site/lib/roam.js), [navigation](../site/lib/navigation.js) | Test wolf, camera, projectile and scent paths. Load an old save inside a new footprint and move the affected wolf to the nearest clear spot without losing progress. |
| 3. Extract the hut builder from [Eagle River](../site/lib/northern-sites.js). Add warm windows, lanterns, smoke and sled tracks. | [Settlement](../site/lib/settlement.js), [Canvas view](../site/lib/software.js) | Leave Eagle River's course and hut positions intact. Check the lake at a distance and up close. Use simpler silhouettes for Canvas and still smoke or no smoke with reduced motion. |
| 4. Add a fire-number sign and honor-system firewood stand at Spruce cabin. | [Cabin placement](../site/lib/waystations.js), [settlement scenery](../site/lib/settlement.js) | Timber can still light the fire, reach the door and rest at the stove. |

### Lake Wausau placement

Use the existing Eagle River collision dimensions, 2 m and 1.7 m half-extents and 3.3 m height. Coordinates are in metres, with north toward negative Z.

| Hut | Centre (X, Z) | Clear approach (X, Z) | Future use |
| --- | --- | --- | --- |
| South | (−19, −83) | (−19, −78) | First tip-up and vibration |
| West | (−31, −99) | (−25, −95) | Abandoned gear |
| North | (−16, −114) | (−14, −109) | Lighted shelter |

The [opening view](../art/stills/fishing-village-mobile.jpg) keeps the ice hollow clear. The nearest hut centre is 32 m from a [weak ice](../site/lib/travel.js) centre, outside its 16 m radius. Follow the [sled tracks](../art/stills/fishing-village.jpg) through the village and look for the lanterns during a squall.

The [movement tests](../tests/roam.test.js) check both screen sizes, camera clearance, wolf collision and projectile stops. The [expedition tests](../tests/expedition.test.js) walk the reunited pack past all three shacks to the core and back, check both relay orders and recover old saves. The [Journal tests](../tests/journal.test.js) check access to the Spruce cabin fire, door and stove.

## 2. Fish On!

**Implemented in Explore.** Choose [Journal → Outings → Fish On!](../README.md#journal-outings) or check the south hut flag on foot after reuniting the pack. Northwoods Bait & Tackle offers trail supplies and a lead on an overdue angler. The existing ice fishing and darts games remain available at the green hut.

1. **Discover.** Let anyone visit. Offer the side trip after the pack reunites so the two escorts cannot compete. A flag at the south hut or the Journal can start it.
2. **Track.** Vision reveals concentric ripples leading to the gear at the west hut. Interact to inspect it. Keep a readable clue available with sound off and reduced motion on.
3. **Rescue.** A local whiteout obscures the lake. Find the angler near (−9, −94), then escort them to the north hut. Leave the global forecast intact. Clear the local effect when the trip is untracked, completed or left behind.
4. **Return.** Record the rescue once, light the shelter permanently and release the compass. Let players revisit without repeating the reward.

The [outing state](../site/lib/outings.js) stores a rescue phase and the escort position. That phase determines the next destination, hint and shelter lights. Awarding XP keeps the original den themes separate. [Outing tests](../tests/outings.test.js) walk the route and reload at each stage.

**Ready when** a player can untrack, reload and resume at each step, finish with Survival off and sound muted, then continue a relay or the North Line. Verify invalid data grants no rescue and a completed save never spawns a second angler.

## 3. Forests and wildlife

**Implemented in Explore without new audio.** Open **Journal → Wildlife** to pin a [wildlife trail](../README.md#wildlife-trails). Follow the scent trail into the [birch grove](../art/stills/paper-birch.jpg), watch for bark chips and use the Wildlife lens to photograph the woodpecker. Try **Forecast → Night** in the red pine rows to find the fisher.

- [Habitat details](../site/lib/region.js) use a separate seed stream. The cedar swamp and tamarack marsh follow Raven Creek. The farm clearings contain abandoned barns and young trees. Ground cover, footing and forage vary by site.
- [Wildlife encounters](../site/lib/sightings.js) add eight species. A burst of powder marks a startled grouse. A coyote raises its muzzle in reply to Timber’s howl. Journal → Outings adds two river portraits by the weir. A bald eagle circles the channel while a beaver builds a dam over three trips. The pond expands on the map and slows both wolves.
- [Wild portraits](../site/lib/journal.js) checks for deer, fox, hare, owl and bear by name. Bonus photos have their own counter. They cannot unlock or revoke Naturalist or the Aurora den lights.

The [habitat tests](../tests/habitats.test.js) walk all eight routes from the den, reload pins, check animal behavior and framing, and revisit evicted tiles in the 25-tile window. The [browser test](../tests/browser.js) saves a woodpecker PNG and checks the Journal after a reload.

## 4. Downtown and the supper club

**Implemented in Explore without new audio.** Choose **Map → Town stops** to pin a door. The [player guide](../README.md#the-400-block-and-the-rusty-musky) lists each service and unlock. No purchase is required to finish the campaign.

- **Downtown.** The [generator](../site/lib/relay.js) powers the rink, holiday lights, warming house and Pine Hollow Trading Post. Skaters circle the ice and spectators gather by the snow sculptures. Optional flares and timed event stops stay clear of the plaza and doors.
- **Local stories.** The Old Fashioned pairs two existing side trips with short accounts of the Big Bull Falls sawmill and the arrival of the railroad. The historical details come from the [City of Wausau’s history](https://www.wausauwi.gov/about-wausau/history-of-wausau). All four businesses are fictional.
- **Last Call at the Supper Club.** The [lakeside road](../art/stills/last-call.jpg) runs from the Rusty Musky to a plow turnaround with a pickup and logging truck. Start at the club, check three poles, repair the transformer and walk the travelers back through the blizzard. This trip has its own [saved escort](../site/lib/district.js) and works independently of Fish On! The storm is local and clears when the player changes routes.

The [district tests](../tests/district.test.js) follow the scent trail to each door, reload the escort and check that the restored club stays warm. The [relay tests](../tests/expedition.test.js) verify that both wolves can still reach their plates in either repair order. The [browser tests](../tests/browser.js) use the four counters on a touch screen.

## 5. Highway 29

**Implemented in Explore without new audio.** Open **Map → Town stops → WIS 29 routes** or interact at the Wausau junction. The [player guide](../README.md#follow-wis-29) covers the route choices and the return walk.

- **West.** A third bridge crosses the Wisconsin River. The road leads through Marathon City and past red barns, weathered silos, deer stands and ginseng beds. The county turns follow [Visit Wausau’s directions](https://www.visitwausau.com/45x90-club/) at valley scale. Uncovering the fictional mechanism and fitting its medallion are separately saved steps.
- **East.** The packed Mountain-Bay Trail runs beside WIS 29 between Weston and Hatley. The warning sign triggers six passing deer. Waiting near the sign lets the player see them again after 42 seconds of play.

The [walking tests](../tests/highway.test.js) take the reunited pack to both destinations and back. They check bridge footing, the survey count, old saves, repeated interaction and the harness before and after upgrades. The [browser tests](../tests/browser.js) cover route controls and the marker in touch layouts with keyboard and simulated gamepad inputs.

## 6. Nine Mile and Rib Mountain

Build a lit loop and chalet at Nine Mile. Run a separate woodland path alongside the ski tracks for the [Cookie Trail](../todo.md#the-cookie-trail). Save six distinct mailbox visits in any order. Award the white wolf's cosmetic once and let players equip it after the rescue. Reuse the loop for a timed endurance run.

At Rib Mountain, take the player down stone steps to the quartzite quarry. Reuse the [mill interior controls](../site/lib/patrol.js) for a machinery chamber. Give the quarry its own door identity so it cannot advance the Merrill chapter.

**Ready when** a reload at five mailboxes preserves the exact missing one, the race can be retried, and entering or leaving the quarry keeps the lift, ski runs and summit howl reachable.

## 7. Logging camp and folklore

**Playable in Explore.** The seven [fictional encounters](todo.md#milestone-7--logging-camp-and-folklore) use existing habitats. Each awards a sketch. A sightings board at the Hodag Hideaway in Rhinelander connects the stories and awards a brass scale. The North Line finale stays separate. A full stop interior and historical logging camp remain future work.

Use the [Lost Logging Camp](../todo.md#the-lost-logging-camp) to tell the story of Timber's parts. Let players piece together a journal from the log sleds, frozen machinery and riverworks. Open the Hodag Hideaway in Rhinelander for rumors and collectibles.

Start with the White Buck sanctuary using the existing stag patrol. Then introduce the Hidebehind, Jackalope and Lumberjack's Giant through movement and tracks. Use fog for the Phantom Locomotive, midnight for the Ghost Light and the lake's fish effect for the Iron Sturgeon. Record discoveries after the encounter so a map pin never gives away the surprise.

**Ready when** each [mystery](../todo.md#folklore-and-hidden-encounters) can be reproduced under known test conditions and missed without blocking the North Line. A return visit preserves the sanctuary. The brass Hodag remains the campaign finale.

## 8. The lakeside cabin

Start with a named property, stove and pack beds. Use [materials and crafting](../site/lib/outfit.js) for staged repairs to the dock, boathouse, workshop and sauna. Keep the portable camp and den available. Add wall mounts for the medallion, trophies and collectible license plates.

The current camera downloads PNGs. For a [photo wall](../todo.md#a-lakeside-cabin-of-your-own), offer to save small local copies of selected future shots in IndexedDB. Keep only references in the trail save. If a copy is unavailable, show an empty frame and keep the original download working.

**Ready when** completed repairs survive reload and backup restoration, resources are charged once, and players can enter and exit the cabin even when image storage is unavailable.

## 9. Winter expeditions

Follow the [seven expedition designs](todo.md#milestone-9--winter-expeditions) for the visual discoveries and their sources. Include the scenic route in the first playable version of each site.

Build the [remaining destinations](../todo.md#more-destinations-and-outdoor-activities) one at a time. Test a rough walkable route in the atlas before committing to the art. Keep the current compressed map where space allows. If a site crowds another mission, try a separate area with a return point before changing world bounds or existing save coordinates.

| Visit | Reuse and extend | Playable check |
| --- | --- | --- |
| Dells of the Eau Claire and Sylvan Hill | Quarry rock, caves, downhill momentum and optional timed runs | Walk to the gorge overlook, see how a rock hollow formed and finish a scenic tubing run without jumping. |
| Lake DuBay | Village props, ice fishing, snowmobile trails and blizzard shelter | Visit an island, fish and reach shelter during a storm with Survival on or off. |
| Timm's Hill and the Bearskin Trail | Summit climbing, bridge decks and the Nine Mile race | Reach the lookout and run from Tomahawk to Minocqua without losing a US 51 stamp. |
| Grandfather Falls and nearby wetlands | Turbines, dam puzzles, circling eagles and beaver dams | Change a side channel and verify the water, map, movement and companion path agree before and after reload. |
| Eagle River Ice Castle | Ice blocks, town machinery and persistent lighting | Haul blocks and power the castle. Return at night and run all four original ice gates. |

Keep clear winter nights available for aurora watching. Use separate completion records for new destinations so existing **Five towns** and **Steam engineer** awards remain valid.

## 10. Beyond winter

Prototype [season changes](../todo.md#four-seasons) in one inlet first. Today, the rescue, thin ice, fishing village and several routes rely on frozen water. Make the surface state agree across [travel](../site/lib/travel.js), navigation, the atlas, WebGL and Canvas before opening the whole lake.

1. Keep winter as the default for existing saves. Try an optional seasonal outing from shore with a clear return to winter. Preserve the player's winter position and paused mission.
2. Introduce spring thaw, muddy trails, maple sugaring, flooding and river rescues. Test what happens when a shortcut melts.
3. Open summer canoeing, fishing and camping. Add storms, green canopies, fireflies and mosquitoes.
4. Bring fall color to Rib Mountain, then fog, frost, tracking, harvest festivals and deer camp.

**Ready when** returning from each season restores the winter trail, neither wolf can load into open water, and every campaign objective is still attainable. Decide whether to advance seasons automatically only after testing that round trip.

## Checks for each milestone

- **Learning.** Follow the [discovery playtest](todo.md#check-before-each-release). Ask what players figured out from the scene and which parts belong to Timber's story.
- **Simulation.** Run `npm test`. Add walking, collision, save and failure cases alongside the [existing tests](../tests/). Exercise each new interaction twice to catch duplicate rewards. Keep original target order, supply indices, names and the eight-target save length stable.
- **Browser.** Extend [browser coverage](../tests/browser.js) for each new interaction. Run `npm run test:browser -- --field` during development and `npm run test:browser` before release. Check keyboard, touch and controller access, including cancel and resume.
- **Presentation.** Compare the same camera poses, weather, hardware and preset. Check desktop and portrait, WebGL and Canvas, reduced motion and muted audio. Walk away and back to catch missing scenery or accumulating objects. Record any physical phone or controller checks still outstanding.
- **Saves.** Try a fresh trail, a pre-change save, a partially complete mission, a completed mission and restart followed by restore. Verify that a missing or invalid optional field cannot erase the pack, unlock rewards or strand the player.
- **Record progress.** Update the [player guide](../README.md) and [architecture notes](architecture.md) when behavior changes. Check off the corresponding [tasks](../todo.md) only after verification.

## Local playtest

Use the [four experience goals](../todo.md#what-success-looks-like) as playtest questions. Hide the map initially. Ask a Wausau player what they recognize from the den and a Rhinelander player which story the foundry suggests. On a northbound run, ask where the towns began to feel far apart. Ask a first-time Wisconsin visitor which place they would want to see in person and why. Record their words before suggesting answers.
