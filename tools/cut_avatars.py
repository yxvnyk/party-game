# Cuts characters out of the source pictures into assets/avatars/*.png (256x256, transparent).
# Run: pip install "rembg[cpu]" && python tools/cut_avatars.py
from pathlib import Path
from PIL import Image, ImageDraw
from rembg import remove, new_session

root = Path(__file__).resolve().parent.parent
src, out = root / "аватарки", root / "assets" / "avatars"
out.mkdir(parents=True, exist_ok=True)
session = new_session("isnet-general-use")

# (output name, source suffix, crop box as fractions: left, top, right, bottom)
FULL = (0, 0, 1, 1)
JOBS = [
    ("apple", "", FULL), ("bunny", " (1)", (0, 0, 1, .80)), ("general", " (2)", FULL),
    ("bee", " (3)", FULL), ("tiger", " (4)", (0, 0, 1, .84)), ("soldier", " (5)", FULL),
    ("leopard", " (6)", FULL), ("penguin", " (7)", FULL), ("banana", " (8)", (0, 0, .50, 1)),
    ("strawberry", " (8)", (.50, 0, 1, 1)), ("cherry", " (9)", (.25, .36, .75, 1)),
    ("knight", " (10)", FULL), ("fly", " (11)", FULL), ("gentleman", " (12)", FULL),
    ("ranger", " (13)", FULL),
]

# lower = keep more of a faint subject
LIMITS = {"ranger": 8, "general": 15, "apple": 15, "strawberry": 15, "cherry": 25}

# hand-traced outlines (source pixels) added to the model's mask where it lost parts
POLYS = {
    "general": [[(230,70),(300,22),(375,25),(420,70),(430,150),(452,155),(440,210),(418,240),(415,290),(470,325),(565,345),(625,375),(635,444),(65,444),(72,385),(130,345),(225,310),(232,265),(212,215),(196,150),(215,140)]],
    "apple": [[(212,140),(218,85),(270,40),(370,32),(440,50),(470,110),(465,200),(505,215),(554,255),(554,554),(255,554),(235,520),(85,500),(82,445),(180,425),(262,355),(262,255),(232,215)]],
    "ranger": [[(378,135),(395,96),(428,90),(452,112),(460,175),(500,198),(515,245),(525,350),(555,517),(305,517),(332,380),(342,255),(352,208),(382,182)]],
    "tiger": [[(100,40),(145,5),(240,5),(295,45),(305,120),(285,200),(105,200),(92,110)]],
    "strawberry": [[(264,560),(292,560),(289,660),(263,660)], [(296,560),(325,560),(321,665),(293,665)], [(252,652),(290,652),(290,690),(253,690)], [(288,660),(322,660),(320,697),(287,697)]],
    "cherry": [[(148,560),(262,560),(252,645),(232,739),(198,739),(203,640),(190,739),(158,739),(148,640)]],
}

for name, suffix, (l, t, r, b) in JOBS:
    im = Image.open(src / f"pixel-art-source{suffix}.png").convert("RGBA")
    w, h = im.size
    box = (int(l * w), int(t * h), int(r * w), int(b * h))
    cut = im.crop(box)
    # hard-edged mask: the model leaves dark clothes half transparent, pixel art wants solid
    mask = remove(cut, session=session, only_mask=True).point(lambda a: 255 if a > LIMITS.get(name, 60) else 0)
    for poly in POLYS.get(name, []):
        ImageDraw.Draw(mask).polygon([(x - box[0], y - box[1]) for x, y in poly], fill=255)
    cut.putalpha(mask)
    cut = cut.crop(cut.getbbox())
    cut.thumbnail((256, 256), Image.LANCZOS) if max(cut.size) > 256 else None
    if max(cut.size) < 256:
        k = 256 / max(cut.size)
        cut = cut.resize((round(cut.width * k), round(cut.height * k)), Image.NEAREST)
    canvas = Image.new("RGBA", (256, 256))
    canvas.paste(cut, ((256 - cut.width) // 2, 256 - cut.height))  # feet at the bottom
    canvas.save(out / f"{name}.png", optimize=True)
    print(name, cut.size)

# contact sheet for eyeballing
sheet = Image.new("RGB", (256 * 5, 256 * 3), (90, 30, 120))
for i, (name, *_) in enumerate(JOBS):
    a = Image.open(out / f"{name}.png")
    sheet.paste(a, ((i % 5) * 256, (i // 5) * 256), a)
import sys
if len(sys.argv) > 1:
    sheet.save(sys.argv[1])
