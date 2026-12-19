# Northwoods — Wake the Pack

[**Play Northwoods**](https://northwoodscode.github.io/northwoods/) · [Watch the awakening](https://northwoodscode.github.io/northwoods/#awakening) · [Try a shared howl](https://northwoodscode.github.io/northwoods/#howl/000c140c1432)

A playable engineering portfolio for Brandon S. Clark. Wake a mechanical timber wolf, chase amber signals across a frozen lake, pause in midair to explore its machinery and send a rhythm across the valley.

![The mechanical wolf at rest in the northern forest](site/assets/awakening-clean.webp)

## Play locally

From the repository root, with Node.js 20 or newer, run `npm start`. Open [127.0.0.1:4327](http://127.0.0.1:4327/). The game runs directly from this checkout. No build, dependency install, API key or cloud account is needed to play. Stop with Ctrl+C. To choose a different port, run `PORT=4330 npm start`.

For a first run, turn on sound in the top bar, hold the power switch, then choose **Start run**. Use the chapter bar to jump straight to any part. The top bar links to Brandon’s résumé. On small phones, Contact is in the settings panel.

| Chapter | What to try |
| --- | --- |
| Awake | Hold the switch or Space for 1.2 seconds. Enter starts the cinematic immediately. Press P to pause, Escape to skip, or choose **Replay intro** at the lake. |
| Run | Steer with ← and →, A and D, the lane buttons or the left, middle and right thirds of the screen. Steer between each pair of amber beacons to collect six signals and leap across the break in the ice. Press P to pause or resume. |
| Systems | Open any numbered component. Try sending a request without an item ID, or find a mismatch between two databases. Choose **Inspect in 3D**, drag or use the arrow keys to orbit, and press X to fit or lift the armor. |
| Pack | Tap or hold **Howl** or Space for up to eight notes. Leave a short silence for the reply. **Inspect signal** shows your actual timings and compares payload sizes. |

Sound is opt-in. The settings panel can reduce motion and skip the chase. The game also respects the system motion preference. The race pauses when the window loses focus. A score never locks anyone out of the portfolio.

## Share a howl

In the public game, open **Pack**, tap **Howl** in a rhythm, then choose **Share howl → Copy link**. A friend can open the link on another device, turn on sound and select **Replay**. Recording a new call lets them send a reply. No sign-in, microphone or server is involved. For a live demonstration within one browser, choose **Try two tabs**.

## Call another player on the Node server

1. In **Pack**, select **Join a pack** and copy the invite. Close the invite panel.
2. Open the link in a second browser on the same computer. Keep both players on the Pack scene with dialogs closed. The number online includes you.
3. Tap a rhythm and wait for the other player to answer. Enable sound on both sides to hear the synthesized calls.

The Node server relays call timings and a temporary sender ID. It uses no microphone, account, database or persistent message history. Anyone with the invite can join while the server is reachable. On a static host, live calls work between tabs of the same browser profile and origin. Replay links work across devices. The race itself is single-player.

## What is real

The title image, cutaway and valley are interactive illustrations. After ignition, the eye opens and the wolf rises from the ice in a continuous 8.6-second 3D shot. The crossing and orbit view use the same articulated design. The chase follows the wolf across cracked ice under the aurora. On hardware WebGL, a second camera captures reflections of the forest, beacons and wolf. Software rendering uses simpler reflections. The interactive engineering examples use simulated inputs. Links inside each point lead to the corresponding résumé evidence or a recorded project run. No AWS resources or real devices are used.

- [How the scenes, renderer and pack relay work](docs/architecture.md)
- [Source images, modeling sheet, prompts and attribution](art/README.md)
- [Lake, sky, spruce and graphite textures](art/materials/README.md)
- [The wolf rig](site/lib/wolf.js) and [simulation rules](site/lib/mechanics.js)

## The crossing in 3D

These frames show the full-detail WebGL scene with the interface hidden. The chase camera follows the wolf into the next gate, then swings around for the leap.

| [Chasing the signals](art/stills/crossing.jpg) | [Crossing the fracture](art/stills/leap.jpg) |
| --- | --- |
| ![A mechanical wolf running between lake beacons under an aurora](art/stills/crossing.jpg) | ![The wolf above shattered ice and open water](art/stills/leap.jpg) |

## Animation files

- [Awakening MP4](art/awakening.mp4) is a 720p, 24 fps render of the opening with stereo sound.
- [Timber GLB](art/timber.glb) is an editable model with three animation clips. Import it into Blender or a glTF viewer to explore the joints and play **Awakening**, **Gallop**, or **Under the armor**. It uses standard metallic materials. Dynamic lighting, snow, breath, camera and audio belong to the browser scene.

Both exports are optional. The game constructs the model from code. To refresh the GLB run `npm run export:wolf` with Node. To refresh the MP4 after installing the browser test dependencies and FFmpeg, run `npm run render:opening`. Rendering writes intermediate frames to a temporary folder printed at startup. It takes longer than real-time playback. If interrupted, pass that folder to `npm run render:opening -- /path/to/folder` to continue from the saved frames. Start a fresh render after changing the opening.

## Checks

```sh
npm test
npm ci --ignore-scripts
npm run test:browser
```

Unit tests use Node alone. Browser tests use Playwright and Chrome at `/usr/bin/google-chrome`. Set `CHROME_PATH` to another installed Chrome or Chromium executable, or run `npx playwright install chromium` if no system Chrome is available. The tests start and close a separate loopback server.

## Hosting

The static edition is the entire `site/` directory, served over HTTP. Relative paths work at the root or under a project path. Source PNGs, tests and development packages stay outside the published directory.

The included GitHub Actions workflow checks pushes and pull requests. To publish the static edition on GitHub Pages, configure Pages to use GitHub Actions and manually run **Check Northwoods** with **Publish to Pages** selected. Pushes alone do not publish. For a shared network edition, use the Node server and review the [relay deployment notes](docs/architecture.md#hosting-the-relay) first.
