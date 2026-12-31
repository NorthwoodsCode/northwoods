# Northwoods

[**Play Northwoods**](https://northwoodscode.github.io/northwoods/) · [Go directly to the world](https://northwoodscode.github.io/northwoods/#explore)

Explore Wisconsin as Timber, a gray wolf. Follow a snowmobile trail, take the highway north from Wausau or stop at a fishing shack. You choose where to go and which stories to follow.

![Timber resting in the snow beside the lake](site/assets/timber-winter.webp)

## Play locally

From the repository root, with Node.js 20 or newer, run `npm start`. Open [127.0.0.1:4327](http://127.0.0.1:4327/). The game runs directly from this checkout. No build, dependency install, API key or cloud account is needed to play. Stop with Ctrl+C. To choose a different port, run `PORT=4330 npm start`.

## Start playing

Select **New Game** to begin at the den. **Continue Game** resumes your last save. Enter or Space starts play from the main menu when no button has focus. **Settings**, **Controls** and **Credits** are below the season picker. Press **P** or **Esc** to pause.

The map starts without a mission. Press **M** to pin a destination or choose **Track story** for the wolf rescue and Wausau repairs. Selecting a different route replaces the current one. **Clear waypoint** or **Stop tracking** keeps progress and removes the directions. Switch back to the Wausau map if the northern towns are showing.

For a quick game, press **G** on foot or open **Map → Town stops → Games**. Choose a [game and venue](#games-around-wisconsin) to travel straight there.

Open **Map → Town stops → Fairs & gatherings** to visit the market or earn prize money. Spend it on a home under **Town stops → Cabins & garages**.

## Choose a season

Pick **Winter**, **Spring**, **Summer** or **Fall** before playing. To change seasons later, pause and choose **Main Menu**.

- Turn on **Wisconsin calendar** to use local time in Wisconsin. Spring starts March 1, summer June 1, fall September 1 and winter December 1. Selecting a season switches back to manual control.
- Use the left and right arrows while a season button is focused. On a controller, use the D-pad or left stick, **Y** for the calendar and **A** to select and **Start** or **X** to play.
- Under **Map → Forecast**, choose dawn for spring mist or a summer storm front for rain. In fall, look for copper maples and drifting leaves. Reduced motion disables the moving particles and storm lighting effects.

Winter is the default. Your browser remembers the choice independently of the trail and its backup. When browser storage is unavailable, the choice lasts for the current page session. Seasons change the scenery, daylight and weather. Existing lake crossings, vehicle handling, ice hazards and winter activities remain available in every season.

## Explore Wausau, Wisconsin

Timber can roam across about 14.8 square kilometres of terrain inspired by Wausau and northern Wisconsin. From the den, look left for the ski lights on Rib Mountain and right for the downtown skyline. Head across Lake Wausau, climb to the beacon for a [view from the summit](art/stills/rib-mountain.jpg), or wander the snowy streets. The landmarks and distances are compressed for play. Timber has more grip on snow, so leave room to stop on ice.

**Driving from Wausau to Weston**. Press **M → Town routes → Greater Wausau → Annabelle Court**. From Third Street near the 400 Block, follow the turn cues to Forest Street, take Grand Avenue south and bear left onto Schofield Avenue. Turn right onto Von Kanel Street, cross East Jelinek Avenue and turn left onto Annabelle Court. The trip covers about 2.8 km in the game. Choose **Wausau** on the same map for the trip back. **Northwoods & towns** brings back the regional routes.

Look for Foundry on 3rd and the Children’s Imaginarium just south of Washington Street. In Weston, try the Municipal Center, the Aquatic Center and D.C. Everest. Use the Thomas Street bridge to cross from the west side to Grand Avenue. Follow Exit 173 from WIS 29 for Camp Phillips Road, or choose Mountain-Bay Trail to reach Municipal Street. The [Greater Wausau map notes](docs/greater-wausau.md) describe the source data, scale and playable shortcuts.

![Amber vents on Timber’s back facing Lake Wausau, with Rib Mountain and downtown on the horizon](art/stills/explore.jpg)

### Drive to Wittenberg and Antigo

Choose **M → Town routes → Wittenberg & Antigo**. In the eastern towns, **Town routes** opens this map directly. All 12 stops are available from the start. Follow the gold line or take a detour.

- Take WIS 29 east from Weston past Hatley. Leave at **Exit 195** and turn south for Wittenberg. Follow Genesee Street to Grand Avenue and choose **Walls of Wittenberg** for the murals and sculpture garden.
- North of the interchange, turn off US 45 onto Casino Drive for **Ho-Chunk Gaming**. Park under the lighted canopy and walk in. Talk to Robin, stop for a meal or approach a machine or table. Press **E** or tap the prompt to play.
- Continue north past Birnamwood and Aniwa to **Antigo**. Walk around the old library to see the locomotive and caboose. From **Springbrook Trail**, step off Second Avenue onto the boardwalk. Head up Neva Road for the north side, or choose **Wausau** for the return along WIS 52.

The [eastern map notes](docs/eastern-wisconsin.md) cover the route, local references and how the towns fit into Explore.

### Getting around in Explore

While you roam, the weapon buttons stay hidden until you aim, fire, switch weapons, turn on Vision, track the story or enter combat. Hold the right mouse button or left trigger to aim. Press **Q** to cycle weapons. To keep the buttons visible, select **Settings → Always show on-foot controls** on the main menu. You can spot the optional crystals by aiming or using **Vision**.

**Follow camera** is on by default. As Timber moves on foot, the camera eases behind him and returns to its usual height. Drag, use the arrow keys or move the right stick to look around. The camera waits a second after you finish looking or aiming, and stays put while you stand still. To keep manual control, pause with **P**, **Esc** or the pause button and switch **Follow camera** off. The browser remembers your choice across trails.

At first light, look just left of the ice hollow for [three lanterns on the lake](art/stills/fishing-village-mobile.jpg). Follow the curved snowmobile tracks between the [fishing shacks](art/stills/fishing-village.jpg). The chimneys smoke in the wind and the lanterns stay lit through squalls. Back on land, look for fire number **151073** and the $5 firewood rack at Spruce cabin.

Tap the minimap or press **M** to open the [Wausau map](art/stills/wausau-map.jpg). Choose a place, select **Track deer** or tap anywhere on **Game trails** to drop a GPS pin. The compass shows metres remaining along the route. A solid gold line marks the stretch checked against nearby obstacles. A dashed line and **≈** mean the rest of the trip is an estimate. Watercraft follow blue routes. A turn arrow marks the next junction or crossing. The distance in the turn instruction counts down to that maneuver, while the distance underneath counts down to the stop.

The GPS favors roads for cars and connected groomed trails for snowmobiles. It can change bridges if the approach or deck becomes blocked. Pins on known buildings lead to a door or driveway. If a destination is inaccessible, the GPS marks the last reachable point in orange. **Howl** or **Vision** reveals the local trail in the snow. After the rescue, the white wolf scouts ahead when you howl. Arrive at your waypoint or select **Clear waypoint** to end directions.

**Driving between towns** — Open **M → Town routes** or tap the minimap and choose **Town routes**. Tap a town dot or choose a name. For **Land O’ Lakes**, head north on Third Street from downtown Wausau, cross WIS 29 and follow US 51. Keep right at the Merrill fork. The left branch crosses the Tomahawk bridge toward Minocqua. Follow the gold arrows and turn prompts to the town stop. Select the highlighted town in the list again to clear the route. The driving map uses compressed game distances. **Northwoods ↑** still offers expeditions and unlocked fast travel.

**Live minimap** — Tap the diagonal arrows beside the map or press **Z** to expand it while moving. Use **+** and **−**, the mouse wheel over the map or **]** and **[** to zoom. Tap the range between the buttons or press **0** for automatic zoom, which shows more ground at speed and zooms in near turns and destinations. Manual zoom holds until you select **Auto**. The compass button or **O** switches between north up and heading up. The browser remembers the orientation. Look for street and trail names, nearby services and the edge marker for a distant destination. Orange circles warn of thin ice.

| Action | Keyboard and mouse | Standard controller |
| --- | --- | --- |
| Move relative to the camera | WASD | Left stick |
| Look around | Drag or use arrow keys | Right stick |
| Walk or sprint | Hold C to walk or Shift to sprint | Tilt slightly to walk or press the left stick to sprint |
| Jump or interact | Space or E | A or B |
| Dodge during combat | X with an optional direction | Click the right stick |
| Open map and select a place | M, Tab and Enter | Back, D-pad up/down and A |
| Open the Field guide | B, Tab and Enter | D-pad right, then up or down and A |
| Choose a side trip | J, Tab and Enter | Open the map and choose Journal |
| Track a northern expedition | N, Tab and Enter | Open the map and choose Northwoods |
| Track a scent or toggle vision | H or V | Left bumper or X |
| Aim over Timber’s shoulder and fire | Hold right click to aim, left click to fire | Left trigger to aim, right trigger to fire |
| Change weapon | Tap Q to cycle or hold Q for the wheel | Tap or hold the right bumper |
| Photo mode or pause | F or Esc | Y or Start |

Hold **Q** to slow the action and open the weapon wheel. Point at a sector, use the arrows or press **1** for Laser, **2** for Tracers or **3** for Fireball. Release **Q** to equip or press **Esc** to cancel. With a controller, hold the right bumper and aim the right stick, then release the bumper. On touch, hold the weapon name, lift your finger and tap a sector. Tap the center to cancel.

### Pine Junction and strange sightings

Choose **Map → Town stops → Travel to Pine Junction**. You’ll arrive outside the No Vacancy motel. All twelve Main Street buildings have walkable interiors. At the front door, interact with **E**, controller **B**, or the on-screen prompt. Walk forward to the counter. Use the middle for service, the left side for conversation or bank withdrawals, and the right side to talk to a customer. Walk back to the door to leave.

| Main Street stops | What to do |
|---|---|
| Last Drop, Kraut & About, County Jail | Repair a damaged vehicle, pack lunch or check incident reports |
| Pine Memorial, Cold Cash, No Vacancy | Recover, deposit or withdraw $10, or sleep until 6 AM |
| The Fifth Leg, Buck & Barrel, Three Owners | Get a ration, reduce weapon heat for 90 seconds or locate a vehicle |
| Pine Plaza, Dollar Holler, World’s Largest | Collect trail mix, sell a berry or claim a museum stamp bonus |

Open **Map → Fleet → Town** to pin a shop or look under **Strange sightings**. Three of nine leads are active at a time. Start with **Cattle class** by the airstrip. Walk up to the question mark, then follow the new prompt. Each completed encounter pays $25 in game cash. The Bigfoot sighting requires a saved photo from 4–24 metres away. Two other leads unlock a lab and a hidden casino entrance. The two casino locations share the same play chips and unfinished hand. Your bank account only accepts job and encounter cash.

**Random UFO sightings** can happen outdoors on foot or while riding, even after you finish Cattle class. Watch for a saucer crossing a gap in the trees or scanning the snow with a turquoise beam. It can keep pace with your sled for a few seconds.

- **Hijack UFO** during either sighting. Press **T** or tap the turquoise button before the countdown ends. On a controller, use **D-pad left** on foot or **right bumper** while riding. Timber takes the controls in midair and leaves his previous ride parked. Fly to flat, open land and choose **Land** when the display says **Clear**. You keep the last saucer you landed alongside the Pine Junction UFO. Before that first landing, **Recover** or a reload returns Timber to his previous ride or spot on foot.
- **Photograph the UFO** to earn the **Close encounter** badge. Press **F** or tap the camera to freeze the scene, frame the ship until the viewfinder says **UFO**, then choose **Save PNG**. You can close the camera and hijack the same ship. Your GPS pin stays in place.

**Map → Fleet → More** lets you pin the nearest **Dodge Viper** or **GMC Hummer EV**. Look on Fourth Street by Wausau’s Grand Theater or at Three Owners in Pine Junction. Walk up and press **E** or tap **Drive**. The red Viper with twin white stripes is quickest on packed roads. The yellow Hummer pickup keeps its grip in deep snow.

The same page lists the patrol cruiser, tow truck, bicycle, motorcycle, golf cart and tractor. Choose **Special** for the monster truck, bulldozer, helicopter, bush plane, UFO, freight locomotive and jet ski. **Classic** returns to the first page. Pin a vehicle for directions.

**Fly the parked UFO** from the snow just west of the Pine Junction helipad. It’s available from the start. If you hijacked a UFO in midair, start at step 2.

1. Walk up and use **Board UFO** (**E** or controller **B**). Press **Space**, controller **X** or **Take off** for vertical lift.
2. Use **W/S** to fly forward or reverse and **A/D** to turn, or use the left stick. Release to coast to a hover. **Shift**, left trigger or **Brake** stops you faster. Top speed is 120 mph.
3. Use **+ / −**, D-pad up/down or the on-screen buttons to set a height of 10–60 m above terrain. The UFO starts at 30 m. Pin a destination to fly straight toward it.
4. Look for **Clear** on the altitude display over flat, open land. Press **Space**, controller **X** or **Land** to descend in place. Press again to cancel. Once down, **Exit UFO** and use Fleet to find it again. **Recover** or a reload during flight returns you to your takeoff spot.

* The patrol lights and tow winch use **X**, controller **A**, or the labeled button. Stop within 14 m of a parked land vehicle with a clear path to pull it toward the tow truck.
* Cross the street for the helipad and runway. Press **Space**, controller **X** or **Take off** to fly. The helicopter lifts from a standstill. Accelerate the plane to 20 mph first. Steer and adjust speed with the driving controls. Use the same takeoff control to land on clear ground or cancel a descent. Saving midflight returns you to the departure point.
* The train runs in both directions along the spur south of the runway. Find the jet ski on Lake Wausau northeast of the den. It rides on ice and water.
* Repeated impacts can cause a flat tire or engine fire. Fire crews try to save the engine. A further hit can cause a blast and damage nearby vehicles. Use **Repair** to get moving again. The Lake Wausau destination is safe to park on. Two small thin-ice patches remain, one west of the Lake Wausau fishing hole and one at Eagle River. When thin ice collapses under a land vehicle, it sinks briefly and returns to its last stable position with damage.
* Breakable shop windows, fences and streetlights stay broken in your save. Knocking out a streetlight cuts power to the counters for 45 seconds. Bystanders can flee, gather, record a crash or recall how you treated their neighbors. Drivers can honk and medics respond to pedestrians who get knocked down.

### Ghosts in Wausau and the woods

Choose **Map → Forecast → Night** and face the Grand Theater from across Fourth Street. Watch the usher check a ticket and drift through the wall. Sightings are most frequent from midnight to 3 AM. **Vision** (**V** on foot) makes a faint figure easier to see.

- In Wausau, look for a skater tracing figure eights on the 400 Block, a lantern crossing the Scott Street bridge and a pedestrian slipping into a storefront on Third Street. A fisherman floats over Lake Wausau and a skier glides down Rib Mountain.
- On wooded trails, watch for a lumberjack, a lost hiker, a silent watcher or a white apparition. Closing the distance can scare off the hiker or watcher. A spirit wolf may follow you, especially under the aurora. On a snowmobile, a phantom rider can pull alongside and race ahead.

You can walk or drive through any of them. Ghosts leave your waypoint, mission and vehicle alone. Timber, nearby witnesses and radio dispatch may comment on a sighting. Their switches are under **Map → Fleet → Town → Captions**.

### Hatley deer camp

Open **Map → Town stops → Deer camp**. Choose **Travel to camp** or **Pin camp**. If you drive from Wausau, turn left at the deer camp sign on WIS 29 just before Hatley. Park and get out to meet Dale Kowalski, Uncle Gary, Big Ron, Barb Jensen, Chad from Illinois and Warden Peterson.

Follow the gold **?** and interact with **E**, controller **B** or the touch button. Follow the **!** for the second step. You might need to walk over to the trail camera or read the tag on Gary’s prize buck. Once you’ve checked the snoring under Dale’s stand, you can also howl with **H** to wake him. Give Timber a moment to weigh in.

The camp menu tracks ten shuffled stories. Your save remembers the order, unfinished scenes and which stories have paid their 3 XP. The hunters still have things to say after all ten. **Map → Fleet → Town** has the caption controls and **Overheard** history. The animals in these scenes are separate from the survey herds and photo challenges. This first phase covers camp life and encounters only.

### Journal outings

Open **Map → Journal → Outings** or press **J** and choose **Outings**. Select a tracked trip again to pause it. You can resume it after reloading.

- **Fish On!** After reuniting the pack, check the south hut at Northwoods Bait & Tackle. Turn on Vision, follow the ripples to the abandoned gear and look east for an orange parka. Walk the angler to the blue hut and light the shelter for 60 XP. If you get ahead, the compass points back to the angler.
- **Bald eagle and beaver.** Follow either river marker on foot. Open Photo mode at the marker to frame the animal and select **Save PNG** to log its portrait. Watch the beaver carry branches and the pool spread behind the dam. These photos are separate from the original wildlife album.
- **Folklore.** Follow a lead from the Hodag Hideaway board in Rhinelander or choose any of the seven sightings. Follow the White Buck slowly and stop near the birches. Watch for the Jackalope by standing still. Every encounter adds an ink sketch. Return to the board with all seven for the brass scale. These are fictional stories in Timber’s world. The North Line has its own ending.
- **Travel to Weston** skips the drive from downtown and starts on Schofield Avenue near Von Kanel Street. Head east and turn right on Von Kanel Street, cross East Jelinek Avenue and turn onto Annabelle Court. The west turning circle is surrounded by spruce trees. The houses are on the east end. **Annabelle Court** pins the route if you prefer to drive there. The street order and west bend follow the [village zoning map](https://www.westonwi.gov/DocumentCenter/View/1339/ZoningMap). The family houses and nearby shop names are fictional. Look for the blue glass crown on Dudley Tower across the river in Wausau.
- **Say hi** to Brandon and Amanda outside the last tan house on the north side of Annabelle Court, just before the east turning circle. Xena, a light-grey cat with a white chest and white angel wings, sits beside Maple, the yellow Lab with a white-tipped tail. Walk up the driveway for all four greetings. Photo mode hides the speech bubbles.

### Cabins and garages

Choose **Map → Town stops → Cabins & garages**. Spruce cabin costs $90 and West cabin costs $150. You can own both. Each permanent deed includes one garage bay east of the cabin. Use **Pin on map** for directions or **Travel here** on foot to visit before you buy. Visitors can still enter, rest at the stove and play cornhole outside.

* Walk inside and step forward to **Manage cabin**. You can also select your cabin from Town stops. Open **Furniture** to buy a quilted bed, pine sofa, bookcase, lamp, fern or ribbon rack. Each piece appears in its own spot. Select it again to store or replace it for free. Walk left to rest in bed. The rack displays a ribbon for each of the four county competitions you've won.
* At home, select **Home garage** or use the **Garage desk** at the right post of the garage entrance. Select a registered vehicle to deliver it to the empty bay. Your first registration is free. Use [Fleet → Garage](#garage-and-handling) to register a different vehicle or customize it. Delivery moves the vehicle with its paint, cargo, damage and upgrades. Drive south out of the bay to make room for another.
* Deeds, furniture and parked vehicles save with your trail. Earn cash through market sales, fair competitions, plowing or chance encounters.

### County fair, farmers market and snowmobile gathering

Open **Map → Town stops → Fairs & gatherings**. All three stops are open every game day and season. Choose **Travel here** on foot or pin the stop and drive. Walk up to the awning and interact with **E**, controller **B** or the on-screen prompt. You can also start any competition from **Games**.

* **Marathon County Fair** sits north of WIS 29 west of Marathon City. Look for the Ferris wheel and red tent. Try the midway or enter the motor arena. The fair supplies the cars and tractor, so a derby crash leaves your own vehicles untouched.
* **Farmers market** is at the green stand just east of the fair. Sell cedar, berries or copper for $6 each. The market pays $12 for one of those materials each day, rotating at midnight. Buy berry preserves for trail mix, cheese curds for a ration or maple pancakes to recover food, warmth and stamina. Gather stock using **Field → Craft**.
* **Lake Wausau Snowmobile Club** meets at the blue awning on the lake. Meet the riders, take either of the two club sleds out in Explore or race Jo and Cal on a 540 m course. **Find west sled** and **Find east sled** track the actual sleds wherever you parked them.

### Games around Wisconsin

Play on foot with **E**, controller **B** or the touch prompt at a venue. You can also open **Games** with **G** and choose a location. Traveling replaces the current route. Park before you play and finish any active escort or timed event first.

| Game | Where to play | How to win |
|---|---|---|
| Ring toss | County fair · $20 | Ring three different bottle caps in five tries. Tap or aim with the arrows. Compensate for the wind before tossing. |
| Demolition derby | County fair · $50 | Hold Gas and steer the gold car. Land a hit and have the most hull left after 35 seconds, or knock out your rivals. |
| Tractor pull | County fair · $35 | Pull at least 85 m in 18 seconds. Hold and release Throttle to stay in the green band. Shift up with right and down with left. |
| Snowmobile rally | Lake Wausau · $40 | Hold Gas. Steer through at least five of seven gates and finish first. Missing flags costs speed. |
| 8-ball pool | Rusty Musky | Break against Jo Lam. Clear your solids or stripes before sinking the eight. **Line up** suggests a shot. |
| Bowling | Antigo Lanes on Fourth Avenue | Aim beside the head pin. Choose a straight roll or a left or right hook. Bowl 100 or more in ten frames. |
| Cribbage | Rusty Musky, The Old Fashioned, Mill Pond Tavern and Hatley deer camp | Race Lou to 61 or choose 121 before discarding. Peg up to 31, then count hands and the crib. |
| Sheepshead | Rusty Musky and Mill Creek Supper Club in Wittenberg | Pick up the blind and take 61 points alone, or pass and defend in a three-player game. |
| Bar shuffleboard | Mill Pond Tavern on Howard Street in Wittenberg | Slide past blue without falling off the far end. A weight hanging over the edge scores four. |
| Pinball | Antigo Lanes, Rusty Musky, The Old Fashioned and Mill Pond Tavern | Score 1,500 with three balls. Tap either side of the table for a single flipper. |
| Arcade cabinets | Antigo Lanes and the north wall of the Ho-Chunk gaming floor | Ski through flags and jump over trees in **Pine Run**, or blast meteors in **Star Patrol**. Score 1,500 in 45 seconds with three lives. |
| Miniature golf | Pine Bend on Alderson Street in Weston | Bank around the timbers. Finish six holes in 18 strokes or fewer. |
| Cornhole | Spruce and West campgrounds beside the cabins | Adjust for wind. A bag on the board scores one and a bag in the hole scores three. |
| Curling | East side of the 400 Block rink in Wausau | Curl around guards and leave red stones closer to the button than the nearest blue. |
| Horseshoes | Hatley deer camp lodge | Land inside the circle for one or throw a ringer for three. |

Shuffleboard, curling, cornhole and horseshoes each run three rounds of four throws per side. In the camp games, opposing points cancel after each round.

Tap the board to aim or select cards. Use **← / →** to adjust, **↑ / ↓** to set power, **Space** for the main action and **Q** for the second action. On a controller use the left stick or D-pad, **A** and **Y**. **H** or **X** shows the rules, **P** or **Start** pauses and **Esc** or **B** exits.

Wins award 8 XP plus any cash prize shown above. Completed games, wins and best scores save with the trail. Leaving or reloading ends the current round and returns Timber to the venue. These games use no casino chips.

### Ice fishing

Open **Map → Town stops → Ice fishing → Travel to Lake Wausau**. You can also walk to the red flag beside the green shack. On foot, choose **Ice fish** with **E**, controller **B** or the touch button. The second hole is beside the red shack at Eagle River. Pin it from **Northwoods → Ice fishing** or fast-travel there once you’ve discovered Eagle River.

1. Choose shallow or deep water with **Q** or controller **Y**. The two fish shown are the species you can catch there.
2. Press **Space** or **A** to drop the line. Tap again to jig and draw a fish closer. When the bobber dips, press again to set the hook.
3. Hold to reel and let go to ease tension. Keep the marker in the green until the fish reaches the hole. Too much tension snaps the line. Too little lets the hook slip.
4. Release with **Space** or **A**, or keep the fish for one ration with **Q** or **Y** if the pack has room. Either way you earn XP. The fishing menu saves catch counts and personal bests for all six species.

On touch, use the labeled buttons. **P** or **Start** pauses fishing. **Esc** or **B** leaves the hole. Reloading returns Timber to the ice with completed catches saved.

### Darts

Open **Map → Town stops → Darts** to travel to the green fishing shack at Lake Wausau or Eagle River. Discover Eagle River first to unlock travel there. Walk up to the board on the front wall and select **Play darts**. At Lake Wausau, step back to the red flag to fish again.

For an indoor match, pin **The Old Fashioned** downtown or **Rusty Musky** on the lake. Visit the counter and choose **Play darts**. At the Rusty Musky, warming up opens the menu when the power is on.

Each venue has its own opponent. Start at 301 and take turns throwing three darts. The thin inner ring triples the number (T), the outer ring doubles it (D), and the outer bull scores 25. Reach exactly zero on a double or the 50-point bull to win. Overshooting, leaving one point, or reaching zero any other way cancels that turn’s score. The scoreboard suggests finishes and the board highlights the next target in gold.

| Action | Mouse and keyboard | Touch | Controller |
| --- | --- | --- | --- |
| Aim | Point, arrows or WASD | Tap or drag on the board | Left stick or D-pad |
| Steady one throw per turn | Q or Shift | Steady | Y |
| Throw or rematch | Click the board to throw, or press Space | Throw or Rematch | A |
| Pause or leave | P or Esc | Pause or Leave | Start or B |

Wins earn 8 XP. The Darts menu shows your wins and fewest darts used to win. Leaving mid-game ends the match without recording a result.

<a id="free-ride-on-a-snowmobile"></a>

<a id="free-ride-with-snowmobiles-pickups-and-atvs"></a>

### Free ride

Open [the world locally](http://127.0.0.1:4327/#explore). From the den, walk right to the green ATV and press **E**. Press **T** while stopped to switch to the red pickup beside it. Try the orange snowmobile to the left of the starting point. You can park anywhere with space to get out.

Open **Map → Fleet** and choose a vehicle type. The list shows the nearest parked one of each type, its location and distance. Pick one to set your GPS. Colored diamonds mark parked vehicles on the game map. **Sled**, **Pickup** and **ATV** also have shortcuts. To change vehicles, stop within 6.5 metres of another one with a clear path between you. Pin a vehicle first to give it priority.

| Third person | First person |
| --- | --- |
| ![Cinematic view of the pickup and ATV near the den](art/stills/vehicle-switch.jpg) | ![A deer ahead of the pickup on the lakeshore](art/stills/pickup-cockpit.jpg) |
| ![Timber crossing the ice with the Wausau skyline ahead](docs/tourism/free-ride.jpg) | ![The dashboard and headlight beam from Timber’s seat](docs/tourism/free-ride-cockpit.jpg) |

| Action | Keyboard | Standard controller | Touch |
| --- | --- | --- | --- |
| Enter, take the wheel or exit | E | B or ○ | Tap the vehicle prompt |
| Take the wheel when another action is offered | T | D-pad left | Take wheel |
| Hijack a random UFO during a flyby or scan | T | D-pad left on foot, right bumper while riding | Hijack UFO |
| Switch to a nearby vehicle | T | Right bumper | Switch to… |
| Throttle, reverse and steer | W/S and A/D | Left stick or right trigger for throttle | Drag the stick |
| Drift through a turn | Hold X and steer | Hold A and steer | Hold Drift and steer |
| Raise or lower a snowplow blade | Tap X | Tap A or × | Lower blade or Raise blade |
| Look around while driving | Drag or use arrows | Right stick | Swipe |
| Look behind | Hold R | Hold right stick button | Hold Rear view |
| Toggle cinematic camera | V | D-pad left | Video camera icon |
| Boost | Space | X or □ | Boost |
| Stop | Shift | Left trigger | Brake |
| Switch view | C | Y or △ | First person or Third person |
| Recover on clear ground | G | Left bumper | Recover |

| Vehicle | Where to find one | How it handles |
| --- | --- | --- |
| SUV | Spruce turnout, East Wausau | Keeps its grip in snow and on ice |
| Sedan | Grove road, Downtown | Fastest on packed roads, slows in powder |
| Semi-truck | Marathon freight, Conover yard | Three-axle tractor without a trailer. Allow room for wide turns |
| Side-by-side | Left of the pack den, Conover trail | Tight turns and quick starts in deep powder |
| Snowplow | West of the den, Wausau, Marathon farms, Hatley | Lower the blade to clear snow. Speed drops and the blade control replaces drift |
| Airboat | Wausau inlet, Wisconsin River, Eagle River ice | Propeller-driven hull glides over ice and open water. Stop at shorelines, docks and bridges |

The pickup is faster than the ATV on packed roads. The ATV turns tighter and accelerates faster in powder. In third person the camera follows again after you stop looking around and start moving. The cinematic view follows from a low angle and swings with distance travelled. Reduced motion keeps that angle fixed.

**Drifting** works best with some room to turn. Try the open end of the Pine Junction runway. Reach about 12 mph, hold **Drift** and steer into the turn. Keep the throttle on to carry speed. On a phone, push the stick diagonally forward while holding **Drift** with your other thumb. Starting a slide cuts boost.

The speed display shows your slide angle and distance in metres. Steer briefly the other way to catch the rear, or hold the opposite turn to link two bends. Center the steering and release **Drift** to straighten out. Ice takes longer to grip than packed snow. After a slide of at least 3 metres, the display briefly shows the final distance.

Hatley deer camp has a pickup and an ATV on opposite sides of the entrance. Look for the other pickups on WIS 29 and by Conover depot. Two more ATVs wait at the supper club and Eagle River landing. You can drive the Last Call pickup, the lakeside logging rig and both snowmobiles outside the Rusty Musky.

Try the signed trail on the east side of Eagle River. Follow the diamonds around the lake and turn north toward the Conover rail yard. Packed trails grip better than ice. Deep powder slows the sled, and thin ice cuts the boost. The valley, distances and trail conditions are fictional.

**Woodland sled trails** add 3.6 km of packed snow. Back up a few metres from the den sled’s starting spot to join **Spruce Loop**. Follow the turquoise diamonds beside the tracks or the turquoise lines on the minimap. In free ride, the current trail name appears above the steering controls.

| Trail | Where it goes |
| --- | --- |
| Spruce Loop | From the den past Spruce cabin, the maples and the paper birches |
| Tamarack Loop | West from Spruce cabin through the marsh, west birches and glacial ledges |
| Red Pine Loop | South from the maples around the red pines and back to the birches |
| Junction Spur | From Red Pine Loop to the west end of Pine Junction |
| East Ridge | From the paper birches through the eastern woods to the Mountain-Bay Trail near Hatley |
| Musky Run | From the Rusty Musky turnout to East Ridge |
| Jack Pine Run | From the Rhinelander trail around the east side of Eagle River to the Conover trail |
| Lost Lake | A western detour around the lake on the Minocqua to Boulder Junction route |

Glancing hits let you slide past posts, trees and walls. If you hit an obstacle head-on, back up and steer away. If you're wedged in both directions, hold forward or reverse for 1.25 seconds to free the vehicle automatically. Damage stays until you use **Recover** or **Repair** (**G** or **left bumper**). Manual recovery looks for a recent clear stretch or a nearby spot with room to drive and get out.

The 16 sleds start near the Lake Wausau Snowmobile Club, the pack den, Spruce cabin, the fishing huts, the Rusty Musky, the Wausau riverfront, Tomahawk landing, Minocqua, Rhinelander, two Eagle River stops, Conover, Boulder Junction and Land O’ Lakes. Your local Explore save remembers parking for all 58 regular vehicles, any borrowed vehicles and your GPS pin. A ride resumes at rest. Hop off to interact with people and objects, use weapons or fast-travel. Finish the rescue escort or boss fight before mounting.

### Garage and handling

Stop and open **Map → Fleet → Garage**. You can also choose **Vehicle garage** at the Timberline Motors counter after reuniting the pack. The garage starts with your current vehicle or one you own. Use the arrows to browse the 49 eligible land vehicles by distance. Your first registration is free. Another costs $50 in game cash. You can still use unregistered vehicles. Choose **Locate vehicle** to find a specific machine even if another of the same type is closer.

Pick a paint finish and spend cash from jobs or encounters on parts. Your registration, color, parts and cargo stay with that individual vehicle across saves. Parts are sold only for compatible models.

| Part | Base price | What changes |
| --- | ---: | --- |
| Ice studs | $30 | Stronger grip on lake ice. Thin ice still cuts boost. |
| Engine tune | $50 | 25% more acceleration under power |
| Long-travel shocks | $40 | Less body movement on bumps and more margin on hard landings |
| LED light bar | $20 | A wider, longer light beam |
| Cargo rack | $20 | Holds 12 extra crafting materials. Load or unload in Garage within 6 m of the parked vehicle. |
| Recovery winch | $40 | Stop within 14 m of a parked vehicle and use **X**, controller **A** or **Winch** to pull it. Drift remains available while moving. |

Automatic shifting is the default. Select **Transmission** to try three manual gears. Shift with **− / +**, D-pad down / up or the buttons on the speedometer. Start in M1 for low-speed torque, then shift to M2 and M3 to pick up speed. Reverse and the brake work in every gear. Restarting or remounting puts you in first.

On tight turns the rider leans into the bend. Trucks roll outward, braking shifts the load forward and individual wheels follow bumps. In deep powder, holding the throttle wide open at full lock can bury the vehicle. Straighten out, ease off, reverse or drop into M1. Reduced motion keeps the view steady.

### Jumping on foot

Tap **Space**, controller **A** or **Jump** for a short hop. Hold for about a fifth of a second to leap higher. Sprint first to carry speed over a creek, log or barrier. You can steer a little in the air. Pressing jump just before landing queues one jump. You also have a moment to push off after stepping off an edge.

* From the pack den, head east past the pickup. Approach the picnic table from the south, jump forward onto it and release movement. Face the firewood shed and hold Jump while moving forward to land on the roof.
* You can stand on rocks, crates and parked vehicles, walk off them or jump again. Aim for the top and keep moving toward the lip to scramble up the last few inches. Low steps are automatic. Sprinting into a wooden fence at Pine Junction can break it.
* Run down a steep slope and release movement to skid. Walk to regain traction. A fast crest can carry Timber off the ground without a jump press. A big drop onto flat ground can make him stumble.

### Hill jumps and landings

Take a snowmobile, ATV, truck or other land vehicle over a crest at speed. Where the trail falls away, the wheels or skis leave the ground. For a quick try, get on the pack den snowmobile and boost straight ahead across the inlet. For longer runs, head southeast from the Rib Mountain summit. Ease off before tight bends on groomed trails.

Steer to bank in the air. Forward dips the nose, reverse raises it. Match the slope on landing to keep speed and avoid damage. The shocks upgrade softens the rebound and gives more room for a hard landing. A bad angle or unfinished flip can send you tumbling back to a safe approach. Use **Recover** to repair. Unmarked jumps show the distance on longer flights and leave the six ramp challenges and their crash streak untouched.

### Stunt jumps

Look for orange flags and two chevrons. For a straight run, take the **Conover trail** side-by-side in its original parking spot. Leave the steering centered and press **Boost** to hit Logger’s Launch. For a short first jump near the den, head north between the western plow and the ice crystal toward the flagged snowbank.

| Jump | Approach |
| --- | --- |
| The Bunny Hop | North from the west side of the pack den |
| Ice Breaker | North across Lake Wausau, east of the ice crystal. Try the airboat here. |
| Freight Train | West along the south side of the Marathon dairy, just north of Farm Road |
| Logger’s Launch | West from the Conover trail side-by-side |
| Highway to Hell | East along the south shoulder of WIS 29 near the Wausau plow |
| The Widowmaker | South down Rib Mountain from the east side of the summit |

Drive up the arrows. Speed at the lip determines how far you fly. In the air, use forward and reverse to adjust pitch and steer to bank. Tap **Shift**, the **left trigger** or **Flip** for a backflip. Hold left or right while tapping to do a barrel roll. Start early so the vehicle finishes rotating before touchdown. The chase view keeps the horizon steady during flight. Reduced motion hides the rotation and particle effects.

A failed trick or midair collision returns the vehicle to its approach. Hard landings and high-speed collisions can also damage it. Each damage level costs 12% of top speed, up to three levels. **G**, **left bumper** or **Repair** recovers and repairs the vehicle for free. Nearby locals or the radio crew may have a few words about your driving.

Open **Journal** with **J** to see earned badges. Hold My Brandy rewards your first landing, Wisconsin Airlines a 100-metre jump, Municipal Misconduct a plow landing, and Freight Expectations a semi landing. Crash five jumps in a row for Insurance Fraud or land all six ramps for Frequent Flyer.

### Snow removal

Open **Map → Fleet → Snow jobs → Den service trail**. Follow the GPS to the orange truck west of the den. Press **E** to drive, tap **X** to lower the blade, then drive forward between the orange poles. Your GPS points to the next uncleared section. You can take any of the four plows to any job. The blade also leaves a temporary packed trail elsewhere on land.

| Route | Sections | Pay |
| --- | ---: | ---: |
| Den service trail | 6 | $35 |
| Wausau eastbound | 15 | $90 |
| Marathon farms | 11 | $65 |
| Hatley trail | 15 | $85 |

The last section pays you automatically. Finished routes reopen at midnight on the valley clock. Partly cleared routes carry over. Spend cash at the **Snow jobs** supply counter on trail mix ($10) or heat packs ($15). Use them from **Field guide → Craft**. Cash, inventory, sections and your active route stay in your local Explore save.

### Traffic and roadside help

Open **Map → Fleet → Town** for dispatch, journeys and the resident directory. Scroll with the touchscreen, mouse or D-pad left and right. The 80 named characters include 49 residents on walking routes, 14 circuit drivers, five commuters and 12 emergency responders. Shifts, weather and active calls determine who is outside. The five commuters walk to their cars and drive between home, work and a lunch stop.

Look left from the den for a rider on Lake Wausau. Two snowmobiles cross the lake. A sedan, an SUV, pickups and plows travel the highways. The little white and amber bars on the minimap show moving traffic. Drivers slow for turns, other vehicles, Timber and deer at the highway crossing.

You can take the wheel of all 25 NPC vehicles, including commuter cars, working snowplows and the sheriff, fire and EMS trucks. Walk within 5.25 metres with a clear path and choose **Take wheel**. A dead battery needs a jump-start first. The original driver waits while you drive. You can park, reload and get back in. Pin the vehicle to keep it. Otherwise the driver can reclaim it once you’re over 105 metres from both the parked vehicle and the driver’s route position.

When Timber crashes into another vehicle, both vehicles bounce apart. Heavier vehicles push lighter ones farther. Parked vehicles stay where they slide. Traffic slows and rejoins its route when clear. Driving into pedestrians knocks them down. At about 20 mph and up, one in four hits on average sends them tumbling through the air with two smaller bounces. They get back up and resume their routines. Reduced motion skips the high launches.

Walk up to a resident near the fishing shacks, the Rusty Musky or the 400 Block and choose **Talk** for a local tip. Anglers head out before sunrise. Supper club guests and downtown shoppers follow their own hours. Residents head inside during squalls and leave affected businesses during outages.

An **amber !** above a stopped vehicle marks an optional call. Choose the call on the Wausau map or tap its marker to get directions. You can also help as you pass without changing your current destination. Helping earns **6 XP**.

EMS responds to dead batteries, fire crews to frozen plows and deputies to spills. A two-person crew parks, walks to the driver and handles an untracked call after 45 seconds on scene. Pin the incident to keep it open until you arrive. Only player rescues earn XP.

| Call | How to help |
| --- | --- |
| Dead battery | Get out, walk up to the stranded rider or pickup and choose **Jump-start engine**. |
| Spilled freight | Shoot both crates or ram them at speed. Look for loaded trucks on the western roads. |
| Frozen plow | During snowfall, use a fireball on the blue ice ahead of the blade. |

Try driving the red pickup straight ahead from the den to smash the wooden crates and striped barricade. Keep accelerating or use **Boost**. At low speed they stop you. You can also shoot them on foot. Your save remembers broken scenery and unfinished calls. An untracked call also expires after you spend 75 seconds more than 32 metres away.

### Chance encounters and local trust

Look for a gold **!** outdoors. These short opportunities appear near you and leave your planned route alone. Without a pin, the small arrow below your objective points toward the next step. You can leave without penalty. Encounters expire after 100 active seconds or once you move more than 105 m away. Check **Map → Fleet → Town** for the current encounter and your reputation.

| Event | How to help | Reward |
| --- | --- | --- |
| Stranded rider | Hop off, collect the spare from the yellow bag and fit the belt at the sled. | $35, 2 trust |
| Fish fry delivery | Follow the marker and walk or drive over three blue coolers. | $30, 1 trust |
| Storm relay | In a storm, approach the radio mast on foot. Connect when the lights turn green. | $40, 2 trust |
| Meteor shower | Watch the streaks on a clear night and pick up the glowing rock. | $25 |
| Friends of the pack | Find a blue pennant after a friend's tip or once you're a local legend. Turn on Vision and open the cache. | $45 |

Each encounter also earns 8 XP. A successful roadside rescue earns 2 trust and each finished snowplow route earns 1. Talk to the same person on three different valley days to make a friend, earn 1 trust and get a cache tip. Returning to the same conversation repeatedly in one day counts once.

At 4 trust, **Good neighbor** saves 10% on garage parts. At 8, **Local legend** saves 20%. Hitting pedestrians, smashing Pine Junction property or crashing hard into another driver's vehicle lowers trust. Drive fast near people with a negative score and the sheriff may call you out on the radio. Helping people restores your standing.

### Local stories and radio

Open **Map → Fleet → Town** and pin **The snowblower dispute** near the den. Look for the gold question mark. Walk up to the two neighbors, choose **Hear both sides**, then **Mark the boundary**. Each little scene takes two interactions. An exclamation mark means you’ve heard the setup. You can come back for the ending, even after a reload.

There are ten scenes. Four are available at a time, with another drawn from a shuffled list whenever a spot opens. The sign finder in the same menu points to the nearest unread business sign. Walk up and choose **Read sign** to collect it. There are 20 to find.

The 80 named locals each have their own lines. Try talking to a mechanic after a rough drive or visiting a clerk after buying supplies. Locals remember previous visits, plow jobs, collisions, purchases and rescues. People on the same street also chat with one another.

- **Radio** turns subtitled dispatch calls and driver reports on or off. Hop into a snowplow to hear what the county thinks about its new operator.
- **Neighbors** controls automatic conversations and reactions. **Talk** and rescue instructions stay available when automatic chatter is off.
- **Timber** remembers how long your fish was and which double you needed at darts. He also has opinions about parking immediately after a crash. For a running joke, howl once near the den, wait for Timber’s roll call, then take a vehicle out with **Radio** on. Try howling twice before the directions fade for a different reply. His captions are on by default. Change his setting under **Map → Fleet → Town → Captions**. Your trail save remembers the setting and which lines he’s used.
- Timber can answer a local or driver after their opening line. Listen for the barber on Scott Street, a mechanic after a crash or a deputy if you’ve been driving recklessly. Turn off Timber independently to hear just the locals.
- **Overheard** shows the last eight lines from the current session so you can catch up when you stop.

### Reunite the pack and relight Wausau

Choose **Map → Track story** and howl to reveal the trail to the white wolf. When the reticle locks, fire a fireball at the ice. Approach and choose **Befriend wolf**, then lead the wolf to the den and choose **Reunite pack**. Use **E**, controller **B** or the on-screen interaction button.

| Wausau relay | What to do |
| --- | --- |
| Signal station | Hit the tower with a laser. The six optional crystals appear on the map. Shatter them with tracers for stamina. |
| Lake Wausau | Trot across the [cracked ice](art/stills/thin-ice.jpg). Melt the ice around the brass core with a fireball, then move close and collect it to stabilize the lake. |
| Downtown | Break the crystal jamming the generator with tracers. Stand on the amber paw print while your companion takes the white one. When [both turn green](art/stills/generator.jpg), start the generator. |
| Rib Mountain | Bring the white wolf to the summit and howl together. A green beacon marks the repair and Timber uses 35% less stamina when sprinting. |

The lake and downtown repairs work in either order. If you get there early, choose **Inspect relay** to check what you need first. Select a waypoint to change course. You can keep exploring after the beacon lights up.

### The 400 Block and the Rusty Musky

Choose **Map → Town stops → Downtown tour** to start on Stewart Avenue. Follow the gold line on foot or take the sedan by the curb. Turn left on First Avenue, then right onto the Scott Street bridge. Pass Dudley Tower and turn south onto Third Street for the shops. From the 400 Block, walk east across the square to the Grand Theater or drive around it via Jefferson and Fourth. For the return trip, take Jefferson west to the Washington Street bridge.

Choose **Map → Town stops** in Wausau. Pin a door, turn on **Vision** and use **E**, controller **B** or the interaction button when you reach the counter. Every purchase is optional.

| Stop | When it opens | What you can do |
| --- | --- | --- |
| Grounding Stone Counseling | From the start | Meet Amanda, LCSW, the mental health therapist who owns and runs the clinic. Chat or take a seat to restore warmth and stamina. |
| The Old Fashioned | From the start | Read a bit of Wausau history and track **River lights** or **US 51 north**. |
| Badger Stop | From the start | Swap a berry for a ration or travel free to the den or any northern town you’ve visited. Fast travel pauses while you lead the white wolf home. |
| Timberline Motors | Reunite the pack | Spend two patrol gears on a harness, capacitor, lining or field lens. |
| Pine Hollow Trading Post | Restart the downtown generator | Exchange two of one material for one of another or open the crafting bench. |

Look for **Grounding Stone Counseling** on the north side of Scott Street, just west of Fourth Street. The green and white building has a sign with three stacked stones. Amanda walks outside from 8 AM to 6 PM in fair weather. You can visit her at the door at any time.

Restarting the generator lights up [the 400 Block](art/stills/400-block.jpg). Glide across the outdoor rink with the skaters, look for the snow bear and head to the warming house by the north end to recover warmth and stamina.

**Last Call at the Supper Club** becomes available after you reunite the pack. Pick it in **Town stops** or at The Old Fashioned, then start the trip at [the Rusty Musky](art/stills/rusty-musky.jpg) on Lake Wausau. When the blizzard hits, [follow the utility line](art/stills/last-call.jpg) east. Check three poles and repair the transformer. Meet the two travelers by the pickup and lead them west to the restaurant. They’ll wait if you sprint ahead. Walk them to the door and choose **See travelers inside** for 10 XP. The club stays warm on future visits.

You can pause Last Call in **Town stops** or switch routes. Resume it there to pick up where you left off, even after a reload.

### The North Line

Press **B** or choose **Map → Field → Trails → Track campaign**. You can head straight for the river clock or bring the white wolf along after the rescue. The compass follows the next step. Vision draws the way around obstacles. Changing your destination keeps your progress, including any northern expeditions you finished before starting the campaign.

If you befriend the white wolf during a campaign or patrol, the compass guides you back to the den. Choose **Reunite pack** there to resume your route. The patrol timer pauses during the escort.

| Section | What to do |
| --- | --- |
| Wausau to Merrill | Read the river gauge. Enter the [mill](art/stills/mill-interior.jpg) through the green door, walk between the boilers and follow the rails to the governor. Activate it and walk back to the doorway to leave. |
| Tomahawk to Minocqua | Release the timber boom, follow the raft and look for the ledger on the island. The [dock](art/stills/minocqua-dock.jpg) leads to the lakeside cottages. |
| Rhinelander to Boulder Junction | Wake the brass Hodag, cross the ice gates and photograph the bear. See the five expeditions below for details. |
| Conover | Repair the railway, disable the [rail warden](art/stills/rail-warden.jpg) with tracers and a laser, then dispatch the freight train. Jump the blue shock wave. |
| Land O’ Lakes | Restore the lake beacon. Tune the receiver at the [border station](art/stills/border-station.jpg) to pick up the guardian’s signal. |
| Return to the foundry | Face the [Hodag](art/stills/guardian.jpg). Jump over the copper ring. Fire a fireball, tracers and a laser in sequence. Get within twelve metres and howl. |

The final howl earns **Guardian**. The first time you finish, choose **Continue exploring** or **View replays**. You can replay the freight run or the showdown anytime from **Field → Trails**. Reloading restores the seals you broke, any shattered cover and your position inside a building. Attacks in flight clear on reload. Leaving the arena or untracking the campaign ends the fight.

### Fighting in the snow

Watch the [marks on the snow](art/stills/furnace-blast.jpg). A circle shows where the brass lynx will land or the Hodag’s furnace will erupt. A strip marks a steam jet or a charge. Jump the expanding ring. To sidestep, tap **Dodge**, press **X** or click the right stick. Choose a direction as you dodge, or let Timber dart right. A dodge uses 16% stamina and needs 1.25 seconds to recover.

Sentries hold their distance, lynxes circle before pouncing and elk charge. The rail warden switches from shock waves to steam jets. The Hodag can also scorch a patch of snow and rush forward as its seals break. Line up a brass stack between Timber and the boss to block one jet or charge. Fire the indicated weapon during **Exposed** to cool it and restore stamina.

### Town works

Choose **Map → Field → Trails → Town works** to track a workshop. These eight optional repairs are independent of the North Line and Merrill mill. Find the brass wheel over the doorway, enter and walk to the three floor plates. Move sideways to choose a valve. Each press of **Interact** advances its gauge from 0 through 3, then back to 0. Match the readings to the numbers on the right of the arrow.

Start at the [Wausau clock house](art/stills/clock-house.jpg). Try the Tomahawk winch, Minocqua boathouse, Rhinelander foundry, Eagle River pump, Boulder Junction lookout, Conover signal box and Land O’ Lakes border station. Each repair pays two gears, starts the machinery and unlocks return travel from **Town works**. Restoring all eight earns the **Steam engineer** badge. Walk back to the door to exit.

### Patrols, pack and supplies

* **Trails** offers a repeatable patrol. Discoveries can also appear as you roam without a waypoint. Use **Track patrol** to follow one. Retrieve cargo, melt a hare’s frozen snare, spot a rare white stag or reach shelter during a squall. For encounters with a brass lynx, sentry or corrupted elk, use the indicated weapon. Jump at close range to avoid a hit. Moving over 160 m away or running out of time ends a patrol.
* **Pack** unlocks after the rescue. Choose **Stay**, **Follow**, **Scout** toward a waypoint, **Track** a patrol or deer, or **Assist** in a fight. The downtown pressure plate takes priority during the repair.
* **Supplies** lets you spend two gears per upgrade. The harness extends sprints, the capacitor doubles damage against patrol enemies, the lining slows heat loss and the field lens extends discovery range. Earn gears on patrols and at campaign milestones.
* **Survival** starts off. Enable it in Supplies to manage hunger and warmth. Use **Hunt**, walk slowly up to a snowshoe hare and catch it to replenish rations. **Eat** restores food. Rest at a cabin stove or warm up at the den, border station or a lit fire. Low reserves limit sprinting. The cabin door is a few metres behind the fire pit.

### Gather supplies and make camp

Open **B → Craft** or **Map → Field → Craft**. Choose **Berries**, switch on **Vision** and follow the trail. Use **E** or tap **Gather berries** beside the red shrub. Your first harvest makes one trail mix. Craft it and eat it after a sprint. Gathering and crafting work with Survival off.

* The map has 94 supply sites. Vision marks cedar in green, berries in red and copper in amber. Each site recovers after three minutes of play. Each material stacks to 30.
* Gathering, crafting, patrols, workshops and campaign checkpoints earn experience. At 12 XP, **Forager** unlocks a [reusable lean-to](art/stills/winter-camp.jpg). Gather three cedar and two copper, then choose **Pitch tent** on open ground. Rest by the fire or use **Track camp** to find it again.
* **Ranger** increases harvests and unlocks ice cleats. **Guide** unlocks a cooling coil for weapons. **Trail keeper** unlocks a charm that halves dodge recovery.
* With Survival on, hits can bruise Timber and make sprints more tiring. Rest at camp or the den, or use a heat pack for 90 seconds of warmth and faster stamina recovery.

### Answer a flare or race the clock

When exploring without a waypoint, watch for an amber flare. Approach to answer it, or choose a run in **Field → Events**. The weather and time of day determine which event the flare offers. Each run picks a fresh route nearby. Finish or abandon any patrol first. Switching to another destination pauses your event. Return to **Events → Resume event** to continue.

| Event | What to do | Reward |
| --- | --- | --- |
| Steam surge | Collect the tools, [vent the boiler](art/stills/steam-surge.jpg) when the needle enters the green zone and restart the pump. | 3 copper |
| Snowbound | Melt the snare with a fireball, slow down to lift the hare and carry it to a stove. | 2 rations and full warmth |
| Aurora watch | Howl at the first mast, fire a laser at the prism and howl at the second mast. | Two minutes of stronger northern lights |
| Guardian circuit | Finish the North Line to unlock a five-station race. Each victory shortens the next time limit by eight seconds, from 90 down to 50. | 5 gears, 30 XP and a personal best time |

The first three events also pay two gears and 16 XP each. Win all three for **First responder**. Win the circuit for **Circuit champion**. Wins, records, camp location, cooldowns and the current run stay with your local save.

### Find the towns on a map

Open **Map → Town locations** to compare 15 communities from Marathon City to Land O’ Lakes. North is up. The pins use [USGS Geographic Names Information System](https://www.usgs.gov/us-board-on-geographic-names/download-gnis-data) community points.

Switch to **Game trails** to see your position, compass target and walking routes. The valley compresses distances for play. The purple US 51 stamps represent stops along an interpretive trail. Use **Town locations** to see where those communities sit relative to one another.

### Take US 51 north

Open **Map → Journal → US 51 north**. Follow the bearing through downtown to the [Wausau junction](art/stills/junction.jpg). Use **Vision** for a trail around buildings and trees. Walk up to the amber light and choose **Stamp journal**. Each stamp turns the light green and points you to the next stop.

Look for the [mill wheel at Merrill](art/stills/merrill.jpg), a [red canoe at Tomahawk](art/stills/tomahawk.jpg) and the star above the [Minocqua lookout](art/stills/minocqua.jpg). The fourth stamp earns the **Northbound** badge and unlocks North Star lights at the den. Open the Journal and tap **Den** to change the lights and banners.

The purple line on the map is a short interpretive trail within the valley. Each stop represents a community with a fictional landmark. The route draws on WisDOT’s [Marathon County](https://wisconsindot.gov/Documents/travel/road/hwy-maps/marathon.pdf), [Lincoln County](https://wisconsindot.gov/Documents/travel/road/hwy-maps/lincoln.pdf) and [Oneida County](https://wisconsindot.gov/Documents/travel/road/hwy-maps/oneida.pdf) maps.

### Follow WIS 29

Open **Map → Town stops → WIS 29 routes** or walk up to the Wausau sign. If **Stamp journal** appears there first, stamp once and interact again. Pick a direction, then follow the compass as it changes at each turn. **Vision** lights the way. The orange lines on the Wausau map show the roads.

- **West to the 45×90 Club.** Cross the river, pass Marathon City and look for red barns, silos and rows of rolled shade cloth in the [ginseng fields](art/stills/ginseng.jpg). Take County M north, County U east and Meridian Road north. At the marker, choose **Uncover brass**, then **Fit medallion**. The [medallion](art/stills/45x90.jpg) stays on Timber’s harness and works with every patrol upgrade. The turns follow [Visit Wausau’s route](https://www.visitwausau.com/45x90-club/) in a much smaller valley. The buried mechanism is fictional.
- **East to Hatley.** Follow the orange line around downtown, turn south and continue east past Grand Avenue. Slow down at **Watch for Deer** and look east for [six deer crossing](art/stills/deer-crossing.jpg). They pass through periodically and are separate from the twelve survey herds. Follow the green trail markers and parallel tracks along the Mountain-Bay Trail.

Choose **Return to Wausau** at either destination or in the route menu. Selecting an active route again stops guidance. You can switch back to US 51 in the Journal with all your stamps intact.

### Aurora Casino in Watersmeet, Michigan

The [Wittenberg gaming floor](#drive-to-wittenberg-and-antigo) shares these seven games, your play chips and any unfinished hand. Leaving a table in Wittenberg puts Timber back beside it in Explore.

Press **N** or open **Map → Northwoods**. Choose **Travel** beside **Watersmeet, MI** to arrive at the red carpet. You can also pin Watersmeet and follow the trail northeast from Land O’ Lakes. On foot, choose **Enter casino** with **E**, controller **B** or the touch button. Watersmeet is open from the start and separate from the five expeditions.

Megan B. keeps winning on green zero at her own roulette wheel. She’ll tell Timber to try it even when he’s playing cards. Bet on **0** to hear his reply when her advice pays off or backfires. Select her caption to talk. Find recent lines in **Map → Fleet → Town → Overheard**. The Neighbors and Timber settings control automatic remarks.

Start with 100 free play chips. Select **Stake** to cycle through 2, 10 and 20 chips, then choose a game.

- **Roulette** pays even money on red, black, odd or even. Zero pays 35 to 1 and beats the other bets.
- **Blackjack** pays 3 to 2 on a natural. Choose **Hit** or **Stand**. The dealer stands on all 17s. A tie returns your stake.
- **Slots** return 2× for a pair, 6× for three alike or 35× for three sevens. These totals include your stake.
- **Texas Hold’em** seats Timber against cautious Cal and bluff-happy Lou. The dealer button rotates. The small and big blinds cost half a stake and a full stake respectively. Check, call, bet, raise or fold before the flop, on the flop, on the turn and on the river. The best five cards out of seven win. Each betting round allows one bet and one raise, capped by your starting chips. Ties split the pot.
- **Video Poker** plays Jacks or Better. Select any cards to hold and choose **Draw** once. The pay table highlights the current prize. A pair of jacks or higher returns your stake and a royal flush returns 800×.
- **Craps** offers **Pass**, **Don’t Pass** and **Any 7**. On Pass, 7 or 11 wins the first roll and 2, 3 or 12 loses. Otherwise the total becomes the point. Roll the point again before 7 to win. Don’t Pass reverses the outcome except a first-roll 12 returns your stake. Any 7 pays 4 to 1 on a single roll.
- **Wisconsin Pull-Tabs** dispenses 100 tickets per box. Peel each window or choose **Open all**. Three cherries return 2×, three pines 4×, three walleyes 8× and three North Stars 20×. A fresh box contains 12, 6, 3 and 1 winning tickets of those kinds respectively.

Use the arrow keys or D-pad to move between controls, then **Enter** or controller **A** to select. **P**, Start or **?** pauses and shows the current table’s rules. **Escape** or **B** goes back. Chips have no cash value. Take a free refill if you have fewer than two left after a round. Your trail saves your balance, record, remaining tickets and any unfinished round. Re-enter the casino to resume.

### Five northern expeditions

Press **N** or open **Map → Northwoods** and choose a town. Turn on **Vision** for a gold trail around obstacles. You can take any route, leave an expedition midway and return to the next objective later. The US 51 stamps and pack rescue are optional for these trips.

| Destination | What to try |
| --- | --- |
| [Rhinelander](art/stills/rhinelander.jpg) | Examine the claw marks and broken gear. Howl by the foundry to wake the brass Hodag. |
| [Eagle River](art/stills/eagle-river.jpg) | Follow the amber lanterns through four arches on the frozen lake. Trot over fragile ice. Gates turn green as you pass. |
| [Boulder Junction](art/stills/boulder-junction.jpg) | Read three sets of prints near the log shelter. Open photo mode and save a clear portrait of the bear at the end of the trail. |
| [Conover](art/stills/conover.jpg) | Pull the trackside switches to turn all three signals green and restart the locomotive. Each switch reverses its own signal and the ones next to it. |
| [Land O’ Lakes](art/stills/land-o-lakes.jpg) | Hit the west pump with a fireball and the east pump with a laser. Cross the frozen channel to start the beacon. |

After your first visit, choose **Travel** next to a town to return. Select the town name to track its expedition. **Return to den** takes you back to Wausau. Finish any jump, shot or rescue escort before travelling. Completing all five expeditions earns the **Five towns** badge. In **Map → Journal**, cycle the den lights to **Borealis** to hang a strand of turquoise and violet lanterns.

The towns are small playable scenes connected by woodland trails. The Conover rail yard is an imagined steam-era stop inspired by the [Conover–Phelps rail trail](https://vilaswi.com/trail/rail-trail/). The frozen crossings draw on the [Wisconsin River Centennial Trail](https://vilaswi.com/trail/wi-river-centennial-trail-trip-1/). The trail layout and machinery are fictional.

### Side trips

You can visit the sites before or after the rescue. Select a trip to follow it, then select it again or clear the waypoint to stop directions. Switching trips keeps your progress.

| Journal entry | What to try | Reward |
| --- | --- | --- |
| Hearth keeper | Light the fires outside Spruce and West cabins with fireballs. Warm up beside either fire to recover stamina. | Copper coil cuts weapon heat by 30% |
| River lights | Follow the riverwalk to the two [footbridges](art/stills/riverwalk.jpg). Aim the laser at the brass lamp near the middle of each deck. | Prism extends laser range from 37 m to 50 m |
| Last chair | Use tracers to open the old snowcat. Take the drive belt to the lower Granite Peak station. | Fast travel between the two lift stations, except while escorting the lost wolf home |
| Fox tracks | Approach the red fox west of the den. Follow it around the bends and open the cache. | Mainspring extends the scent trail from five seconds to nine |
| Wild portraits | Frame a deer, fox, hare, owl and bear in separate photos. | Naturalist badge and Aurora lights |

In photo mode, **Wildlife lens** gives you a view from Timber’s position. Get within 26 m with a clear view of the animal. When its name appears, choose **Save PNG** to download the photo and log the species. On a controller, use **X** to switch views, the bumpers to zoom and **A** to save. The journal stores the species list. Photos stay in your downloads.

### Wildlife trails

Choose **Map → Journal → Wildlife** or press **J** and choose **Wildlife**. Pick a habitat and follow the gold trail with **Vision**. Nearby bonus animals appear on the minimap as white dots. A dot turns mint once you save a portrait of that species. The eight bonus photos have their own count. Naturalist and the Aurora lights still require the five Wild portraits above.

| Trail | What to watch for |
| --- | --- |
| [Paper birch grove](art/stills/paper-birch.jpg) | Look for chips of bark under a pileated woodpecker’s red crest. |
| Spruce feeder | Chickadees take turns landing on the seed tray outside the cabin. |
| Maple and oak | Walk slowly past the fallen leaves. A ruffed grouse bursts out of the snow when you get close. |
| Cedar swamp | Watch a porcupine climb the tree beside the fallen log. |
| Tamarack marsh | Stand beside the cattails and watch a river otter slide down the south bank onto the ice. |
| Glacial ledges | Howl from the foot of the ridge and watch the coyote raise its muzzle in reply. |
| [Old dairy farm](art/stills/old-dairy.jpg) | A flock of wild turkeys crosses the yard in front of the boarded barn. |
| Red pine rows | Choose **Map → Forecast → Night**. A fisher weaves through the clearing from 22:00 to 23:00 each night. |

The cedar swamp and tamarack marsh slow Timber down. Maple and oak leaves give him more grip, exposed granite gives him less, and the open rows of red pines let him run faster.

### Tracking and terrain

Select **Track deer** on the map to follow the nearest unrecorded pair of [white-tailed deer](art/stills/white-tails.jpg). Amber diamonds mark herds and mint diamonds show past sightings. Use **Vision** for a quiet approach. Walk slowly, face a deer from four to eight metres away and choose **Observe deer** to record the herd and refill stamina. A sprint, weapon shot or howl can scatter the pair. There are twelve herds.

Climbing costs extra stamina. Downhill runs build speed, and ice carries a skid through sharp turns. Let go of sprint on fragile ice or jump to relieve the pressure. A full stress meter causes a stumble and stamina loss. Running into snow-laden firs shakes powder off their branches.

Northwoods saves your grounded position, time of day, waypoint, companion, sightings, journal, den lights, relay repairs and discoveries in this browser when local storage is available. Pause to check your progress. If you have a save, **New Game** asks for confirmation and stores the current game as a backup before starting over. Choose **Restore backup** in the pause menu to swap the two trails. There is one backup in this browser. Another restart replaces it. If the backup cannot be saved, the current trail stays open.

### A winter day in Wausau

Open the map and select **Forecast** to see the [brass watch](art/stills/forecast.jpg) and the next few changes in light and weather. Choose a time under **Wait until** to stay in place and resume there. Finish a jump or let a shot land first. Waiting keeps your waypoint and mission progress. You can also let time pass naturally. A full day takes 12 minutes of active play. Pausing, opening the map and framing a photo stop the clock.

On the first morning, try **Snow front** and look toward downtown. Visibility falls as the squall comes in. Sprinting west against the wind costs extra stamina, while heading east saves it. Look for shelter at the den or on the east side of trees and buildings. Snow also lets you trot closer to deer before they flee. Slow to a walk for an observation.

The first evening brings an aurora. On later nights, check the forecast before heading to the summit. The snow fronts follow a different schedule from the sun. All weather is simulated locally.

| [Dawn](art/stills/dawn.jpg) | [Snow squall](art/stills/squall.jpg) |
| --- | --- |
| ![Pink light over Lake Wausau at dawn](art/stills/dawn.jpg) | ![The skyline disappears behind blowing snow](art/stills/squall.jpg) |
| [Clear noon](art/stills/noon.jpg) | [Aurora](art/stills/aurora.jpg) |
| ![Timber facing the lake in winter daylight](art/stills/noon.jpg) | ![Northern lights above the ski slopes and reflected in the ice](art/stills/aurora.jpg) |

### Phones and tablets

Play in [portrait](art/stills/explore-mobile.jpg) or [landscape](art/stills/explore-landscape.jpg). To try a local checkout on a phone, connect both devices to the same trusted Wi-Fi network. Start the server with `HOST=192.168.1.25 npm start`, replacing the example address with the computer’s Wi-Fi address. Open the address printed by the server on the phone. Stop the server with Ctrl+C when finished.

- Steer with the left stick. Nudge it to walk or tap **Sprint** and push it all the way to run. **Aim** also limits Timber to walking speed.
- Swipe the landscape to turn the camera. Tap **Aim** to zoom in, slow down and show the weapon and fire buttons. Tap it again to leave aiming mode.
- Tap the weapon name to switch. Hold **Fire** and slide that thumb to steer your shots while moving with the other thumb.
- Tap **Jump**, **Howl** or **Vision** on the right. Nearby interactions appear just above those buttons.
- Tap the camera, drag to orbit and pinch to zoom. Tap **Resume** to play again.

If a phone gesture interrupts steering, touch the stick again to take control. You can release either thumb while continuing to hold the other control.

## Rate Northwoods

Open **Settings → Rate Northwoods** or choose **Rate Northwoods** while paused. Choose **General** for a star rating, a comment or both. **Bug** and **Suggestion** require a comment. The limit is 500 characters. Check the game details and press **Submit feedback**. No player account or email is required. The [published game](https://northwoodscode.github.io/northwoods/) sends reports to a private database.

### Private review

The owner can run `npm run feedback:review` from this checkout. Sign in to the owner’s Cloudflare account through Wrangler if prompted. Open the private link printed in the terminal within five minutes. It works once and creates an eight-hour session on that browser. Keep the link private and sign out when finished. The [dashboard](https://northwoods-feedback.northwoodscode.workers.dev/admin/) requires a valid session to show reports.

Use **Refresh** for new reports. Filter by category, build or status, group recurring issues, and save notes. **Export CSV** includes private notes for the matching reports.

### Local preview

To try the whole feedback flow locally, use Node 20.18.1 or newer and run these commands from the repository root.

```sh
npm ci --ignore-scripts
npm run start:feedback
```

Open the [local game](http://127.0.0.1:4327/) and [local inbox](http://127.0.0.1:8787/admin/) in separate tabs. Sign in as `owner` with the password printed by the command.

The preview binds both servers to this computer. It stores reports in the ignored `.feedback-data/` directory, rotates the password on restart and requires no Cloudflare sign-in. Stop with Ctrl+C. Override ports with `PORT` and `FEEDBACK_PORT`. A plain `npm start` or static checkout with no submission service offers **Copy feedback** only.

Reports include the displayed game context, category, rating and comment. Leave out personal information. If delivery fails, **Retry** resends the same report and **Copy feedback** lets you keep a copy. A failed draft survives closing the panel in the same mode until you reload or leave the page. Reports stay out of game saves. An invitation after lighting Conover’s trail or restoring the North Line appears once per browser when storage is available. See [feedback storage and privacy](docs/architecture.md#feedback).

## Art and implementation

Timber has a dark saddle, a pale muzzle and a black-tipped tail. Look for snow collecting on his coat and wet fur after he wades through water. WebGL renders the full landscape. Canvas uses simpler terrain and lighting when WebGL is unavailable.

- [How the world, saves and renderer work](docs/architecture.md)
- [Source images, modeling sheet, prompts and attribution](art/README.md)
- [Landscape and metal textures](art/materials/README.md)
- [The wolf rig](site/lib/wolf.js), [head geometry](site/lib/head.js), [body and leg geometry](site/lib/anatomy.js), [open-world simulation](site/lib/roam.js), [terrain and locations](site/lib/region.js) and [Wausau scenery](site/lib/wausau.js)

### Earlier gameplay captures

These captures span several development builds, including the former armored appearance.

| [Ignition](art/stills/iris.jpg) | [First breath](art/stills/awakening.jpg) |
| --- | --- |
| ![Amber light inside Timber’s mechanical iris](art/stills/iris.jpg) | ![A brass shoulder motor lighting up under Timber’s steel collar](art/stills/awakening.jpg) |

| [Rising from the snow](art/stills/alert.jpg) | [The howl](art/stills/profile.jpg) |
| --- | --- |
| ![Timber rising on articulated legs](art/stills/alert.jpg) | ![Timber in profile against the aurora](art/stills/profile.jpg) |

[See the opening in portrait](art/stills/portrait.jpg), [follow Timber into the crossing](art/stills/crossing.jpg) or [inspect the raised plates](art/stills/inspection.jpg).

| [Timber face-on](art/stills/front.jpg) | [Three-quarter view](art/stills/head.jpg) |
| --- | --- |
| ![Timber looking forward with both ears raised](art/stills/front.jpg) | ![A close view of the brow, muzzle and jaw against the lake](art/stills/head.jpg) |

| [Ravens taking flight](art/stills/ravens.jpg) | [Frozen falls](art/stills/waterfall.jpg) |
| --- | --- |
| ![Ravens breaking from the forest over the trail](art/stills/ravens.jpg) | ![A frozen waterfall reflected in the creek](art/stills/waterfall.jpg) |

| [Chasing the signals](art/stills/crossing.jpg) | [Crossing the fracture](art/stills/leap.jpg) |
| --- | --- |
| ![Timber running between lake beacons under an aurora](art/stills/crossing.jpg) | ![The wolf above shattered ice and open water](art/stills/leap.jpg) |

| [Through the firs](art/stills/wilderness.jpg) | [Beneath the ice](art/stills/under-ice.jpg) |
| --- | --- |
| ![The tail following a turn along the forest shore](art/stills/wilderness.jpg) | ![Timber passing overhead through the ice](art/stills/under-ice.jpg) |

| [Jump through a gate](art/stills/jump.jpg) | [A transmission from the field log](art/stills/field-log.jpg) |
| --- | --- |
| ![A voluntary jump through an amber gate](art/stills/jump.jpg) | ![A résumé milestone appears to the side while Timber runs](art/stills/field-log.jpg) |

| [Breaking a crystal](art/stills/laser.jpg) | [Wolf vision](art/stills/wolf-vision.jpg) |
| --- | --- |
| ![Timber firing twin amber lasers at a blue crystal](art/stills/laser.jpg) | ![First-person view of the beams converging ahead of a gate](art/stills/wolf-vision.jpg) |

| [Tracer rounds](art/stills/tracer.jpg) | [Fireball](art/stills/fireball.jpg) |
| --- | --- |
| ![A tracer catching the light as it approaches a crystal](art/stills/tracer.jpg) | ![A fireball trailing embers over the lake](art/stills/fireball.jpg) |

## Animation files

- [Timber in Blender](art/timber.blend) has an articulated skeleton and rigid meshes. [Timber GLB](art/timber.glb) includes **Awakening**, **Gallop**, **Under the armor** and **Flight**. The web renderer adds frost, lighting and timed amber accents.
- [The archived opening](art/awakening.mp4) preserves the winter coat study. Run `npm run render:opening` to export the film offline.
- [Building the rig and web assets](art/README.md#building-timber) describes the Blender and Node pipeline. The published game fetches one compressed model on demand.

Edit [Timber’s captions](site/lib/timber-lines.js) to change his reactions. They use the same reading time and history as the other captions.

## Checks

```sh
npm ci --ignore-scripts
npm test
npm run test:browser
```

GitHub Actions runs `npm test` and three browser groups in parallel. The full local browser command runs the same checks in sequence. To run one group, use `npm run test:browser -- --group gameplay`, replacing `gameplay` with `explore` or `scenes` as needed. Append `--list` to see the selected checks without launching Chrome.

Use `npm run test:browser -- --menu` for the main menu, story tracking and save swap. The other scene checks cover touch controls (`--mobile`), Canvas and storage recovery (`--software`), and static hosting with old links (`--static`).

Run `npm run test:browser -- --traversal` to check the picnic table, woodshed and an unmarked hill in Canvas and WebGL.

Run `npm run test:browser -- --county` to check cabin ownership, furniture, vehicle delivery, market sales, ring toss and club entry. Use `--county-webgl` for a WebGL walkthrough.

Run `npm run test:browser -- --games` for the games directory, local counters, controller and touch input, a perfect bowling game and the saved record after a reload.

Use `npm run test:browser -- --feedback` for desktop, touch and controller submissions, offline recovery, duplicate prevention, private review and CSV export. Both test suites use temporary local D1 databases.

Use `npm run test:browser -- --loading` to simulate a failed module, a stalled image, a missing model and a rejected shader.

Run `npm run test:browser -- --takeover` to check touch, controller and keyboard takeovers, snowplow controls, parking and reload in Canvas and WebGL.

Run `npm run test:browser -- --junction` for the mobile storefront, save, fleet pages, Cattle class, helicopter and UFO flight checks. Use `--junction-webgl` for the same route with WebGL or `--flight` to isolate the helicopter controls.

Run `npm run test:browser -- --garage` to check mobile registration, upgrades, cargo, shifting, a saved rescue and a conversation. Use `--garage-webgl` to check the same vehicle and rescue in WebGL.

Run `npm run test:browser -- --annabelle` or `--annabelle-webgl` to check the driveway greeting and photo mode on Annabelle Court.

Run `npm run test:browser -- --ghosts` or `--ghosts-webgl` for the midnight Grand Theater and Spruce Loop sightings, Vision and captions.

Run `npm run test:browser -- --seasons` or `--seasons-webgl` to switch through all four seasons, check the forecast and resume a saved trail.

Run `npm run test:browser -- --trails` for the Canvas sled trail and UFO photo checks with reduced motion. Use `--trails-webgl` for the animated WebGL encounter. Both checks verify hijacking on foot and while riding, recovery and the photo badge after a reload.

Run `npm run test:browser -- --drift` to check a two-thumb slide, keyboard and gamepad controls on the runway. Use `--drift-webgl` for the WebGL touch test.

Run `npm run test:browser -- --casino` to check Watersmeet travel, Megan’s dialogue, all seven games, chip and round persistence, mobile layouts and controller support.

Run `npm run test:browser -- --camp` to check the compact Town stops menus, travel to Hatley, resuming a story and Timber’s reply.

Run `npm run test:browser -- --gps` or `--gps-webgl` to restore a saved drive to Annabelle Court and check the remaining distance, the next turn and manual zoom.

Run `npm run test:browser -- --east` or `--east-webgl` to check the Wittenberg and Antigo map on a phone, resume an eastern route and play a round in the casino.

Run `npm run test:browser -- --touch` to check live minimap controls, small-screen layouts, independent thumb controls and recovery after missed releases.

Run `npm run test:browser -- --timber` to check Timber’s captions, the Overheard history and the saved caption setting.

Run `npm run test:browser -- --darts` to play a full 301 match, check both taverns and verify rematches, mobile layouts, controller input and saved results.

Run `npm run test:browser -- --fishing` to check fishing travel, mobile layout, controller input, landing a fish, keeping a ration and restoring the catch log.

Run `npm run test:browser -- --stunts` to verify a boosted backflip, saved landing and journal badge in Canvas and WebGL.

Run `npm run test:browser -- --field` to check the weapon wheel, GPS pins, vehicle switching, snowplow jobs and purchases, local stories, radio preferences, touch controls, simulated gamepad inputs, restart protection, town counters, WIS 29 directions, the medallion, gathering, crafting, event recovery, workshops, the mill, both sides of a reload and the campaign ending. The feedback integration tests use Miniflare on loopback. Browser tests use Playwright and Chrome at `/usr/bin/google-chrome`. Set `CHROME_PATH` to another installed Chrome or Chromium executable, or run `npx playwright install chromium` if no system Chrome is available. The tests start and close a separate loopback server.

## Hosting

The static edition is the entire `site/` directory, served over HTTP. Relative paths work at the root or under a project path. Source PNGs, tests and development packages stay outside the published directory.

The **Check Northwoods** workflow checks pushes and pull requests. New checks cancel superseded checks on the same branch or pull request. Publishing stays manual. Configure GitHub Pages to use GitHub Actions, then run **Check Northwoods** with **Publish to Pages** selected.

You can request publication immediately after pushing. If checks for that branch and commit are queued or running in this repository, the release waits for them to pass. A failure or cancellation blocks that release. If no matching push is active, the workflow runs fresh checks. Before packaging the site, it verifies that the branch still points to the requested commit.
