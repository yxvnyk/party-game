# Приводит вырезанных персонажей из «аватарки 2» к единому виду: assets/avatars/*.png, 256x256, ноги внизу.
# Запуск: pip install pillow numpy scipy && python tools/prepare_avatars.py
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage

root = Path(__file__).resolve().parent.parent
src, out = root / "аватарки 2", root / "assets" / "avatars"

# имя в приложении -> суффикс файла (имена не меняем: они записаны в профилях)
NAMES = {
    "gentleman": " (1)", "fly": " (2)", "knight": " (3)", "cherry": " (4)", "banana": " (5)",
    "strawberry": " (6)", "penguin": " (7)", "leopard": " (8)", "soldier": " (9)", "tiger": " (10)",
    "bee": " (11)", "general": " (12)", "bunny": " (13)", "ranger": "",
}

for name, suffix in NAMES.items():
    pixels = np.array(Image.open(src / f"pixel-art-source{suffix}.png").convert("RGBA"))
    # убираем случайные крошки, оставшиеся после вырезания: они мешают обрезке
    labels, _ = ndimage.label(pixels[..., 3] > 20, structure=np.ones((3, 3)))
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    pixels[..., 3][~np.isin(labels, np.flatnonzero(sizes > sizes.max() * 0.01))] = 0
    cut = Image.fromarray(pixels)
    cut = cut.crop(cut.getbbox())
    k = 256 / max(cut.size)
    cut = cut.resize((round(cut.width * k), round(cut.height * k)), Image.BOX if k < 1 else Image.NEAREST)
    canvas = Image.new("RGBA", (256, 256))
    canvas.paste(cut, ((256 - cut.width) // 2, 256 - cut.height))
    canvas.save(out / f"{name}.png", optimize=True)
    print(name, cut.size)
