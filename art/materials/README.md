# Materials for the lake crossing

These four original PNGs were made with the built-in ImageGen tool. The game loads WebP copies from [site/assets](../../site/assets) when the 3D world is requested. To refresh a copy, run the corresponding command from the repository root.

```sh
ffmpeg -i art/materials/horizon.png -c:v libwebp -quality 96 -pix_fmt yuv420p site/assets/horizon.webp
ffmpeg -i art/materials/lake.png -c:v libwebp -quality 92 -pix_fmt yuv420p site/assets/lake.webp
ffmpeg -i art/materials/fir.png -c:v libwebp -quality 92 -pix_fmt yuva420p site/assets/fir.webp
ffmpeg -i art/materials/alloy.png -c:v libwebp -quality 92 -pix_fmt yuv420p site/assets/alloy.webp
```

## Generation prompts

### [Aurora and mountains](horizon.png)

> Photorealistic ultra-wide panoramic landscape environment texture for an original mechanical wolf game. 2.5:1 aspect ratio, panoramic, perfectly level. At the center of a vast frozen Canadian wilderness lake on a cold clear moonlit night, looking straight across the ice to a distant shore of countless individual very dark black spruce and conifer treetops frosted by snow, framing overlapping rocky, jagged snowcovered alpine peaks with distinct glacial stone relief. Fine silver-blue moonlight along ridges from high left. Pale cyan atmospheric haze and an opalescent silver mist between the layers of pines in the valleys. Above them a spectacular, natural, undulating ribbon of aquamarine aurora borealis and subtle vertical rays arcs diagonally across the entire dark cobalt night sky with faint authentic stars. Strong blue-black shadows. Cold, moody, beautifully detailed epic wilderness night photograph, shot on a professional medium format camera with natural lens contrast. The highest mountain tops are 48 percent down the frame, aurora centered about 34 percent down. The narrow band of far shoreline is across the LOWER QUARTER of the canvas, at 77 percent down. Only bottom quarter is dark blue ice. Entire view is far away. No foreground objects at all. Continuous landscape from left edge to right edge. No manmade lights, animals, people, houses, vehicles, wolves, paths, text, HUD, overlay, interface, sun or moon. Photographic, not an illustration or stylized game rendering.

### [Ice and frost](lake.png)

> Create a PBR photogrammetry material texture, 1:1 square. Orthographic, straight down seamless tiling full bleed real clear blue-black frozen lake ice across an approximately 9 metre by 9 metre square. Beautifully intricate subsurface micro fracturing, a sparse irregular meandering network of thin hairline ice-white stress fractures embedded IN the ice, wispy wind-blown frost streaks dusting a few patches of ice, sparse tiny tiny white dots of captured air bubbles, fine scratched slick texture on otherwise deep transparent black ice. 75% smooth streaked blue-black ice. Low contrast dark steel blue overall. Length and scale variation. No thick open breaks, no central subject, no rocks, no snowbanks, no water, no perspective, no horizon, no reflections, no lines resembling a path, no artificial elements, labels or borders. Full flat image of the material only, all four edges to tile. Very high resolution realistic, detailed albedo scan in diffuse neutral overcast light for 3D rendering.

### [Black spruce](fir.png)

> A single isolated real mature snow-covered black spruce tree, photographic cutout on a fully transparent background. Tall portrait canvas. Entire 14 meter thin rugged conifer visible from tip to shadowless base. Beautiful irregular natural silhouette with drooping asymmetric boughs of deep dark almost black evergreen needles, sparse powdery snow coating branches. Gaps between the branches, distinct individual layered branches and twigs, complex natural shape, trunk goes straight up, bottom branches down to the ground. Detailed natural photograph at blue hour with cool silver-blue rim light from the upper left illuminating feathery snow. Natural and wild North American backcountry winter tree. No studio light, no sun, no ornaments, no tree stand, no other trees, no texture behind, no sky, no ground, no base, no mound, no shadow, no text. Generous clearance at top and bottom and both sides, no cropping. High quality game foliage texture on transparent alpha.

### [Graphite and titanium](alloy.png)

> A square seamless 1:1 tileable photogrammetry albedo texture of one uninterrupted dark gray weathered gunmetal titanium sheet for machined mechanical armor. Macro scan, 35 centimeters square, orthographic perfectly perpendicular flat evenly illuminated. Subtle horizontal anisotropic brushed metallic grain. Hairline silver scratches at varying angles, fine mottled patina, microscopic dark pits from exposure to cold, tiny nicked silver speckles and very fine random etched wear. Intricate understated detail covering the whole field. Predominantly mid-to-dark neutral cool graphite metal gray, very subtle tonal variation. Absolutely flat surface. No composition, no vignette, no banded lighting, no visible light source or highlights, no perspective, no rust or dirt stains, no lines of construction, no edges, no bolts, no holes, no seams, no text, no illustration. A realistic, unbranded photographic material scan that can be repeated across an object.
## Packed surface maps

Run `node scripts/surfaces.js` from the repository root with FFmpeg installed to rebuild the two lossless WebP files. The script uses seeded geometry and noise. Treat their channels as numerical data, with repeating edges and no sRGB conversion.

| Map | Red | Green | Blue |
| --- | --- | --- | --- |
| [machining.webp](../../site/assets/machining.webp) | Horizontal surface slope | Vertical surface slope | Wear and roughness variation |
| [inclusions.webp](../../site/assets/inclusions.webp) | Branching fracture network | Larger pockets of trapped air | Fine bubbles and granular ice |

The game loads these maps alongside the four original textures when the 3D scene opens. FFmpeg is only needed to regenerate them.

## Forest and creek

These maps come from Poly Haven under [CC0](https://polyhaven.com/license). The game uses local copies. The tree meshes, shoreline, rocks, ice shelf and animation are built in the renderer.

| Source | 1K JPG maps | Web assets |
| --- | --- | --- |
| [Fir Tree 01](https://polyhaven.com/a/fir_tree_01) by Rico Cilliers and Rob Tuytel | [Bark](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/fir_tree_01/fir_tree_01_bark_diff_1k.jpg), [twigs](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/fir_tree_01/fir_tree_01_twig_diff_1k.jpg), [opacity](https://dl.polyhaven.org/file/ph-assets/Models/jpg/1k/fir_tree_01/fir_tree_01_twig_alpha_1k.jpg) | `bark.webp`, `needles.webp`, `needleMask.webp` |
| [Rock Face 03](https://polyhaven.com/a/rock_face_03) by Dario Barresi and Rico Cilliers | [Color](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_face_03/rock_face_03_diff_1k.jpg), [OpenGL normals](https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/rock_face_03/rock_face_03_nor_gl_1k.jpg) | `granite.webp`, `graniteNormal.webp` |

Each source uses the same conversion. For example, to regenerate the bark map from the downloaded file, run the following command from the repository root.

```sh
ffmpeg -i fir_tree_01_bark_diff_1k.jpg -c:v libwebp -quality 80 -pix_fmt yuv420p site/assets/bark.webp
```

WebGL fetches the bark and rock maps at every setting. Only Medium and above need the twig color and mask. The Canvas fallback uses the original landscape.
