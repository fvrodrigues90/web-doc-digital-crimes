"""Frame-seekable documentary glyphs for Pillow renderers."""
import argparse
from functools import lru_cache
import json
import math
from pathlib import Path
import re
import unicodedata

from PIL import Image, ImageDraw, ImageFilter, ImageFont


LIBRARY = Path(__file__).resolve().parents[1] / "public/vendor/documentary-icons"


@lru_cache(maxsize=1)
def catalog():
    return json.loads((LIBRARY / "catalog.json").read_text(encoding="utf8"))


def normalized(value):
    value = unicodedata.normalize("NFKD", value.casefold())
    value = "".join(ch for ch in value if not unicodedata.combining(ch))
    return " ".join(re.findall(r"[a-z0-9]+", value))


def select_icon(context, *, role=None, era=None):
    """Match exact IDs/aliases, then an unambiguous phrase of two or more words."""
    query = normalized(context)
    exact, phrases = set(), []
    for item in catalog()["icons"]:
        if role and item["role"] != role:
            continue
        if era and item.get("era") and item["era"] != era:
            continue
        for alias in {item["id"], *item["aliases"]}:
            key = normalized(alias)
            if query == key:
                exact.add(item["id"])
            elif len(key.split()) >= 2 and f" {key} " in f" {query} ":
                phrases.append((len(key), item["id"]))
    if exact:
        return next(iter(exact)) if len(exact) == 1 else None
    if phrases:
        best = max(length for length, _ in phrases)
        winners = {identifier for length, identifier in phrases if length == best}
        if len(winners) == 1:
            return next(iter(winners))
    return None


def ease(value):
    u = max(0.0, min(1.0, value))
    return u * u * (3 - 2 * u)


def motion(seconds, duration, *, fade_in=.28, fade_out=0, scale_from=.91,
           move=(0, 0), pulse=0, pulse_hz=1):
    """Return animated opacity, scale and offset at a timeline time."""
    if seconds < 0 or seconds >= duration:
        return 0, 1, (0, 0)
    start = ease(seconds / fade_in) if fade_in else 1
    end = ease((duration - seconds) / fade_out) if fade_out else 1
    breathing = pulse * (.5 - .5 * math.cos(math.tau * seconds * pulse_hz))
    return start * end, scale_from + (1-scale_from)*start + breathing, tuple(
        distance * (1 - start) for distance in move
    )


@lru_cache(maxsize=64)
def source_mask(identifier):
    with Image.open(LIBRARY / "mask" / f"{identifier}.png") as image:
        return image.getchannel("A")


@lru_cache(maxsize=384)
def sized_masks(identifier, size, rotation, outline):
    glyph = source_mask(identifier).resize((size, size), Image.Resampling.LANCZOS)
    if rotation:
        glyph = glyph.rotate(-rotation, resample=Image.Resampling.BICUBIC, expand=True)
    if outline:
        expanded = Image.new("L", (glyph.width+2*outline, glyph.height+2*outline))
        expanded.paste(glyph, (outline, outline))
        return expanded, expanded.filter(ImageFilter.MaxFilter(2*outline+1))
    return glyph, None


def draw_icon(draw, identifier, center, size, *, color=None, opacity=1, scale=1,
              rotation=0, outline=0, outline_color="#151c23", shadow=0, offset=(0, 0)):
    """Draw on a Pillow ImageDraw target using the same anchor in every frame."""
    if opacity <= 0 or size <= 0 or scale <= 0:
        return
    if identifier is None:
        raise ValueError("Missing documentary icon identifier")
    color = color or catalog()["palette"]["ivory"]
    glyph, edge = sized_masks(identifier, max(1, round(size*scale)),
                              round(rotation, 1), max(0, round(outline)))
    factor = min(1, opacity)
    alpha = [round(i * factor) for i in range(256)]
    x, y = (round(v + shift - length/2)
            for v, shift, length in zip(center, offset, glyph.size))
    if shadow:
        mask = (edge if edge is not None else glyph).point(
            [round(value * factor * .45) for value in range(256)]
        )
        draw.bitmap((x+shadow, y+shadow), mask, fill="#12171b")
    if edge is not None:
        draw.bitmap((x, y), edge.point(alpha), fill=outline_color)
    draw.bitmap((x, y), glyph.point(alpha), fill=color)


def draw_split_icon(draw, identifier, center, size, separation, *, color, opacity=1):
    """Open the two halves of a single vector glyph around its original center."""
    if opacity <= 0:
        return
    glyph, _ = sized_masks(identifier, round(size), 0, 0)
    glyph = glyph.point([round(i * min(1, opacity)) for i in range(256)])
    width,height=glyph.size
    half=width//2
    x,y=round(center[0]-width/2),round(center[1]-height/2)
    left=glyph.crop((0,0,half,height))
    right=glyph.crop((half,0,width,height))
    draw.bitmap((x-round(separation),y),left,fill=color)
    draw.bitmap((x+half+round(separation),y),right,fill=color)


def contact_sheet(path):
    specs = [("editorial", "INFORMATION & MAPS"), ("equipment", "EQUIPMENT"),
             ("unit", "UNIT SYMBOLS · EDITORIAL")]
    data = catalog()
    columns, cell_width, cell_height = 5, 250, 137
    width = columns * cell_width + 100
    rows = sum(math.ceil(sum(i["role"] == role for i in data["icons"]) / columns)
               for role, _ in specs)
    plate = Image.new("RGB", (width, 161 + rows * cell_height + len(specs)*59), "#151e25")
    draw = ImageDraw.Draw(plate)
    font_path = Path("C:/Windows/Fonts")
    bold = lambda size: ImageFont.truetype(str(font_path/"segoeuib.ttf"), size)
    regular = lambda size: ImageFont.truetype(str(font_path/"segoeui.ttf"), size)
    palette = data["palette"]
    draw.text((49, 35), "Last Perspective", fill=palette["gold"], font=bold(23))
    draw.text((48, 70), "Military documentary icons", fill=palette["ivory"], font=bold(50))
    y = 151
    for role, title in specs:
        entries = [i for i in data["icons"] if i["role"] == role]
        draw.text((50, y), title, fill=palette["blue"], font=bold(18))
        y += 43
        for number, item in enumerate(entries):
            column, row = number % columns, number // columns
            x, top = 50+column*cell_width, y+row*cell_height
            draw.rounded_rectangle((x, top, x+cell_width-13, top+125), radius=9,
                                   fill="#202c34", outline="#35444f")
            color = palette[{"editorial": "blue", "equipment": "ivory", "unit": "gold"}[role]]
            draw_icon(draw, item["id"], (x+58, top+65), 87, color=color, shadow=2)
            caption_font = bold(14)
            words = item["label"].split()
            caption = words.pop(0)
            for word in words:
                tail = caption.split("\n")[-1]
                caption += (" " if caption_font.getlength(tail+" "+word)<=120 else "\n") + word
            draw.multiline_text((x+107, top+38), caption, fill=palette["ivory"], font=caption_font, spacing=2)
            draw.text((x+107, top+80), item["source"], fill=palette["blue"], font=regular(13))
        y += math.ceil(len(entries)/columns)*cell_height + 16
    draw.text((50, y+5), "Sources and licenses are recorded in assets.json.",
              fill=palette["blue"], font=regular(16))
    plate.save(path, optimize=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--preview", type=Path, required=True)
    contact_sheet(parser.parse_args().preview)
