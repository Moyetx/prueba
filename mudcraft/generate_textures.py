#!/usr/bin/env python3
"""Genera todas las texturas de Mudcraft (PNG RGBA) sin dependencias externas."""
import zlib, struct, random, math, os

BASE = os.path.join(os.path.dirname(__file__), 'shared', 'resources')
TEX = os.path.join(BASE, 'assets', 'mudcraft', 'textures')

def write_png(path, w, h, pixels):
    """pixels: lista de filas, cada fila lista de tuplas RGBA."""
    raw = b''
    for row in pixels:
        raw += b'\x00' + b''.join(struct.pack('4B', *px) for px in row)
    def chunk(tag, data):
        c = tag + data
        return struct.pack('>I', len(data)) + c + struct.pack('>I', zlib.crc32(c))
    png = (b'\x89PNG\r\n\x1a\n'
           + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
           + chunk(b'IDAT', zlib.compress(raw, 9))
           + chunk(b'IEND', b''))
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'wb') as f:
        f.write(png)
    print('  •', os.path.relpath(path, BASE))

def grid(w, h, fill=(0, 0, 0, 0)):
    return [[fill for _ in range(w)] for _ in range(h)]

def vary(rng, c, amt=8):
    return tuple(max(0, min(255, v + rng.randint(-amt, amt))) for v in c[:3]) + (c[3] if len(c) > 3 else 255,)

def noise_fill(rng, px, palette):
    h, w = len(px), len(px[0])
    for y in range(h):
        for x in range(w):
            px[y][x] = vary(rng, rng.choice(palette))

def blob(rng, px, cx, cy, r, colors, alpha=255):
    h, w = len(px), len(px[0])
    for y in range(h):
        for x in range(w):
            d = math.hypot(x - cx, y - cy) + rng.uniform(-0.9, 0.9)
            if d <= r:
                c = vary(rng, rng.choice(colors), 6)
                px[y][x] = (c[0], c[1], c[2], alpha)

# Paletas (tonos café)
DIRT   = [(134, 96, 67), (121, 85, 58), (110, 76, 51), (127, 90, 62)]
MUD    = [(74, 54, 38), (64, 46, 32), (58, 42, 29), (82, 60, 42)]
MUDDK  = [(52, 37, 25), (46, 33, 23), (60, 43, 30)]
DRY    = [(158, 126, 89), (148, 117, 82), (139, 109, 76), (166, 133, 95)]
CRACK  = (104, 80, 55, 255)
BRICK  = [(157, 118, 79), (146, 109, 72), (166, 126, 86)]
MORTAR = (118, 91, 63, 255)

def tex_muddy_dirt(stage):
    rng = random.Random(1000 + stage)
    px = grid(16, 16)
    noise_fill(rng, px, DIRT)
    nblobs = [3, 6, 9][stage]
    rmax = [2.0, 2.8, 4.2][stage]
    for _ in range(nblobs):
        blob(rng, px, rng.uniform(2, 14), rng.uniform(2, 14), rng.uniform(1.2, rmax), MUD)
    write_png(os.path.join(TEX, 'block', f'muddy_dirt_{stage}.png'), 16, 16, px)

def tex_wet_mud():
    rng = random.Random(2000)
    px = grid(16, 16)
    noise_fill(rng, px, MUD)
    for _ in range(5):
        blob(rng, px, rng.uniform(2, 14), rng.uniform(2, 14), rng.uniform(1.5, 3.2), MUDDK)
    for _ in range(7):  # brillos de humedad
        x, y = rng.randrange(16), rng.randrange(16)
        px[y][x] = (98, 74, 52, 255)
    write_png(os.path.join(TEX, 'block', 'wet_mud.png'), 16, 16, px)

def tex_dried_mud():
    rng = random.Random(3000)
    px = grid(16, 16)
    noise_fill(rng, px, DRY)
    for _ in range(5):  # grietas: caminos aleatorios
        x, y = rng.randrange(16), rng.randrange(16)
        for _ in range(14):
            px[y % 16][x % 16] = CRACK
            x += rng.choice((-1, 0, 1)); y += rng.choice((-1, 0, 1))
    write_png(os.path.join(TEX, 'block', 'dried_mud.png'), 16, 16, px)

def tex_adobe_bricks():
    rng = random.Random(4000)
    px = grid(16, 16)
    for y in range(16):
        for x in range(16):
            row = y // 4
            mortar = (y % 4 == 3) or ((x + (4 if row % 2 else 0)) % 8 == 7)
            px[y][x] = vary(rng, MORTAR, 5) if mortar else vary(rng, rng.choice(BRICK), 6)
    write_png(os.path.join(TEX, 'block', 'adobe_bricks.png'), 16, 16, px)

def tex_mud_splat():
    rng = random.Random(5000)
    px = grid(16, 16)
    blob(rng, px, 8, 8, 5.5, MUD)
    for _ in range(10):  # salpicaduras sueltas
        a = rng.uniform(0, 6.283); r = rng.uniform(5.5, 7.5)
        x, y = int(8 + r * math.cos(a)), int(8 + r * math.sin(a))
        if 0 <= x < 16 and 0 <= y < 16:
            c = vary(rng, rng.choice(MUD), 6)
            px[y][x] = (c[0], c[1], c[2], 255)
    write_png(os.path.join(TEX, 'block', 'mud_splat.png'), 16, 16, px)

def tex_mud_ball():
    rng = random.Random(6000)
    px = grid(16, 16)
    blob(rng, px, 8, 9, 5.0, MUD)
    blob(rng, px, 6, 7, 2.0, [(96, 72, 50)])   # brillo
    blob(rng, px, 10, 11, 2.2, MUDDK)          # sombra
    write_png(os.path.join(TEX, 'item', 'mud_ball.png'), 16, 16, px)

def tex_adobe_brick():
    rng = random.Random(7000)
    px = grid(16, 16)
    for y in range(5, 11):
        for x in range(2, 14):
            c = vary(rng, rng.choice(BRICK), 6)
            if y == 5 or x == 2:
                c = vary(rng, (176, 136, 94), 5)
            if y == 10 or x == 13:
                c = vary(rng, (120, 90, 60), 5)
            px[y][x] = (c[0], c[1], c[2], 255)
    write_png(os.path.join(TEX, 'item', 'adobe_brick.png'), 16, 16, px)

def tex_effect_icon():
    rng = random.Random(8000)
    px = grid(18, 18)
    blob(rng, px, 9, 8, 5.2, MUD)
    for x, y in ((6, 13), (9, 15), (12, 13)):  # goteos
        blob(rng, px, x, y, 1.3, MUDDK)
    write_png(os.path.join(TEX, 'mob_effect', 'muddy.png'), 18, 18, px)

def tex_mud_stains():
    rng = random.Random(9000)
    px = grid(64, 64)
    # Manchas concentradas en piernas/botas y bajos del cuerpo (layout de skin 64x64)
    regions = [
        (0, 16, 16, 32, 14),    # pierna derecha
        (16, 48, 16, 32, 6),    # bajos del torso
        (16, 16, 40, 32, 10),   # torso completo (pocas)
        (40, 16, 56, 32, 8),    # brazo derecho (bajos)
        (16, 48, 32, 64, 14),   # pierna izquierda
        (32, 48, 48, 64, 8),    # brazo izquierdo
        (0, 48, 16, 64, 10),    # capa 2 pierna izq
        (48, 48, 64, 64, 8),    # capa 2 brazo izq
    ]
    for (x0, y0, x1, y1, n) in regions:
        for _ in range(n):
            cx, cy = rng.uniform(x0 + 1, x1 - 1), rng.uniform(y0 + 1, y1 - 1)
            r = rng.uniform(0.8, 2.4)
            for y in range(max(0, int(cy - r - 1)), min(64, int(cy + r + 2))):
                for x in range(max(0, int(cx - r - 1)), min(64, int(cx + r + 2))):
                    if x0 <= x < x1 and y0 <= y < y1 and math.hypot(x - cx, y - cy) + rng.uniform(-0.6, 0.6) <= r:
                        c = vary(rng, rng.choice(MUD), 8)
                        px[y][x] = (c[0], c[1], c[2], rng.randint(190, 245))
    write_png(os.path.join(TEX, 'entity', 'mud_stains.png'), 64, 64, px)

def tex_icon():
    rng = random.Random(10000)
    px = grid(128, 128)
    blob(rng, px, 64, 70, 46, MUD)
    blob(rng, px, 44, 52, 14, [(96, 72, 50)])
    blob(rng, px, 84, 86, 18, MUDDK)
    for _ in range(24):
        a = rng.uniform(0, 6.283); r = rng.uniform(47, 58)
        blob(rng, px, 64 + r * math.cos(a), 70 + r * math.sin(a), rng.uniform(1.5, 4), MUD)
    write_png(os.path.join(BASE, 'icon.png'), 128, 128, px)

if __name__ == '__main__':
    print('Generando texturas Mudcraft:')
    for s in (0, 1, 2):
        tex_muddy_dirt(s)
    tex_wet_mud(); tex_dried_mud(); tex_adobe_bricks(); tex_mud_splat()
    tex_mud_ball(); tex_adobe_brick(); tex_effect_icon(); tex_mud_stains(); tex_icon()
    print('Listo.')
