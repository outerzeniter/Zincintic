"""Makes the app icons, the splash picture and the icon of the desktop app: python3 scripts/make_icons.py

Needs Pillow. To use a picture of your own instead, replace its file and keep the name and the size.
"""

import math
import random
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).parent.parent
GREEN = (47, 224, 68)
YELLOW = (197, 224, 45)
DARK = (5, 10, 6)
LINE = (20, 112, 42)

# A cut-corner doorway around the point where the corridor ends, as on the website.
DOORWAY = ((-88, 92), (-88, -62), (-48, -108), (48, -108), (88, -62), (88, 92))
# Drawn this many times larger, then made smaller for smooth edges.
SMOOTH = 3


def emblem(size, scale, one_color=None, ring=True, bold=1.0):
    """The logo on a see-through background: a corridor of doorways inside a focus timer."""
    big = size * SMOOTH
    unit = big * scale / 400
    lines = Image.new("RGBA", (big, big))
    draw = ImageDraw.Draw(lines)
    at = lambda x, y: (big / 2 + x * unit, big / 2 + y * unit)
    green, yellow, faint = (one_color,) * 3 if one_color else (GREEN, YELLOW, LINE)

    def doorway(depth, color, width, fill=None):
        points = [at(x * depth, (y + 8) * depth - 0) for x, y in DOORWAY]
        if fill:
            draw.polygon(points, fill=fill)
        draw.line([*points, points[0], points[1]], fill=color, width=round(width * unit), joint="curve")

    if ring:
        box = [*at(-176, -176), *at(176, 176)]
        draw.arc(box, 0, 360, fill=(*faint, 110 if one_color else 255), width=round(16 * bold * unit))
        draw.arc(box, -90, 170, fill=yellow, width=round(16 * bold * unit))
    for x, y in DOORWAY:
        draw.line([at(x, y + 8), at(x * 0.3, (y + 8) * 0.3)], fill=(*faint, 150 if one_color else 255), width=round(5 * bold * unit))
    doorway(1.12, green, 11 * bold)
    doorway(0.7, green, 9 * bold)
    doorway(0.32, yellow, 7 * bold, fill=yellow)
    return lines.resize((size, size), Image.LANCZOS)


def glow(picture, radius, strength=0.9):
    """Light around the lines."""
    small = picture.resize([side // 4 for side in picture.size])
    light = small.filter(ImageFilter.GaussianBlur(radius / 4)).resize(picture.size)
    light.putalpha(light.getchannel("A").point(lambda alpha: min(255, round(alpha * strength))))
    return Image.alpha_composite(light, picture)


def backdrop(size):
    """Dark, with faint falling zeros and ones and a green light in the middle."""
    picture = Image.new("RGB", (size, size), DARK)
    light = Image.new("L", (size, size))
    ImageDraw.Draw(light).ellipse([size * 0.12, size * 0.12, size * 0.88, size * 0.88], fill=95)
    light = light.resize((size // 8, size // 8)).filter(ImageFilter.GaussianBlur(size / 60)).resize((size, size))
    picture.paste((9, 58, 22), mask=light)
    draw = ImageDraw.Draw(picture)
    chance = random.Random(4)
    step = size // 16
    font = ImageFont.load_default(step * 0.8)
    for column in range(16):
        start, length = chance.randrange(16), chance.randrange(4, 11)
        for row in range(length):
            shade = (row + 1) / length
            color = tuple(round(dark + (green - dark) * 0.3 * shade) for dark, green in zip(DARK, GREEN))
            draw.text((column * step + step * 0.25, (start + row) % 16 * step), chance.choice("01"), font=font, fill=color)
    return picture


def square_icon(size, scale, bold=1.0):
    icon = backdrop(size).convert("RGBA")
    return Image.alpha_composite(icon, glow(emblem(size, scale, bold=bold), size / 40))


def jagged(icon):
    """Cuts an icon into the shape of the boxes in the game, with their outline."""
    size = icon.width
    cut, inset, step = size * 0.16, size * 0.03, size * 0.035
    far = size - inset
    points = [
        (inset + cut, inset), (size * 0.42, inset), (size * 0.42, inset + step), (size * 0.56, inset + step), (size * 0.56, inset),
        (far, inset), (far, size * 0.36), (far - step, size * 0.36), (far - step, size * 0.5), (far, size * 0.5),
        (far, far - cut), (far - cut, far), (size * 0.6, far), (size * 0.6, far - step), (size * 0.44, far - step), (size * 0.44, far),
        (inset, far), (inset, size * 0.66), (inset + step, size * 0.66), (inset + step, size * 0.52), (inset, size * 0.52),
        (inset, inset + cut),
    ]
    big = [(x * SMOOTH, y * SMOOTH) for x, y in points]
    shape = Image.new("L", (size * SMOOTH, size * SMOOTH))
    ImageDraw.Draw(shape).polygon(big, fill=255)
    edge = Image.new("RGBA", shape.size)
    ImageDraw.Draw(edge).line([*big, big[0], big[1]], fill=GREEN, width=round(size * 0.028 * SMOOTH), joint="curve")
    icon = icon.copy()
    icon.putalpha(ImageChops.multiply(icon.getchannel("A"), shape.resize(icon.size, Image.LANCZOS)))
    return Image.alpha_composite(icon, edge.resize(icon.size, Image.LANCZOS))


if __name__ == "__main__":
    assets = ROOT / "assets"
    square_icon(1024, 0.86).convert("RGB").save(assets / "icon.png")
    # Android cuts its icons into other shapes, and only promises to show the middle two thirds.
    backdrop(1024).save(assets / "android-icon-background.png")
    glow(emblem(1024, 0.56), 20).save(assets / "android-icon-foreground.png")
    emblem(1024, 0.56, one_color=(255, 255, 255)).save(assets / "android-icon-monochrome.png")
    glow(emblem(1024, 0.6), 20).save(assets / "splash-icon.png")
    square_icon(64, 1.0, bold=1.5).convert("RGB").save(assets / "favicon.png")
    jagged(square_icon(512, 0.78, bold=1.25)).save(ROOT / "desktop" / "resources" / "icon.png")
