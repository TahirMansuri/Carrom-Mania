# ऐप का आइकन बनाता है: icon-art.png (3D स्ट्राइकर और रानी) को किरणों वाली नारंगी ज़मीन पर रखकर।  चलाएँ: python3 make_icon.py
from playwright.sync_api import sync_playwright
import base64, math, os
here = os.path.dirname(os.path.abspath(__file__)); ART = 'data:image/png;base64,' + base64.b64encode(open(here + '/icon-art.png', 'rb').read()).decode()
RAYS = ''.join(f'<path transform="translate(300 218) rotate({i*18})" d="M0 0L{-900*math.tan(math.pi/40):.1f} -900H{900*math.tan(math.pi/40):.1f}z" fill="#fff" opacity=".16"/>' for i in range(20))
SPARK = ''.join(f'<path transform="translate(300 222) rotate({a}) translate(0 {-d})" d="M0 {-l}L{w} 0L0 {l*.35}L{-w} 0z" fill="#fff"/>' for a, d, l, w in [(-50, 150, 66, 14), (-27, 142, 44, 11), (-66, 186, 34, 9), (129, 140, 66, 14), (151, 166, 44, 11), (108, 160, 44, 11)])
DEFS = '<defs><radialGradient id="g" cx=".5" cy=".46" r=".75"><stop offset="0" stop-color="#ffc928"/><stop offset=".55" stop-color="#ff8a12"/><stop offset="1" stop-color="#d9430a"/></radialGradient><radialGradient id="f"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".3" stop-color="#ffe98a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient></defs>'
BG = f'<rect width="512" height="512" fill="url(#g)"/>{RAYS}<circle cx="300" cy="222" r="190" fill="url(#f)"/>'
FG = f'<image href="{ART}" x="-31" y="-28" width="570" height="570"/>{SPARK}'
svg = lambda n, body, clip='': f'<svg width="{n}" height="{n}" viewBox="0 0 512 512" style="display:block;{clip}">{DEFS}{body}</svg>'
with sync_playwright() as p:
  b = p.chromium.launch(); g = b.new_page()
  def shot(s, n, path):
    os.makedirs(os.path.dirname(path), exist_ok=True); g.set_viewport_size({'width': n, 'height': n}); g.set_content(f'<body style="margin:0;background:none">{s}</body>'); g.wait_for_timeout(150); g.screenshot(path=path, omit_background=True)
  for d, k in (('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)):
    R = f'{here}/res/mipmap-{d}'; n = int(108 * k)
    shot(svg(n, f'<g transform="translate(256 256) scale(.60) translate(-262 -250)">{FG}</g>'), n, R + '/icon_fg.png'); shot(svg(n, f'<g transform="translate(256 256) scale(1) translate(-256 -256)">{BG}</g>'), n, R + '/icon_bg.png')
    shot(svg(int(48 * k), BG + FG, 'border-radius:22%;overflow:hidden'), int(48 * k), R + '/icon.png')
  shot(svg(512, BG + FG), 512, here + '/store/icon-512.png'); shot(svg(192, BG + FG, 'border-radius:22%;overflow:hidden'), 192, here + '/../icon-192.png')
  b.close()
