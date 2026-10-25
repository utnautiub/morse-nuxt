from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'icons'
SOURCE = OUT / 'morse-logo.png'
CREAM = (255, 248, 229, 255)


def load_mark():
    image = Image.open(SOURCE).convert('RGBA')
    bbox = image.getchannel('A').getbbox()
    if bbox:
        image = image.crop(bbox)
    return image


def draw(size: int, maskable: bool = False):
    mark = load_mark()
    canvas = Image.new('RGBA', (size, size), CREAM)
    safe = 0.63 if maskable else 0.72
    target = round(size * safe)
    mark.thumbnail((target, target), Image.Resampling.LANCZOS)
    canvas.alpha_composite(mark, ((size - mark.width) // 2, (size - mark.height) // 2))
    if not maskable:
        mask = Image.new('L', (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle((0, 0, size - 1, size - 1), radius=round(size * .22), fill=255)
        canvas.putalpha(mask)
    return canvas


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    draw(192).save(OUT / 'icon-192.png', optimize=True)
    draw(512).save(OUT / 'icon-512.png', optimize=True)
    draw(512, True).save(OUT / 'icon-512-maskable.png', optimize=True)
    draw(32).save(OUT / 'favicon-32.png', optimize=True)
    draw(180).convert('RGB').save(OUT / 'apple-touch-icon.png', optimize=True)
    print('Đã tạo biểu tượng Morse màu kem, đỏ và vàng.')


if __name__ == '__main__':
    main()
