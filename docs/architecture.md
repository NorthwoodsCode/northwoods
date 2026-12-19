# How Northwoods works

## The frame loop

`site/main.js` owns four scenes and keeps the chapter controls, sound and résumé available independently of rendering. The first frame uses a responsive image and a transparent canvas. Crossing or inspecting the model loads `lib/world.js` and Three.js on demand. Entering Systems or Pack requests that chapter's WebP. Scene changes clear held input, queued calls and active room connections.

The camera travels from a close view of the near eye to a three-quarter view behind the wolf. Starting the race blends into the chase view. The wolf remains near the origin. The forest, shoreline and amber beacons move past it at 10 metres per second. The ice surface uses the same offset to keep scratches fixed relative to trees and beacons. The ending opens a jagged seam across the lake. Fragments, jump pose and camera angle depend on the same clock, so pausing freezes them together.

`lib/mechanics.js` stores 16 target lanes and four obstacles for a 48-second, 480-metre course. A critically damped spring carries lateral velocity across steering changes. Each step integrates to the next gate before scoring. A missed obstacle triggers an assisted duck or jump, records a scuff and leaves the course playable. The clock advances by at most 160 ms per frame. Slow frames and the slow-motion leap extend wall time.

The jump input sets a takeoff time on the simulation clock. A free jump lasts 0.88 seconds. Timed jumps can stretch the ascent to meet the obstacle. The assist, pose solver, photo view and scoring use the same clock. A second tap cannot stack a second free jump. The final scripted leap takes over at 46.93 seconds.

`lib/field-log.js` displays four short project facts at milestones. An airborne hit unlocks a fifth entry immediately and queues its banner for a gap between prompts. Pause and finish both expose the journal with direct links to the corresponding proof hub cases. The facts come from the [public résumé](https://northwoodscode.github.io/resume/resume-ats.txt). Progress is local to the current run.

When the final flight freezes, the camera keeps the same framing. A scan moves from the muzzle to the tail as the dorsal plates lift on a separate animation clock. The player can orbit the rig, simulate a component fault and see a red assembly or an altered pose. Resume time closes the plates, carries the fracture behind the wolf and compresses the legs on landing. The `#leap` shortcut opens the same view with a fresh run. The regular Systems tab and reduced-motion entry still offer the cutaway.

## The forest, creek and lake

`lib/wilderness.js` loads the [local environment and material maps](../art/materials/README.md) relative to the module URL. The mountain panorama maps onto world directions and supplies the sky reflection for the metal. `lib/banks.js` builds continuous 30-metre sections. The forest narrows around the first signals, a frozen cascade hangs from the left wall of the gorge, and the banks open onto a lake. The terrain shares its height function with boulders, tree bases and deadwood. The ice stays clear for 4.65 metres on either side of the center line.

`lib/conifers.js` draws distant spruce on crossed planes. From Medium up, the foreground uses three instanced fir shapes with bent boughs, textured sprigs and patchy snow. A wind seed changes each run, driving branch sway, drifting powder and aurora intensity. `lib/wildlife.js` samples the same course clock to animate raven flocks, eyeshine in the trees and snow falling from branches. Pausing or orbiting in photo mode holds their positions. Reduced motion hides these effects.

`lib/moonlight.js` projects the tree crowns onto a shared light map. The wolf, banks, ice and mist sample it in course coordinates. High and above integrate scattered light along each camera ray up to the nearest surface, with 12, 18 or 24 samples at reduced resolution. The fog pass skips the underwater camera.

The lake shader discards the opening seam above two jagged ice walls, exposing water beneath the surface. The jagged walls show bands of ice and bubbles along the break. Instanced glass fragments and fine water droplets fly on ballistic arcs. The spray stretches along the direction of travel and freezes on the same clock as the wolf.

`lib/ice.js` samples a tileable fracture and bubble map at three optical depths. Refracting the viewing ray through the surface offsets each layer. Tiny decals record contacts in road space and fade over the next 1.8 seconds. They reset when the simulation clock goes back. The snow around the resting wolf is displaced geometry. A shader picks up the light from the opening eye.

After the last gate, Medium and higher settings track the wolf from beneath the ice for 1.35 seconds. A separate view through the slab reuses the reflection target. The slab distorts the live image and adds bubbles, fissures and scattered light. First-person, reduced motion, photo mode, Canvas and the lighter presets keep their normal cameras. Fog increases as the opening camera moves in close.

A mirror camera below the ice looks up toward the reflected view direction. The main shader combines this pass with local frost, surface scratches and amber light from nearby beacons. Software WebGL draws the sky and beacons into a smaller target. The Canvas fallback projects the rig over the same landscape and ice textures.

## The wolf

`lib/pelt.js` fits a second surface to the same skeleton used by the inner machine. Smooth cross sections shape the muzzle, ruff, haunches, toes and brush. Guard hairs grow from the surface in joint space. The fragment shader shades the short undercoat, eyes and nose. A shared clipping plane reveals the hardware from head to tail during inspection. The depth-only prepass and metal frost layer stay off during the sweep. Canvas switches between the two surfaces at the midpoint.

`lib/wolf.js` builds a mechanical wolf from cross sections, motor housings, rods, overlapping plates and joint chains. Its local +X axis runs toward the nose. The four legs have independent upper, knee, hock and foot pivots. Eight curved shells taper inward at the waist and widen over the ribs and shoulders. The sweep of the shell edges overlaps the next plate. The seven tail joints form a brush that narrows to the tip. The [four-view sheet](../art/wolf-turnaround.png) informed the silhouette, overlapping ruff and articulated tail. The full rig has 234,284 triangles. `lib/forge.js` batches each joint's rigid geometry into a single mesh, leaving 41 moving meshes. A shared WebGL shader combines graphite texture, grain, frost, reflections and timed amber accents. A depth pass skips shading hidden surfaces inside the layered steel collar. The texture coordinates use joint space to keep the weathering attached through the full range of motion.

`lib/motion.js` solves each leg from its paw target to the hip or shoulder. The shoulders slide against the rib cage while the pelvis moves the opposite way. A wave travels through the back plates and tail. The solver accounts for the moving pivots before positioning the legs. Each pad stays planted for one fifth of its stride during a straight gallop. Steering locks the pad to a contact point in road coordinates until toe-off. The solver transforms the target back through the torso before solving the upper leg, knee and hock. Reach is limited by link length. Paw impacts trigger a brief ice crunch if audio is enabled and kick up powder with a ballistic trajectory. The opening has its own timing. The front legs extend first, then the pelvis rises, followed by a shake and a call. `lib/cinema.js` tracks the eye in rig coordinates, reframes the shot for narrow screens and projects breath, moving lights and ballistic snow into the atmosphere layer. Pause holds the shot clock. Skipping restores the pre-race menu and cancels later audio cues. The `#awakening` fragment opens this shot directly and respects reduced motion.

`scripts/export-wolf.js` bakes the same transforms into four glTF clips. Light markers and inspection points stay in the GLB as empty nodes. `scripts/render-opening.js` steps the scene at 24 fps and renders Web Audio on an offline clock. The master GLB and archived MP4 stay outside the Pages artifact. `lib/model.js` decodes one compressed mesh set per quality class and attaches the surfaces by pivot name. If a mesh fetch or decompression fails, the renderer builds the original mechanical surfaces in JavaScript.

Seven scene nodes serve as anchors in 3D. The view projects their world positions through the camera onto accessible HTML buttons. A small spacing pass moves overlapping buttons apart when the body is viewed end on. The still cutaway uses independent normalized coordinates in `lib/systems.js`. Keep the anchor order and the systems array aligned when replacing the model.

The default renderer uses WebGL 2. `lib/software.js` projects a lighter version of the rig with Canvas 2D when WebGL is absent or lost. It uses simpler shading and ice. Software WebGL uses a lighter coat with fewer strands, loads the smaller mechanical assembly and stops redrawing the model in idle menus. Reduced motion disables drift, the sweeping camera and snow, and offers a direct path to the cutaway.

## Performance and controls

`lib/quality.js` sets render pixel budgets and reflection resolution. Auto begins at Low on a detected software GPU, Medium on a narrow viewport or High on desktop. It steps down after a slow one-second window and up after three fast windows. Automatic changes stay within the loaded geometry class. Manual changes rebuild the renderer. A real GPU can select Potato or Low explicitly to switch to lightweight geometry. The FPS readout measures animation callbacks while playing or watching the opening.

The full material combines alloy grain, a baked tangent-space scratch map, varying roughness, GGX highlights and cool and amber light sources. The recessed optic uses a custom curved cornea and an animated iris. `lib/coat.js` attaches tapered metallic filaments and snow crystals to sampled triangles on the head, paws, vertebrae, neck and tail. Wind bends the filaments. Snow contracts into the surface during the shake. Medium and above add a moving depth map and filtered directional shadows. High and above reconstruct eye-space positions from depth for screen-space ambient occlusion. They add a depth-aware opening blur, edge smoothing, highlight bloom and directional haze. Where supported, a half-float color attachment preserves bright peaks until the final highlight roll-off. An 8-bit fallback runs the same pass. The final image targets a standard dynamic range display. The alternate vision mode uses an eye-height camera, edge detection, a moving range sweep and false color. The thermal look is an artistic effect.

`lib/controller.js` maps standard controller buttons to discrete actions. For photos, the render loop copies both canvases before WebGL clears the frame. Downloads stay in the browser. The score, panned howls and step sounds are synthesized on demand. The two saved preferences are graphics quality and the FPS display.

## Calls and privacy

The rhythm is an array of one to eight pairs. Each pair stores a gap and a duration in 10 ms units. The first gap is zero. Durations are clamped to 6–140 ticks and gaps to 0–85. For example, `[[0,12],[20,45]]` means a 120 ms call, a 200 ms pause and a 450 ms call. After 820 ms of silence the phrase is complete. `lib/sound.js` generates wind and harmonics locally. The comparison in **Inspect signal** counts just the array encoded as UTF-8 JSON and as a flat byte array. The relay uses JSON.

An invitation contains a random 128-bit value in the URL fragment. The Node server marks the HTML it serves. A marked client subscribes to `GET /pack/<token>` using Server-Sent Events and posts calls as JSON to the same path. Joining and leaving updates the count. Rooms hold open responses, with a maximum of 64 rooms and eight connections per room. The server accepts at most one call per room every 100 ms, validates its shape and drops a room when its last connection closes.

Static hosting omits the marker. To share a replay on Pages the sender copies a link ending in `#howl/` followed by four hexadecimal digits per pulse. The two bytes represent the gap and duration. An opening browser validates the decoded phrase before offering replay. The fragment stays out of HTTP requests. Anyone with the full link can play it.

For live calls on a static host the client uses a BroadcastChannel named for the invite. These live calls are limited to the same browser profile and origin. A hidden page keeps only the latest pending call and plays it when visible. Calls during recording or with a dialog open are ignored. Leaving the chapter disconnects the room. **Leave pack** also removes the invite from the address bar. The link is a bearer secret, and the relay path contains the token, so avoid logging those paths.

## Hosting the relay

`server.js` binds to loopback by default. For a trusted LAN demo, bind to a specific LAN address with `HOST=192.168.1.20 npm start` using the machine’s actual address, then open the game through that address before copying the invite. Loopback invites only work on the originating machine.

This is a single-process prototype. For an internet-facing service, put it behind HTTPS, disable proxy buffering for the event stream, set connection and request limits, and decide how to authenticate users and expire invitations. Multiple workers would need shared room state. There is no synchronized movement, voice chat or permanent player identity.

## Remaining validation

Measure frame time and touch ergonomics on physical phones. Check controller mappings on real hardware. Compare manual presets at the same camera pose when changing shading or scene density.
