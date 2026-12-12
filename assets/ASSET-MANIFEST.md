# Navidad: asset manifest

The Christmas page (`navidad.html`) is drawn as an illustrated storybook. The landscape (night sky, stars, moon, snowy hills, pines, cottage, light garland, snow ground), the wax seal, holly, postmark and paper confetti are vector illustrations generated in code by `src/christmas-art.js`. The snowflakes, the growing tree, the guide star and the wrapping papers/ribbons of the 3D gifts are painted at runtime on canvas by `src/christmas-world.js`. None of these are external files.

The bear illustrations appear only as characters: in polaroid frames, a cottage window, a postage stamp and the gift cards. They are no longer used as blurred backgrounds.

| Asset | Current use on the Christmas page | Source and license |
| --- | --- | --- |
| `image.png` | Cover: taped polaroid next to the title ("Esta noche es para ti") | Existing project asset supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 7.png` | First chapter: the scene seen through the arched cottage window | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 6.png` | Postcard 1, "Un paseo entre copos" (polaroid, enlargeable) | Existing project illustration supplied by the site owner. Replace it with a personal photograph if desired; no shared memory is implied. |
| `bear-snow-globe.webp` | Postcard 2, "Una estrella para el árbol" (WebP of `image copy 20.png`, 695 KB → 68 KB; replaced `bear-ornament.webp`) | Existing project asset supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 17.png` | Postcard 3, "Una luz en el camino" | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 2.png` | Gift card "Un respiro" and the postage stamp on the envelope | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 3.png` | Gift card "Un deseo sereno" | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 5.png` | Gift card "Una luz propia" | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 19.png` | Card for the hidden gift "La sorpresa que faltaba" | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 18.png` | Wish chapter: polaroid of the bear holding a star ("Una luz para pedir") | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `models/ositos-navidad.glb` | 3D bears for the penguin-skater and sleigh surprises (`src/christmas-surprises/bears3d.js`) | Built by `scripts/blender/build_ositos.py` from `blend/ositos.blend`, supplied by the site owner (bear mesh and texture). Costumes, sleigh and reindeer are modeled by the script. The original creator and license of the bear model were not included in the project. |
| `draco/draco_decoder.wasm`, `draco/draco_wasm_wrapper.js` | Draco decoder used by `DRACOLoader` to read the compressed model | Copied from `three/examples/jsm/libs/draco/gltf/` (three.js, MIT; Draco by Google, Apache-2.0). |
| Fraunces, Nunito, Caveat Brush | Display, interface and handwritten text, loaded by `shared/storybook.css` | Google Fonts stylesheet. Google states its font families are released under open-source licenses: https://developers.google.com/fonts |

`image copy 4.png` is no longer referenced by the Christmas page; it stays in place in case other pages use it. Cormorant Garamond and Manrope are no longer loaded by this page.

No new photos or music were downloaded. `musicSrc` is blank in `src/christmas-config.js`; add an audio file only when its reuse rights are known. The supplied local illustrations remain in their existing paths so other pages can keep using them.
