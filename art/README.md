# Art direction

The three original concept paintings are preserved at full resolution. The playable site uses WebP copies under [site/assets](../site/assets), keeps controls in HTML and combines Blender surfaces with an articulated mechanical rig. Source images were created with the built-in ImageGen tool.

| Original | Role |
| --- | --- |
| [01 · Awakening](originals/01-awakening.png) | Original wide title composition, including the early lettering and button |
| [02 · Machinery](originals/02-machinery.png) | Frozen instant of the jump and seven selectable components |
| [03 · Pack](originals/03-pack.png) | Howling wolf, distant pack and the lake where calls light up |

The [environment and armor sources](materials/README.md) include the four material prompts and the conversion commands for the web assets.

## Production art and prompts

These are the three additional images created for this prototype. Keep the warm amber optics, cold graphite armor, rim lighting and blue-green atmosphere consistent between chapters. The four views are a visual reference for modeling. They are not a dimensioned blueprint.

### [Wide opening plate](awakening-clean.png)

Reference image 01.

> Use case: precise-object-edit. This is a surgical inpainting ONLY of a background plate for an existing game, preserve the 2:1 wide landscape aspect ratio and the wolf. Remove ONLY the website overlay lettering (Brandon S. Clark, Senior Software Engineer, AWS + IoT, Résumé, Contact), and the circular button and HOLD TO WAKE text at the left. Reconstruct the dark defocused blue/teal forest/snow atmosphere behind those small overlay areas seamlessly. Absolutely no words, lettering, button, branding, graphics, symbols or interface anywhere. Preserve the exact framing, lens, all rich detail, positions, frost, sharp resolution, and lighting, and the mechanical wolf's amazing eye in precisely its current position. Do not move, add, crop, repaint or redesign anything else.

### [Portrait opening plate](awakening-portrait.png)

> Use case: precise-object-edit. Adapt this exact cinematic, incredibly detailed photoreal scene of a resting original black industrial mechanical timber wolf as a clean vertical 9:16 full-bleed smartphone game background. NO text, NO buttons, NO logo, no UI. In a PORTRAIT composition keep the iconic mechanical wolf head with the same overlapping cold graphite metallic blades, round amber camera eye with aperture blades half open, muzzle resting on the snowy ice, same direction as reference pointing left. Entire head MUST be visible in top to middle of the portrait. Frame the eye at 65% across and 36% down. Nose about 15% from left and 56% down. Distant softly out of focus atmospheric northern lights and dark cold conifers behind. Give clear dark quiet bottom third: in foreground softly defocused cracked ice with extremely faint amber reflections. The bottom portion must remain dark for later text. Maintain exquisite photoreal cinematic color grade, fine frost and high-end VFX, and heroic, emotional look of the actual reference. No humans, no typography, no other animals. Make the composition vertical.

### [Mechanical wolf turnaround](wolf-turnaround.png)

![Mechanical wolf in side, top, front and rear views](wolf-turnaround.png)

> Use case: stylized-concept. Make a production modeling reference sheet for the same original mechanical wolf from reference images 1 and 2. A highly polished industrial robotics character turnaround, WIDE landscape. Soft dark slate gray seamless studio background with even bright studio light on the graphite metal, frosted steel and small warm amber motor cores. Arrange FOUR clean uncropped full-body orthographic projections of the same quadruped, well separated, with no other objects and no overlap: left column top a large true lateral side view with wolf nose facing right, left column bottom a true symmetrical top down plan with nose pointing right, right column a front view and rear view standing next to each other, with generous visual separation. Neutral rest stance on all four legs, entire paws ears and tails visible. Keep proportions, grounded joints, details and materials consistent across views. Reassemble the armor on the torso into its closed state. Layered machined metal blades forming wolf-like ruff, titanium overlapping shoulder plating, fine copper cables, dark tapered feline-free canine muzzle and triangular sharp canine ears. Reproduce the wolf's hypnotic orange eyes and the amber illuminated round pivots. Absolutely NO floating plates, no ice, no scenic background, no humans, no text, no chart lines or captions, no letterforms, no logos. A beautiful sculptural film VFX artist reference for building a 3D rig.

## Winter title artwork

The current title uses original images generated with the built-in image generation tool. The prompts below produced the desktop artwork and its portrait variation. The game builds the torso and limbs in [anatomy.js](../site/lib/anatomy.js). [head.js](../site/lib/head.js) shapes the skull, jaw, nose and ears. [pelt.js](../site/lib/pelt.js) adds the animated eyes, ruff, toes and tail. The mechanical model and the earlier concept images remain available separately.

### [Timber on the lake](timber-winter.png)

> Use case: photorealistic-natural. Create an exquisitely realistic cinematic wildlife photograph, a clean ultra-wide horizontal 16:9 game title background with no words or graphics. Northern wilderness at blue hour, a wild mature grey timber wolf lies on its belly on a thin patch of powder snow on a frozen blue-black lake, its chin resting directly on its forepaws. An intimate close side portrait from ice level. Its head faces left. Its nearest amber-gold eye is barely opening, a tiny sharp reflection, a watchful powerful presence. Charcoal, silver and cream guard hairs in a thick charcoal winter ruff, pale muzzle and throat, dark eye markings, damp textured black nose, small snow crystals on the brow, fine whiskers, faint mist of breath rolling low over the ice. The entire face is in the RIGHT HALF, nose at 53% across, eye near 72% across at 43% height, ears visible with a little headroom, body cropped off right edge. LEFT HALF MUST REMAIN DARK, quiet empty out-of-focus midnight navy woods and an expanse of textured ice for an eventual title overlay. Behind, a soft blur of snowy northern evergreens and the faintest teal aurora in deep night, sparse drifting snow. Luminous cold rim lighting catching the hairs, natural contrast, breathtakingly tactile, shot through a real 135mm wildlife lens with shallow focus, focus on the eye. Full bleed. Purely natural animal anatomy and fur, no metallic parts, no armor, no collar, no fantasy glow, no other animals, no humans, no lettering, no logo, no UI, no watermark.

### [Timber on the lake, portrait](timber-portrait.png)

> Use case: identity-preserve. Image 1 is the edit target and identity reference. Adapt this exact photorealistic wildlife photograph into a tall 9:16 mobile title background. Retain this wolf's exact face, resting pose with chin down, left-facing profile, black nose, barely open amber eye, snowy hair, pine forest at blue hour, cold rim lighting, faint teal aurora and breath. Keep the entire head visible across the upper half, nose at 14 percent across and 49 percent down the frame, nearest eye about 59 percent across and 34 percent down. Extend the scene vertically above with a little space over the ears, and below with a large expanse of dark out-of-focus icy lake in the foreground covering the bottom 43 percent where a title will later be placed. A single continuous image. No text, typography, logos, interface, metal, wires or collar.

The two WebP copies in `site/assets` use FFmpeg with `-c:v libwebp -quality 92 -pix_fmt yuv420p`.

## Timber’s facial markings

[Original profile](timber-mask.png) generated with the built-in image generator. The WebGL coat maps the fur to the cheeks, bridge, ears and ruff. Each cornea and eyelid follows the sculpted eye socket. The shader samples fur above the original iris so the visible eye can close fully. Compare the [front](stills/front.jpg) and [three-quarter](stills/head.jpg) views. Convert the source with `ffmpeg -i art/timber-mask.png -c:v libwebp -quality 94 -pix_fmt yuv420p site/assets/mask.webp`.

The source prompt follows.

> Use case: photorealistic material reference for a 3D character in an original wildlife game. Square full-resolution image. One real mature North American timber wolf head viewed in STRICT LEFT-FACING SIDE PROFILE, muzzle pointing straight horizontally left, head upright and level, exactly one eye visible, far ear directly behind near ear. Tight framing, big head filling square, whole wet black nose near left edge, one complete naturally erect triangular ear near top, full chin visible. Thick neck continues off right and bottom edges. Wildlife atlas detail, telephoto orthographic look. This is a neutral diffuse albedo source plate. Large softbox lighting, very soft shadowless overcast, deep focus so every hair is crisp. Beautiful rugged, broad-skulled adult wild gray wolf. Charcoal agouti crown, dense silver-gray and warm ash brown short facial fur, complex layered dark guard hair markings, lighter brows, natural dark eyeliner framing a small alert muted honey amber eye, sweeping cream cheek markings, cream and pale gray whisker pads, tiny dark whisker follicle marks, thin dark relaxed CLOSED lip seam, pale cream chin. Stoic, observant expression. Fur strands change direction across the head, true-to-life microdetail, clear photographic quality. Even dark midgray studio background, no snow, no environment, no harness, no rim lighting, no glow, no drama, no lettering, no design elements, no illustration, no CG look.

## Local assets

- Three.js 0.180.0, [MIT license](../site/vendor/THREE-LICENSE.txt).
- Barlow Condensed and Manrope from Fontsource 5.2.6, [Barlow license](../site/vendor/barlow-condensed-LICENSE.txt) and [Manrope license](../site/vendor/manrope-LICENSE.txt).
- The SVG wolf mark, 3D geometry, rig animation, procedural environment and synthesized audio are local to this project.
- Bark, fir sprigs and rock surfaces use [CC0 material maps from Poly Haven](materials/README.md#forest-and-creek).

## Building Timber

From the repository root with Blender 4.3 and Node installed, run the following commands in order.

```sh
blender --background --factory-startup --python-exit-code 1 --python scripts/sculpt.py
npm run export:wolf
blender --background --factory-startup --python-exit-code 1 --python scripts/sculpt.py -- --project
```

1. The first Blender pass evaluates the subdivision surfaces for 37 moving parts and writes `art/sculpt.json.gz`. Edit the profiles in `scripts/sculpt.py` to change those surfaces.
2. The exporter adds joints, mechanical parts and animations. It writes the full GLB here and two compressed, geometry-only versions in `site/assets`. The runtime maps their mesh names onto the same joint hierarchy and uses `_POWER` for the timed lamps.
3. The last pass imports the animated GLB and creates `art/timber.blend` with constrained bones and rigid meshes. Back up direct edits to the Blender project before rebuilding. This export is one-way.

The images in [stills](stills) are frames captured from the WebGL renderer. The concept paintings remain separate. The [awakening movie](awakening.mp4) uses the in-game camera and wolf with the Cinematic preset. To regenerate it, install the browser test dependencies and FFmpeg, then run `npm run render:opening`. The renderer captures 166 frames at 24 fps and schedules the stereo soundtrack at the same 1.25× playback speed as the interactive opening.
