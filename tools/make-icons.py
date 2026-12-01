#!/usr/bin/env python3
"""Makes the page icons from the yellow logo (bird #F0C75E on transparent).

  python3 tools/make-icons.py [path/to/Serenity Birds Logo Yellow.png]

  icon-64.png   favicon: bird on transparent, square, small even margin
  mark-96.png   header mark: bird on transparent, no tile (shown at 30 px, so 3x)
  icon-180.png  apple-touch-icon: bird on page green, full-bleed square, bird ~70% of the tile
"""
import sys
from pathlib import Path
from PIL import Image

SOURCE = Path("/Users/echo/Documents/M3D/Growth/Initiatives/Archimedes/Icon/Icon Simple/Serenity Birds Logo Yellow.png")
OUT = Path(__file__).resolve().parent.parent / "assets" / "serenity"
GREEN = (0x24, 0x40, 0x2F, 255)


def bird_on(size, fraction, ground=None):
    """The cropped bird, scaled so its longer side is `fraction` of a square `size`, centred on the bbox."""
    bird = SRC.crop(SRC.getbbox())
    scale = size * fraction / max(bird.size)
    bird = bird.resize((max(1, round(bird.width * scale)), max(1, round(bird.height * scale))), Image.LANCZOS)
    tile = Image.new("RGBA", (size, size), ground or (0, 0, 0, 0))
    tile.alpha_composite(bird, ((size - bird.width) // 2, (size - bird.height) // 2))
    return tile


SRC = Image.open(sys.argv[1] if len(sys.argv) > 1 else SOURCE).convert("RGBA")
bird_on(64, 0.92).save(OUT / "icon-64.png")
bird_on(96, 1.0).save(OUT / "mark-96.png")
bird_on(180, 0.70, GREEN).save(OUT / "icon-180.png")
print("wrote icon-64.png, mark-96.png, icon-180.png in", OUT)
