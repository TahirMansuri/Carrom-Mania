# ऐप का आइकन बनाता है: स्ट्राइकर, रानी और काली गोटी।  चलाएँ: python3 make_icon.py
from playwright.sync_api import sync_playwright
import os
def coin(x, y, r, a, b, line, rim, sw=2.2):
    return f'<g transform="translate({x} {y})"><ellipse cx="0" cy="{r*.17}" rx="{r}" ry="{r}" fill="{rim}"/><circle r="{r}" fill="url(#{a})" stroke="{rim}" stroke-width="{sw}"/><circle r="{r*.72}" fill="none" stroke="{line}" stroke-width="{r*.13}"/><circle r="{r*.37}" fill="none" stroke="{line}" stroke-width="{r*.11}"/><path d="M{-r*.8} {-r*.3}a{r*.86} {r*.86} 0 0 1 {r*.62} {-r*.5}" fill="none" stroke="#fff" stroke-width="{r*.09}" stroke-linecap="round" opacity=".75"/></g>'
DEFS = '<defs>' + ''.join(f'<radialGradient id="{i}" cx=".36" cy=".28" r=".95"><stop offset="0" stop-color="{a}"/><stop offset=".55" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></radialGradient>' for i, a, b, c in (('q', '#ff5a55', '#d3122a', '#7d0717'), ('b', '#5a4d47', '#221a17', '#0b0706'), ('w', '#fffaf0', '#f0dcb0', '#c9a468'), ('s', '#ffffff', '#f4efe0', '#cfc6ae'))) + '</defs>'
PETAL = ''.join(f'<path transform="rotate({k*45})" d="M0-7l2.300-3.800L0-16.500l-2.300 5.700z" fill="{"#16305a" if k % 2 else "#a3201f"}"/>' for k in range(8))
ART = DEFS + '<circle cx="54" cy="53" r="33" fill="none" stroke="#e0aa52" stroke-width="1.500" opacity=".55"/><circle cx="54" cy="53" r="30.500" fill="none" stroke="#e0aa52" stroke-width=".7" opacity=".55"/>' + coin(76, 68, 9.5, 'b', 0, '#9a877b', '#050302', 1.8) + '<path d="M56 50.500l3.500-3.500" stroke="#ffd76b" stroke-width="3" stroke-linecap="round"/>' + coin(70, 37, 14, 'q', 0, '#ffc98a', '#4a0409') + f'<g transform="translate(44 61) scale(.93)"><ellipse cy="3.400" rx="20" ry="20" fill="#8d8468"/><circle r="20" fill="url(#s)" stroke="#3a2c18" stroke-width="2"/><circle r="17" fill="none" stroke="#16305a" stroke-width="1.600"/>{PETAL}<circle r="3" fill="#a3201f"/><path d="M-15.500-6a16.600 16.600 0 0 1 9-9.500" fill="none" stroke="#fff" stroke-width="1.800" stroke-linecap="round"/></g><g stroke="#ffd76b" stroke-width="2" stroke-linecap="round"><path d="M50 37l2.500 3.500M71 57l-3-2.500"/></g>'
BG = '<defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#1f7a7c"/><stop offset=".5" stop-color="#0f4a4e"/><stop offset="1" stop-color="#061c20"/></linearGradient></defs>'
here = os.path.dirname(os.path.abspath(__file__))
with sync_playwright() as p:
  b = p.chromium.launch(); g = b.new_page()
  def shot(svg, n, path):
    os.makedirs(os.path.dirname(path), exist_ok=True); g.set_viewport_size({'width': n, 'height': n}); g.set_content(f'<body style="margin:0;background:none">{svg}</body>'); g.screenshot(path=path, omit_background=True)
  for d, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    shot(f'<svg width="{108*k}" height="{108*k}" viewBox="0 0 108 108" style="display:block"><g transform="translate(54 54) scale(.86) translate(-54 -53)">{ART}</g></svg>', int(108 * k), f'{here}/res/mipmap-{d}/icon_fg.png')
    shot(f'<svg width="{48*k}" height="{48*k}" viewBox="14 14 80 80" style="display:block">{BG}<rect x="16" y="16" width="76" height="76" rx="18" fill="url(#g)"/>{ART}</svg>', int(48 * k), f'{here}/res/mipmap-{d}/icon.png')
  shot(f'<svg width="512" height="512" viewBox="14 14 80 80" style="display:block">{BG}<rect x="14" y="14" width="80" height="80" fill="url(#g)"/>{ART}</svg>', 512, f'{here}/store/icon-512.png')
  b.close()
