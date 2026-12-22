#!/usr/bin/env python3
"""Делает все иконки из одной картинки: python3 tools/make-icons.py my-icon.png
Нужен Pillow (pip install pillow). Картинка лучше квадратная, от 1024 px."""
import sys
from PIL import Image

src = Image.open(sys.argv[1]).convert("RGB")
w, h = src.size
s = min(w, h)
src = src.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))

def save(name, size):
    src.resize((size, size), Image.LANCZOS).save("icons/" + name)

save("apple-touch-icon.png", 180)
save("icon-192.png", 192)
save("icon-512.png", 512)

# maskable: рисунок в центральных 64%, поля закрашены цветом угла
bg = src.getpixel((4, 4))
canvas = Image.new("RGB", (512, 512), bg)
inner = src.resize((328, 328), Image.LANCZOS)
canvas.paste(inner, (92, 92))
canvas.save("icons/icon-maskable-512.png")
print("Готово: icons/apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png")
