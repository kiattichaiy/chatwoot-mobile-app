# Draws the SmartBiz logo (public/brand-assets/smartbiz/logo_thumbnail.svg of the
# SmartBiz server) as app icons. Geometry in the SVG's 64-unit box.
import sys
from PIL import Image, ImageDraw, ImageFont

BLUE = (8, 112, 248, 255)
WHITE = (255, 255, 255, 255)
NAVY = (13, 15, 43, 255)
SS = 4  # supersampling

def bubble(draw, scale, ox, oy, fill, dot):
    s = lambda v: v * scale
    draw.rounded_rectangle([ox + s(18), oy + s(16), ox + s(46), oy + s(40)], radius=s(6), fill=fill)
    draw.polygon([(ox + s(30), oy + s(39)), (ox + s(22), oy + s(47)), (ox + s(22), oy + s(38))], fill=fill)
    for cx in (26, 32, 38):
        r = s(2.5)
        draw.ellipse([ox + s(cx) - r, oy + s(28) - r, ox + s(cx) + r, oy + s(28) + r], fill=dot)

def render(size, bg, draw_fn):
    big = Image.new('RGBA', (size[0] * SS, size[1] * SS), bg)
    draw_fn(ImageDraw.Draw(big), SS)
    return big.resize(size, Image.LANCZOS)

out = sys.argv[1]
# iOS / store icon: full-bleed blue (the OS rounds the corners).
def icon(draw, k):
    scale = 1024 / 64 * k
    bubble(draw, scale, 0, 0, WHITE, BLUE)
render((1024, 1024), BLUE, icon).save(f'{out}/icon.png')

# Android adaptive foreground: transparent, inside the 66% safe zone; background colour in app.config.ts.
def adaptive(draw, k):
    scale = 1024 / 64 * 0.8 * k
    off = (1024 * k - 64 * scale) / 2
    bubble(draw, scale, off, off, WHITE, BLUE)
render((1024, 1024), (0, 0, 0, 0), adaptive).save(f'{out}/adaptive-icon.png')

# Splash: blue tile with the bubble and the "SmartBiz" word mark on white.
font_path = sys.argv[2] if len(sys.argv) > 2 else None
def splash(draw, k):
    w, h = 1284 * k, 2778 * k
    tile = 300 * k
    x, y = (w - tile) / 2, h / 2 - tile * 0.75
    draw.rounded_rectangle([x, y, x + tile, y + tile], radius=tile / 4, fill=BLUE)
    bubble(draw, tile / 64, x, y, WHITE, BLUE)
    if font_path:
        font = ImageFont.truetype(font_path, int(120 * k))
        smart, biz = 'Smart', 'Biz'
        ws = draw.textlength(smart, font=font)
        wb = draw.textlength(biz, font=font)
        tx = (w - ws - wb) / 2
        ty = y + tile + 60 * k
        draw.text((tx, ty), smart, font=font, fill=NAVY)
        draw.text((tx + ws, ty), biz, font=font, fill=BLUE)
render((1284, 2778), WHITE, splash).save(f'{out}/splash.png')
print('ok')

# In-app logo (login screen, call header): rounded blue tile, 144 px.
if len(sys.argv) > 3:
    def logo(draw, k):
        tile = 144 * k
        draw.rounded_rectangle([0, 0, tile, tile], radius=tile / 4, fill=BLUE)
        bubble(draw, tile / 64, 0, 0, WHITE, BLUE)
    render((144, 144), (0, 0, 0, 0), logo).save(sys.argv[3])
