"""앱 아이콘(막대그래프 모양)을 여러 크기로 만드는 도구. Pillow 필요: pip install pillow

만드는 파일
  icon.png               180x180  (아이폰 홈 화면)
  icons/icon-192.png     192x192
  icons/icon-512.png     512x512
  icons/maskable-512.png 512x512  (안드로이드용, 가장자리 여백 넉넉히)
그리고 manifest.webmanifest 의 아이콘 목록을 맞춰 줌.

사용법:  python tools/make_icons.py
"""
from __future__ import annotations

import json
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
BG_TOP, BG_BOTTOM = (36, 52, 86), (22, 32, 54)
BLUE, ORANGE = (51, 140, 237), (231, 102, 36)
# 180 기준 좌표 (icon.svg 와 같은 모양)
BARS = [(36, 96, 20, 48, BLUE), (68, 70, 20, 74, BLUE), (100, 52, 20, 92, BLUE), (132, 36, 20, 108, ORANGE)]


def draw_icon(size: int, maskable: bool = False) -> Image.Image:
    ss = 4  # 4배로 그린 뒤 줄여서 가장자리를 매끈하게
    S = size * ss
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    grad = Image.new("RGBA", (1, S))
    for y in range(S):
        t = y / (S - 1)
        grad.putpixel((0, y), tuple(int(a + (b - a) * t) for a, b in zip(BG_TOP, BG_BOTTOM)) + (255,))
    grad = grad.resize((S, S))
    mask = Image.new("L", (S, S), 0)
    radius = 0 if maskable else int(S * 40 / 180)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, S - 1, S - 1), radius=radius, fill=255)
    img.paste(grad, (0, 0), mask)

    d = ImageDraw.Draw(img)
    scale = S / 180 * (0.78 if maskable else 1.0)
    off = (S - 180 * scale) / 2
    for x, y, w, h, col in BARS:
        x0, y0 = off + x * scale, off + y * scale
        d.rounded_rectangle((x0, y0, x0 + w * scale, y0 + h * scale), radius=4 * scale, fill=col + (255,))
    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    (ROOT / "icons").mkdir(exist_ok=True)
    out = {
        "icon.png": draw_icon(180),
        "icons/icon-192.png": draw_icon(192),
        "icons/icon-512.png": draw_icon(512),
        "icons/maskable-512.png": draw_icon(512, maskable=True),
    }
    for rel, im in out.items():
        # 아이폰 홈 화면 아이콘은 투명하면 검게 보여서 배경을 채움
        if rel == "icon.png":
            bg = Image.new("RGB", im.size, BG_BOTTOM)
            bg.paste(im, (0, 0), im)
            im = bg
        im.save(ROOT / rel, optimize=True)
        print("만듦:", rel, im.size)

    mf = ROOT / "manifest.webmanifest"
    m = json.loads(mf.read_text(encoding="utf-8"))
    m["icons"] = [
        {"src": "icon.png", "sizes": "180x180", "type": "image/png"},
        {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png"},
        {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png"},
        {"src": "icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        {"src": "icon.svg", "sizes": "any", "type": "image/svg+xml"},
    ]
    mf.write_text(json.dumps(m, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("manifest.webmanifest 아이콘 목록 갱신")


if __name__ == "__main__":
    main()
