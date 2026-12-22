#!/usr/bin/env python3
"""Делает все иконки из одной картинки: python3 tools/make-icons.py icons/source.jpg
Запускать из корня репозитория. Нужен Pillow (pip install pillow)."""
import sys
from PIL import Image, ImageDraw, ImageFilter

src = Image.open(sys.argv[1]).convert("RGB")
w, h = src.size
s = min(w, h)
src = src.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))

def save(name, size):
    src.resize((size, size), Image.LANCZOS).save("icons/" + name)

save("apple-touch-icon.png", 180)
save("icon-192.png", 192)
save("icon-512.png", 512)
save("favicon-32.png", 32)

# maskable: рисунок в центральных ~66%, поля закрашены цветом фона, края плавно растушёваны
size, inner_size = 512, 340
bg = src.getpixel((6, 6))
canvas = Image.new("RGB", (size, size), bg)
inner = src.resize((inner_size, inner_size), Image.LANCZOS)
off = (size - inner_size) // 2
mask = Image.new("L", (inner_size, inner_size), 0)
ImageDraw.Draw(mask).rectangle([16, 16, inner_size - 16, inner_size - 16], fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(10))
canvas.paste(inner, (off, off), mask)
canvas.save("icons/icon-maskable-512.png")
print("Готово: apple-touch-icon.png, icon-192.png, icon-512.png, icon-maskable-512.png, favicon-32.png")
