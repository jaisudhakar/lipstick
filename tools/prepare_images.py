"""Turn the Kling renders in assets/raw/ into web images in assets/img/.

- resizes and re-encodes every photo as a progressive JPG
- builds a soft lip mask for each try-on photo (the lips were shot in a classic
  red, so a hue/saturation key separates them cleanly from skin)
- squeezes the studio panorama to a 2:1 equirectangular map for the 3D scenes

Run:  python3 tools/prepare_images.py
"""
import os
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW = os.path.join(ROOT, 'assets', 'raw')
OUT = os.path.join(ROOT, 'assets', 'img')
os.makedirs(OUT, exist_ok=True)


def save(img, name, w=None, h=None, q=82):
    img = img.convert('RGB')
    if w and not h:
        h = round(img.height * w / img.width)
    if w:
        img = img.resize((w, h), Image.LANCZOS)
    p = os.path.join(OUT, name)
    img.save(p, 'JPEG', quality=q, optimize=True, progressive=True)
    return img


def lip_mask(img):
    a = np.asarray(img.convert('RGB')).astype(np.float32) / 255.0
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    mx = a.max(-1); mn = a.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1e-4)
    # red-dominant and saturated; skin is never this saturated a red
    redness = (r - np.maximum(g, b)) / np.maximum(r, 1e-4)
    m = np.clip((sat - 0.52) / 0.18, 0, 1) * np.clip((redness - 0.5) / 0.18, 0, 1) * (r > 0.14)
    H, W = m.shape
    # only the central lip zone
    yy, xx = np.mgrid[0:H, 0:W]
    zone = ((xx - W / 2) / (W * 0.3)) ** 2 + ((yy - H * 0.55) / (H * 0.29)) ** 2 < 1
    m = m * zone
    mi = Image.fromarray((m * 255).astype(np.uint8), 'L')
    # close small holes (lip lines, highlights) and feather the edge
    mi = mi.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))
    mi = mi.filter(ImageFilter.GaussianBlur(1.6))
    return mi


def shade_maps(img, mask, i):
    # The finder recolours the lips with canvas blend modes only (no pixel
    # reads, so it also works from file://). It needs the lips' own shading,
    # normalised so the average lip tone sits at 50% grey, and a highlight map.
    a = np.asarray(img).astype(np.float32) / 255.0
    lum = 0.2126 * a[..., 0] + 0.7152 * a[..., 1] + 0.0722 * a[..., 2]
    m = np.asarray(mask).astype(np.float32) / 255.0
    inner = m > 0.9
    mean = float((lum * inner).sum() / max(1, inner.sum()))
    rel = lum / max(mean, 1e-3)
    shade = np.clip(rel * 0.5, 0, 1)
    spec = np.clip((rel - 1.18) / 0.9, 0, 1) ** 0.8
    Image.fromarray((shade * 255).astype(np.uint8), 'L').save(os.path.join(OUT, f'tryon-{i}-shade.jpg'), quality=88)
    Image.fromarray((spec * 255).astype(np.uint8), 'L').save(os.path.join(OUT, f'tryon-{i}-spec.jpg'), quality=88)


def main():
    shades = ['cherry-kiss', 'barely-blush', 'ruby-rouge', 'hot-flamingo', 'coral-crush', 'berry-noir', 'mauve-velvet', 'rose-petal']
    for s in shades:
        save(Image.open(os.path.join(RAW, f'shop-{s}.png')), f'shop-{s}.jpg', 820)
    for i in range(1, 11):
        save(Image.open(os.path.join(RAW, f'muse-{i:02d}.png')), f'muse-{i:02d}.jpg', 700)
    for i in range(1, 7):
        save(Image.open(os.path.join(RAW, f'reel-{i:02d}.png')), f'reel-{i:02d}.jpg', 720)
    for i in range(6):
        im = Image.open(os.path.join(RAW, f'tryon-{i}.png')).convert('RGB').resize((1440, 810), Image.LANCZOS)
        save(im, f'tryon-{i}.jpg', q=86)
        mk = lip_mask(im)
        # canvas 'destination-in' keys on alpha, so the mask lives in the alpha channel
        rgba = Image.merge('RGBA', (mk.point(lambda v: 255),) * 3 + (mk,))
        rgba.save(os.path.join(OUT, f'tryon-{i}-mask.png'), optimize=True)
        shade_maps(im, mk, i)
    save(Image.open(os.path.join(RAW, 'hero-bg.png')), 'hero-bg.jpg', 2400, q=80)
    save(Image.open(os.path.join(RAW, 'hero-bg-m.png')), 'hero-bg-m.jpg', 1000, q=80)
    save(Image.open(os.path.join(RAW, 'edit-bg.png')), 'edit-bg.jpg', 2400, q=80)
    save(Image.open(os.path.join(RAW, 'edit-bg-m.png')), 'edit-bg-m.jpg', 1100, q=80)
    save(Image.open(os.path.join(RAW, 'studio-env.png')), 'studio-env.jpg', 1024, 512, q=88)


if __name__ == '__main__':
    main()
