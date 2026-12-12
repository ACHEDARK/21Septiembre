"""Convierte la ilustración de la ventana de Navidad en arte ASCII a color.

Genera src/christmas-ascii-data.js, que src/christmas-ascii.js dibuja y anima en un canvas.
Cada celda guarda: el carácter (según la luminosidad), el índice de color de una paleta
reducida y un tipo para la animación (fondo, luz del árbol, estrella o fuego).

Uso:  py scripts/ascii_window.py  [--cols 78] [--image "assets/image copy 7.png"]
Requiere Pillow (pip install pillow). Solo se ejecuta al cambiar la imagen; el .js
generado se versiona para que el sitio no dependa de Python.
"""

from __future__ import annotations

import argparse
import colorsys
import json
from pathlib import Path

from PIL import Image, ImageEnhance, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parent.parent

# Del más vacío al más denso. Las celdas claras usan caracteres densos para que el
# color se lea con fuerza sobre el vidrio oscuro de la ventana.
RAMP = " .,:;-~=+<>ir!lIcvxzjtf?17JYCLUOQ0oahkbdpqwmZ*#%&8B@"
# Alto/ancho aproximado de un carácter monoespaciado.
CHAR_ASPECT = 1.9
# Proporción del marco de la ventana (ancho / alto), igual que el CSS (aspect-ratio 4/5).
FRAME_RATIO = 4 / 5
PALETTE_SIZE = 64
# Alfabeto para codificar índices de paleta en un solo carácter.
CODE = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_$"

KIND_BASE, KIND_LIGHT, KIND_STAR, KIND_FIRE = "0", "1", "2", "3"


def crop_to_frame(image: Image.Image, focus_y: float = 0.6) -> Image.Image:
    """Recorta a 4:5 con el mismo object-position (50% 60%) que usaba el <img>."""
    width, height = image.size
    if width / height > FRAME_RATIO:
        new_width = round(height * FRAME_RATIO)
        left = (width - new_width) // 2
        return image.crop((left, 0, left + new_width, height))
    new_height = round(width / FRAME_RATIO)
    top = round((height - new_height) * focus_y)
    return image.crop((0, top, width, top + new_height))


def classify(r: int, g: int, b: int, x: float, y: float) -> str:
    """Decide qué animación recibe la celda según su color y posición."""
    hue, sat, val = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    hue *= 360
    # Estrella dorada en la punta del árbol (zona superior central).
    if y < 0.2 and 0.35 < x < 0.7 and 35 < hue < 65 and sat > 0.45 and val > 0.75:
        return KIND_STAR
    # Chimenea encendida, abajo a la izquierda.
    if x < 0.3 and 0.48 < y < 0.75 and (hue < 45 or hue > 345) and sat > 0.55 and val > 0.6:
        return KIND_FIRE
    # Bolas, luces y guirnaldas: colores vivos que no son el verde del follaje.
    is_foliage = 80 < hue < 170 and val < 0.8
    if sat > 0.4 and val > 0.58 and not is_foliage:
        return KIND_LIGHT
    return KIND_BASE


def convert(image_path: Path, cols: int) -> dict:
    source = crop_to_frame(Image.open(image_path).convert("RGB"))
    rows = round(cols / FRAME_RATIO / CHAR_ASPECT)

    source = source.filter(ImageFilter.UnsharpMask(radius=1.2, percent=90, threshold=2))
    # La clasificación usa los colores originales; la versión saturada solo da el color
    # que se dibuja (la ilustración es pastel y, con glifos finos, se vería apagada).
    plain = source.resize((cols, rows), Image.Resampling.LANCZOS)
    small = ImageEnhance.Color(plain).enhance(1.65)

    quantized = small.quantize(colors=PALETTE_SIZE, method=Image.Quantize.MEDIANCUT)
    flat_palette = quantized.getpalette()[: PALETTE_SIZE * 3]
    palette = [
        "#%02x%02x%02x" % tuple(flat_palette[i : i + 3]) for i in range(0, len(flat_palette), 3)
    ]

    # Ecualizar la luminosidad reparte los caracteres por toda la rampa: la ilustración
    # es muy clara y, sin esto, casi todas las celdas usarían el mismo carácter denso.
    tones = ImageOps.equalize(small.convert("L"))

    chars, colors, kinds = [], [], []
    for row in range(rows):
        for col in range(cols):
            r, g, b = plain.getpixel((col, row))
            tone = tones.getpixel((col, row)) / 255
            level = min(len(RAMP) - 1, round(tone * (len(RAMP) - 1)))
            chars.append(RAMP[max(1, level)])
            colors.append(CODE[quantized.getpixel((col, row))])
            kinds.append(classify(r, g, b, col / cols, row / rows))

    return {
        "cols": cols,
        "rows": rows,
        "palette": palette,
        "chars": "".join(chars),
        "colors": "".join(colors),
        "kinds": "".join(kinds),
        "code": CODE,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--image", default="assets/image copy 7.png")
    parser.add_argument("--cols", type=int, default=78)
    parser.add_argument("--out", default="src/christmas-ascii-data.js")
    args = parser.parse_args()

    data = convert(ROOT / args.image, args.cols)
    header = (
        "// Generado por scripts/ascii_window.py a partir de "
        f'"{args.image}". No editar a mano: vuelve a ejecutar el script.\n'
    )
    (ROOT / args.out).write_text(
        header + "export default " + json.dumps(data, ensure_ascii=False) + ";\n", encoding="utf-8"
    )
    counts = {kind: data["kinds"].count(kind) for kind in "0123"}
    print(f"{args.out}: {data['cols']}x{data['rows']} celdas, tipos {counts}")


if __name__ == "__main__":
    main()
