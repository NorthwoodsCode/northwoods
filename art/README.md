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

The images in [stills](stills) are frames captured from the WebGL renderer. The concept paintings remain separate. To render an updated copy of the archived movie, install the browser test dependencies and FFmpeg, then run `npm run render:opening`.
