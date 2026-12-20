# Eagle River and Conover — Winter Lights

**First tourism pilot · Playable locally · Vilas County, Wisconsin**

Give a visitor five to ten minutes with Timber. In Eagle River, follow a single block of lake ice into a glowing castle. In Conover, follow sled tracks to the top of the hill as the rink lights come on. Leave with a story to tell and a place to visit.

This is the first outing in the [tourism roadmap](todo.md). The five-stop Greater Wausau tour follows it. These build numbers apply only to this pilot. The full [Milestone 9 castle mission](../todo.md#eagle-river-ice-castle) can reuse the scenery later.

## Try the build

Run `npm start` and open [Winter Lights](http://127.0.0.1:4327/#winter-lights). Test a single town with the [Eagle River link](http://127.0.0.1:4327/#winter-lights/eagle-river) or [Conover link](http://127.0.0.1:4327/#winter-lights/conover). The [player guide](../../README.md#winter-lights--eagle-river-and-conover) covers controls and keepsakes.

| [Eagle River](../../art/stills/eagle-river-castle.jpg) | [Conover](../../art/stills/conover-hill.jpg) |
| --- | --- |
| ![Timber at the illuminated castle](../../art/stills/eagle-river-castle.jpg) | ![Timber and the red sled above the rink](../../art/stills/conover-hill.jpg) |

The pilot uses two self-contained scenes with the Explore wolf rig. The views compress local landmarks into short walks. The campaign atlas, seasonal clock, gates, switches and travel unlocks stay separate. All place illustrations are original interpretations pending local review.

## What a visitor sees

1. Open **Mission 1 · Help Conover Fire & Rescue** directly from the title screen. **Winter Lights** also offers both towns independently, with Conover first. Both QR links still work on a fresh visit.
2. Walk a short stretch with Timber. Follow one visible clue, change the scene and see what happened before any explanation appears. Offer a still view, a hint and **Skip to the view**. Let players linger or replay.
3. Open a Field Note with a sketch and a short local story. Choose **Save to My Wisconsin Trip**, **Make a postcard**, **Visit the other town** or **Finish**. Keep the other town optional.

Use the [Explore to learn guidelines](../todo.md#make-discovery-the-default-in-future-builds). No audio, weapons, combat, timed challenges, precision jumps, survival pressure, account or previous unlocks. Keep the reticle and campaign prompts out of the outing.

## Build 1 — A short walk in both towns

**First playable goal.** From a fresh browser, reach both views, discover one fact in each town and return home with the campaign intact.

- [x] Add the two-card chooser and direct links. Support a link to either town so each chamber can feature its own stop. Use the shared world loader, visible loading state and reload control.
- [x] Start an isolated walk inspired by the [Eagle River shanties](../../art/stills/eagle-river.jpg) or [Conover depot](../../art/stills/conover.jpg). Use an ice arch and curved sled tracks as landmarks in WebGL and Canvas.
- [x] At each landmark, offer an illustrated reveal and a Field Note with an official visitor link. Show the block in the wall at Eagle River and the former rail bed beneath today’s trail in Conover. Offer still versions for reduced motion.
- [x] Allow switching towns, starting over and leaving at any time. Keep a paused campaign in its own state. Test with a fresh browser and a partially completed North Line mission.

**Ready when** someone can find both clues without opening the map, switch towns in either order and exit without moving their campaign wolf, advancing a mission or unlocking fast travel.

## Build 2 — Eagle River · Light the Castle

**Where did this wall come from?** A single cloudy streak lets the player recognize the same block at the lake, on the truck and in the arch.

- [x] Start with an illustration of the ice harvest. Let the player follow the block through three illustrated steps as volunteers cut, load and stack it. Show the move downtown with a sketch map so the castle’s location is clear.
- [x] Let the player fit the block with one press or watch a volunteer finish. At dusk, light the arch from within, then the towers. Frame Timber’s silhouette against blue and violet ice for **Greetings from Eagle River**. Use a fixed final view for reduced motion.
- [x] Award the ice castle stamp on seeing the completed scene. Offer **See how it was built** on return. Leave hauling, machine repairs and campaign rewards for Milestone 9.

**Field Note · History.** Eagle River firefighters and community volunteers build the castle with lake ice. The [Chamber’s account](https://eagleriver.org/about/ice-castle/) describes ice from Silver Lake and the original castle on railroad property. The Field Note offers a trip to Conover, where players can find a former railroad.

**Visit in Real Life.** Save downtown Eagle River and link to the Chamber’s seasonal update. The castle depends on weather. Keep the virtual scene available year-round and never imply the castle is standing today.

**Ready when** a visitor can explain where the ice came from, who built the castle and how to check whether it is on display. Test all four original gates and the pump in normal Explore.

## Build 3 — Conover · Meet Me at the Hill

### Mission 1 — Light the Way

![Timber meets the Conover fire crew at the start of the lantern trail](../../art/stills/conover-fire.jpg)

- [x] Start beside the fire engine and a waving firefighter. One press of **Light the trail** sends Timber up the hill. Seven pairs of lanterns light up as he goes. There is no timer or failure condition.
- [x] Thank the player at the crest and record the **Hill Helper** badge. Allow an immediate finish and a still view. Keep the optional sled ride, rail comparison and passport stamp available even when someone skips the mission.
- [x] Identify the lantern walk as fiction. Link to the [Conover Chamber’s description of Fire & Rescue](https://www.conover.org/directory-members/listing/conover-fire-rescue-department/) for the department’s actual work.

### Explore Conover

- [x] Offer a separate [three-stop town tour](conover.md) with Energy Mart, Jensen-Akins Hardware & Appliance and Conover Fire & Rescue. Keep the mission position when returning.
- [x] Use original rendered stills for all three stops if WebGL is unavailable.

### At the hill

**What used to run along this trail?** Two lines in the snow lead to a red sled. Two lines in the trail illustration reveal an older route.

- [x] Lead Timber from the fire crew to a walkable crest overlooking the rink. Stage a winter evening inspired by [Conover’s December 2024 sledding and skating party](https://www.conover.org/events/list/?eventDisplay=past&posts_per_page=19&tribe-bar-date=2025-05-30).
- [ ] Have a resident check the hill’s name, sightlines and details before final art.
- [x] As the lights appear, offer **Ride down** or **Stay for the view**. Give both paths the same red sled stamp and **Meet Me at the Hill** postcard. Make the ride untimed and skippable. Provide the trailhead comparison from either viewpoint.
- [x] Let the player follow the rails in an illustration, then reveal a summer walking and biking trail along the same grade. Offer a simple toggle alongside the slider. Keep the valley in winter.
- [ ] Invite a resident to contribute one memory in their own words. Record permission and credit before publishing. The scene works without a quotation.

**Field Note · History.** [Vilas County](https://vilaswi.com/trail/rail-trail/) identifies Conover Town Park as the western trailhead of the Conover–Phelps Trail. Part of the trail follows a former railroad bed. Label the depot, mechanical warden and compressed walk to the hill as **Timber’s story**.

**Visit in Real Life.** Save [Conover Town Park, 4697 Park Circle](https://www.conover.org/forests/parks/). Offer the hill and rink in winter and the rail trail for a summer return. Link to current local information before suggesting a dated event.

**Ready when** a player who stays on the hill can explain the trail’s history and save the same outing as a sledder. Test the three switches, signal box and rail warden separately in the campaign.

## Build 4 — Take the outing home

- [x] Put both Field Notes in the Journal. Each includes an original sketch, fact, fiction label where needed, source, review date, credit and **Visit in Real Life**. Keep the text and sketches available if a visitor link fails.
- [x] Show two illustrated passport spaces. Mark each as a virtual discovery once, including on the still-view path. Let players revisit either scene without duplicate stamps. Keep the US 51 stamps independent.
- [x] Offer a postcard from a Photo mode capture or a prepared scene. Let visitors preview and download it. Share only on request. Give each card a return link to its town.
- [x] Let visitors save, remove and reorder either destination in **My Wisconsin Trip**. Show official links and seasonal notes. Keep game paths and fictional shortcuts off the travel map. Store choices locally and provide a session-only fallback.

**Ready when** one town alone produces a useful card and trip entry. Reload with both towns saved, remove one trip entry and verify both discoveries remain.

## Implementation notes

| Work | Existing code and constraints |
| --- | --- |
| Entry and exit | The [router](../../site/main.js) opens [tour controls](../../site/lib/winter-tour.js) under `/northwoods/`. Only the regular `#explore` scene owns the campaign autosave, page hide and exit handlers. |
| Movement and triggers | Use [local walking and sled physics](../../site/lib/winter-lights.js) with the [Explore pose solver](../../site/lib/valley.js). The walk stays inside the lanterns and skips all [campaign triggers](../../site/lib/expeditions.js). Switch towns using the chooser. |
| Art | The [WebGL sets](../../site/lib/winter-scenes.js) and [Canvas view](../../site/lib/software.js) share the wolf pose, camera and discovery steps. [Illustrations](../../site/lib/winter-prints.js) supply the comparison, stills and postcards. |
| Progress | Use stable discovery IDs distinct from `iceRun` and `rail`. Keep the two records and saved trip order in a separate versioned local entry. Derive stamps from discoveries. Keep image data out of trail saves. |

## Build 5 — Verify and show the pilot

**Local test record · December 2026.** Chrome and Firefox 162 loaded both destinations with WebGL and with Canvas forced. Firefox ran headlessly on the local project path. Browser tests simulate touch and controller input. A rendered postcard, downloadable PNG, storage denial, repeat walks, a late renderer and preserved campaign and backup data are covered. Run `npm run test:browser -- --lights` to repeat the targeted Chrome checks.

- [x] Extend [tour tests](../../tests/winter-lights.test.js) and [browser checks](../../tests/browser.js). The local runs of `npm test`, `npm run test:browser -- --field`, `npm run test:browser` and `npm run test:browser -- --lights` passed. The tests compare the campaign and backup before and after exit, reload, interrupted loading and replay. They cover blocked storage and a fresh visit without a campaign.
- [x] Test Firefox separately from the Chromium suite. Check both direct links, first visible frame, movement, reveals, return visit and exit with WebGL and the Canvas fallback.
- [ ] After deployment repeat the cold loads from both printed cards. Test on a physical phone and controller. Check the available sharing options on each device.
- [x] Check keyboard, simulated touch and gamepad input, portrait, reduced motion, solo and companion play. Verify that normal Explore starts after leaving a tour.
- [ ] Give a resident of each town and a first-time visitor the link without instructions. Ask what they recognized, what they learned, which parts were invented and where they would go. Revise any scene that needs a verbal explanation.
- [x] Prepare [printable QR cards](visitor-cards.html) for [Eagle River](visit-eagle-river.png) and [Conover](visit-conover.png). Both codes were decoded locally and point to their GitHub Pages town links.
- [ ] Ask the Eagle River Area Chamber and volunteer builders to check the castle story. Ask the Conover Chamber and Town Park Committee to review the hill and trail. Verify sources, dates and permissions before publishing partner material.
- [ ] Record how many playtesters finish each discovery, save a stop and find official visitor information unaided. Report these as expressions of interest. Keep personal photos, location and identities out of the report. No partnership or endorsement is assumed.

**Decision after the pilot.** If players can retell both stories and plan a visit unaided, reuse the Field Notes, stamps and trip controls for the [Greater Wausau tour](todo.md#next-tour--greater-wausau). Otherwise revise the missed clue or the visitor action first.
