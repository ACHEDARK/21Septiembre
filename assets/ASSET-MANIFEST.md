# Navidad: asset manifest

The Christmas page (`navidad.html`) is drawn as an illustrated storybook. The landscape (night sky, stars, moon, snowy hills, pines, cottage, light garland, snow ground), the wax seal, holly, postmark and paper confetti are vector illustrations generated in code by `src/christmas-art.js`. The snowflakes, the growing tree, the guide star and the wrapping papers/ribbons of the 3D gifts are painted at runtime on canvas by `src/christmas-world.js`. None of these are external files.

The bear illustrations appear only as characters: in polaroid frames, a cottage window, a postage stamp and the gift cards. They are no longer used as blurred backgrounds.

| Asset | Current use on the Christmas page | Source and license |
| --- | --- | --- |
| `image.png` | Cover: taped polaroid next to the title ("Esta noche es para ti") | Existing project asset supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 7.png` | First chapter: the scene seen through the arched cottage window | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 6.png` | Postcard 1, "Un paseo entre copos" (polaroid, enlargeable) | Existing project illustration supplied by the site owner. Replace it with a personal photograph if desired; no shared memory is implied. |
| `bear-ornament.webp` | Postcard 2, "Una estrella para el árbol" (replaces the 2.4 MB `image copy 4.png`, same illustration) | Existing project asset supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 17.png` | Postcard 3, "Una luz en el camino" | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 2.png` | Gift card "Un respiro" and the postage stamp on the envelope | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 3.png` | Gift card "Un deseo sereno" | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 5.png` | Gift card "Una luz propia" | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 19.png` | Card for the hidden gift "La sorpresa que faltaba" | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| `image copy 18.png` | Wish chapter: polaroid of the bear holding a star ("Una luz para pedir") | Existing project illustration supplied by the site owner. The original creator and license were not included in the project. |
| Fraunces, Nunito, Caveat Brush | Display, interface and handwritten text, loaded by `shared/storybook.css` | Google Fonts stylesheet. Google states its font families are released under open-source licenses: https://developers.google.com/fonts |

`image copy 4.png` is no longer referenced by the Christmas page; it stays in place in case other pages use it. Cormorant Garamond and Manrope are no longer loaded by this page.

No new photos or music were downloaded. `musicSrc` is blank in `src/christmas-config.js`; add an audio file only when its reuse rights are known. The supplied local illustrations remain in their existing paths so other pages can keep using them.
