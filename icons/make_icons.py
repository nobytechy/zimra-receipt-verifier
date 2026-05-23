"""
Generate PNG icons for the ZIMRA Receipt Verifier extension.

Produces 16 / 48 / 128 px icons using the zimFDMS brand mark: a "Z"
polygon (the same shape used in the live site's SVG favicon) inside a
rounded square with a burgundy-to-gold diagonal gradient.

Renders at 2× and downsamples with LANCZOS for anti-aliased edges.

Built by Noby Tebulo · https://nobie.netlify.app
"""
from PIL import Image, ImageDraw
import os

SIZES = [16, 48, 128]
SUPERSAMPLE = 2

# Brand colours
RED   = (156, 28, 42)    # #9C1C2A
GOLD  = (216, 154, 0)    # #D89A00
WHITE = (255, 255, 255)

# Z polygon coordinates in a 64×64 viewBox — taken verbatim from the
# zimFDMS Logo.jsx SVG path "M18 18 H46 V25 L26 39 H46 V46 H18 V39 L38 25 H18 Z".
Z_VERTS_64 = [
    (18, 18), (46, 18), (46, 25), (26, 39),
    (46, 39), (46, 46), (18, 46), (18, 39),
    (38, 25), (18, 25),
]


def gradient_bg(size: int) -> Image.Image:
    """Diagonal gradient from RED (top-left) to GOLD (bottom-right)."""
    img = Image.new('RGBA', (size, size))
    diag_max = max(1, (size - 1) * 2)
    px = img.load()
    for y in range(size):
        for x in range(size):
            t = (x + y) / diag_max
            r = int(RED[0]  * (1 - t) + GOLD[0] * t)
            g = int(RED[1]  * (1 - t) + GOLD[1] * t)
            b = int(RED[2]  * (1 - t) + GOLD[2] * t)
            px[x, y] = (r, g, b, 255)
    return img


def make_icon(target_size: int) -> Image.Image:
    size = target_size * SUPERSAMPLE

    # Rounded-square gradient backdrop
    bg = gradient_bg(size)
    radius = max(2, size // 4)
    mask = Image.new('L', (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [(0, 0), (size - 1, size - 1)], radius=radius, fill=255,
    )

    canvas = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    canvas.paste(bg, (0, 0), mask)

    # Subtle inner border for definition at small sizes
    border_w = max(1, size // 64)
    ImageDraw.Draw(canvas).rounded_rectangle(
        [(0, 0), (size - 1, size - 1)],
        radius=radius,
        outline=(255, 255, 255, 35),
        width=border_w,
    )

    # The Z polygon — white fill
    scale = size / 64.0
    verts = [(round(x * scale), round(y * scale)) for (x, y) in Z_VERTS_64]
    ImageDraw.Draw(canvas).polygon(verts, fill=WHITE)

    # Downsample for crisp anti-aliased edges
    if SUPERSAMPLE > 1:
        canvas = canvas.resize((target_size, target_size), Image.LANCZOS)
    return canvas


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    for s in SIZES:
        out = os.path.join(here, f'icon-{s}.png')
        img = make_icon(s)
        img.save(out, optimize=True)
        print(f'wrote {out}  ({img.size[0]}×{img.size[1]})')


if __name__ == '__main__':
    main()
