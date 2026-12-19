# How Northwoods works

## The frame loop

`site/main.js` owns four scenes and keeps the chapter controls, sound and résumé available independently of rendering. The first frame uses a responsive image and a transparent canvas. Crossing or inspecting the model loads `lib/world.js` and Three.js on demand. Entering Systems or Pack requests that chapter's WebP. Scene changes clear held input, queued calls and active room connections.

The camera travels from a close view of the near eye to a three-quarter view behind the wolf. Starting the race blends into the chase view. The wolf remains near the origin. The forest, shoreline and amber beacons move past it at 10 metres per second. The ice surface uses the same offset to keep scratches fixed relative to trees and beacons. The ending opens a jagged seam across the lake. Fragments, jump pose and camera angle depend on the same clock, so pausing freezes them together.

`lib/mechanics.js` stores the six target lanes and their crossing times. Steering changes a target lane. Exponential interpolation smooths lateral position and scoring integrates to each gate time before checking the hit radius. A slow frame cannot skip a gate. The race advances at most 160 ms per frame, so a very slow renderer stretches the roughly 16-second sequence.

## The lake

`lib/wilderness.js` loads [four local textures](../art/materials/README.md) relative to the module URL. The mountain panorama maps onto world directions and supplies the sky reflection for the metal. Paired spruce cutouts and displaced shoreline meshes run the length of the course in 30-metre sections. Fog increases as the opening camera moves in close.

A mirror camera below the ice looks up toward the reflected view direction. The main shader combines this pass with local frost, surface scratches and amber light from nearby beacons. Software WebGL draws the sky and beacons into a smaller target. The Canvas fallback projects the rig over the same landscape and ice textures.

## The wolf

`lib/wolf.js` builds a mechanical wolf from cross sections, motor housings, rods, overlapping plates and joint chains. Its local +X axis runs toward the nose. The four legs have independent upper, knee, hock and foot pivots. Tail segments follow each other and dorsal plates rise separately. The [four-view sheet](../art/wolf-turnaround.png) informed the silhouette, overlapping ruff and articulated tail. The full rig has 184,256 triangles. `lib/forge.js` batches each joint's rigid geometry into a single mesh, leaving 41 moving meshes. A shared WebGL shader combines graphite texture, grain, frost, reflections and timed amber accents. A depth pass skips shading hidden surfaces inside the layered steel collar. The texture coordinates use joint space to keep the weathering attached through the full range of motion.

`lib/motion.js` solves each leg from its paw target to the hip or shoulder. Each pad stays planted for one fifth of its stride during a straight gallop. Paw impacts trigger a brief ice crunch if audio is enabled and kick up powder with a ballistic trajectory. The opening has its own timing. The front legs extend first, then the pelvis rises, followed by a shake and a call. `lib/cinema.js` tracks the eye in rig coordinates, reframes the shot for narrow screens and projects breath, moving lights and ballistic snow into the atmosphere layer. Pause holds the shot clock. Skipping restores the pre-race menu and cancels later audio cues. The `#awakening` fragment opens this shot directly and respects reduced motion.

`scripts/export-wolf.js` bakes the same transforms into three glTF clips. Light markers and inspection points stay in the GLB as empty nodes. `scripts/render-opening.js` steps the scene at 24 fps and renders Web Audio on an offline clock. Both outputs stay outside the Pages artifact.

Seven scene nodes serve as anchors in 3D. The view projects their world positions through the camera onto accessible HTML buttons. A small spacing pass moves overlapping buttons apart when the body is viewed end on. The still cutaway uses independent normalized coordinates in `lib/systems.js`. Keep the anchor order and the systems array aligned when replacing the model.

The default renderer uses WebGL 2. `lib/software.js` projects a lighter version of the rig with Canvas 2D when WebGL is absent or lost. It uses simpler shading and ice. Software WebGL uses a reduced number of vanes and a simpler shader. It keeps the lens, ribs and motor detail during the opening, inspection and leap. It uses a lighter rig during the chase and stops redrawing the model in idle menus. Reduced motion disables drift, the sweeping camera and snow, and offers a direct path to the cutaway.

## Calls and privacy

The rhythm is an array of one to eight pairs. Each pair stores a gap and a duration in 10 ms units. The first gap is zero. Durations are clamped to 6–140 ticks and gaps to 0–85. For example, `[[0,12],[20,45]]` means a 120 ms call, a 200 ms pause and a 450 ms call. After 820 ms of silence the phrase is complete. `lib/sound.js` generates wind and harmonics locally. The comparison in **Inspect signal** counts just the array encoded as UTF-8 JSON and as a flat byte array. The relay uses JSON.

An invitation contains a random 128-bit value in the URL fragment. The Node server marks the HTML it serves. A marked client subscribes to `GET /pack/<token>` using Server-Sent Events and posts calls as JSON to the same path. Joining and leaving updates the count. Rooms hold open responses, with a maximum of 64 rooms and eight connections per room. The server accepts at most one call per room every 100 ms, validates its shape and drops a room when its last connection closes.

Static hosting omits the marker. To share a replay on Pages the sender copies a link ending in `#howl/` followed by four hexadecimal digits per pulse. The two bytes represent the gap and duration. An opening browser validates the decoded phrase before offering replay. The fragment stays out of HTTP requests. Anyone with the full link can play it.

For live calls on a static host the client uses a BroadcastChannel named for the invite. These live calls are limited to the same browser profile and origin. A hidden page keeps only the latest pending call and plays it when visible. Calls during recording or with a dialog open are ignored. Leaving the chapter disconnects the room. **Leave pack** also removes the invite from the address bar. The link is a bearer secret, and the relay path contains the token, so avoid logging those paths.

## Hosting the relay

`server.js` binds to loopback by default. For a trusted LAN demo, bind to a specific LAN address with `HOST=192.168.1.20 npm start` using the machine’s actual address, then open the game through that address before copying the invite. Loopback invites only work on the originating machine.

This is a single-process prototype. For an internet-facing service, put it behind HTTPS, disable proxy buffering for the event stream, set connection and request limits, and decide how to authenticate users and expire invitations. Multiple workers would need shared room state. There is no synchronized movement, voice chat or permanent player identity.

## Next production pass

1. Test sideways foot placement through sharp lane changes. Preserve all seven inspection anchors.
2. Match the last frame of the jump to the cutaway illustration, then use a high-detail rig to animate the armor separating in place.
3. Test frame time and touch controls on physical phones before increasing the texture or reflection budget.
