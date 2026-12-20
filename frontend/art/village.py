"""Draws public/village.svg and public/village-lights.svg, pixel by pixel.

Run from frontend/: python3 art/village.py
"""
import math
import random

random.seed(12)
W, H, SIZE = 480, 130, 4
grid = [[None] * W for _ in range(H)]
lights = {}

WHITE, SHADE, BLUE, INK = '#ffffff', '#c6dfee', '#9cc6df', '#10243a'
GLOW, AMBER, RED, DARK_RED = '#ffd66b', '#f0962e', '#d4213d', '#9c1029'
WOOD, DARK_WOOD = '#8a5634', '#5a3520'


def px(x, y, c, w=1, h=1):
    for j in range(int(y), int(y + h)):
        for i in range(int(x), int(x + w)):
            if 0 <= i < W and 0 <= j < H:
                grid[j][i] = c


def wave(x, *parts):
    return sum(a * math.sin(x / W * 2 * math.pi * f + p) for a, f, p in parts)


def mountains(peaks, body, dark, cap, cap_dark, snow):
    for x in range(W):
        height, peak, off = max((h - abs(x - c) * s, h, x - c) for c, h, s in peaks)
        top = int(74 - height + random.choice([0, 0, 1]))
        line = int(74 - peak * snow + random.choice([-1, 0, 0, 1, 2]))
        for y in range(top, 80):
            left = off < 0 or (off < 4 and y % 3 == 0)
            px(x, y, (cap if left else cap_dark) if y < line else (body if left else dark))


def pine(x, base, h, c='#2f7f5a', d='#1f5f42', snow=True):
    px(x, base - 2, DARK_WOOD, 1, 2)
    for i in range(h):
        tier = i % 5
        half = int(i / h * h * 0.36) + (tier > 2) - (tier == 0)
        y = base - 2 - h + i
        for k in range(-max(0, half), max(0, half) + 1):
            px(x + k, y, d if k > half * 0.35 else c)
        if snow and tier in (3, 4) and half > 0:
            px(x - half, y, WHITE, max(1, half // 2 + 1))


def window(x, y, w=3, h=4):
    px(x - 1, y - 1, DARK_WOOD, w + 2, h + 2)
    px(x, y, GLOW, w, h)
    px(x + w // 2, y, AMBER, 1, h)
    px(x - 1, y + h + 1, WHITE, w + 2)


def house(x, base, w, h, wall, trim, roof, chimney=True, door=True):
    px(x, base - h, wall, w, h)
    px(x + w - 3, base - h, trim, 3, h)
    for y in range(base - h + 2, base, 3):
        px(x, y, trim, w)
    half = w // 2 + 2
    rise = half * 2 // 3
    if chimney:
        px(x + w - 8, base - h - rise - 2, '#7d3a34', 4, rise)
        px(x + w - 9, base - h - rise - 3, WHITE, 6, 2)
    for i in range(rise):
        reach = int((i + 1) / rise * half)
        mid = x + w // 2
        px(mid - reach, base - h - rise + i, roof, reach * 2)
        px(mid - reach, base - h - rise + i, WHITE, max(2, reach * 2 - (i % 3) * 2 - 2 if i < rise * .65 else 3))
    for i in range(x - 2, x + w + 2):
        px(i, base - h, WHITE, 1, random.choice([1, 2, 2, 3]))
    if door:
        dx = x + w // 2 - 3
        px(dx - 1, base - 10, WHITE, 7, 10)
        px(dx, base - 9, RED, 5, 9)
        px(dx + 3, base - 5, GLOW)
        px(dx + 1, base - 8, '#2f8f5b', 3, 3)
        px(dx + 2, base - 7, RED)
        window(x + 3, base - 9)
        window(x + w - 7, base - 9)
    if h > 18:
        for wx in (x + 4, x + w // 2 - 1, x + w - 7):
            window(wx, base - h + 5)
    # Coloured bulbs along the eaves
    for n, i in enumerate(range(x - 1, x + w + 1, 3)):
        bulb(i, base - h + 3, n)


def bulb(x, y, n):
    colour = [RED, '#f7c948', '#2f8f5b', '#2a6f97'][n % 4]
    px(x, y, colour)
    if n % 2:
        lights[(x, y)] = '#fff3b8'


def person(x, base, coat, hat, skin='#eebb92', scarf=RED, child=False):
    y = base - (8 if child else 10)
    px(x + 1, y - 1, WHITE)
    px(x, y, hat, 3)
    px(x, y + 1, WHITE, 3)
    px(x, y + 2, skin, 3, 2)
    px(x + 2, y + 2, INK)
    px(x - 1, y + 4, scarf, 5)
    px(x - 1, y + 5, coat, 5, 1 if child else 3)
    px(x, base - 2, INK, 1, 2)
    px(x + 2, base - 2, INK, 1, 2)


def lamp(x, base):
    px(x, base - 17, INK, 1, 17)
    px(x - 1, base - 1, INK, 3)
    px(x - 1, base - 21, INK, 3)
    px(x - 1, base - 20, GLOW, 3, 3)
    px(x - 1, base - 22, WHITE, 3)
    lights[(x, base - 19)] = WHITE


def lantern_string(x1, y1, x2, y2, sag):
    for n, x in enumerate(range(x1, x2 + 1)):
        t = (x - x1) / (x2 - x1)
        y = y1 + (y2 - y1) * t + sag * 4 * t * (1 - t)
        px(x, y, INK)
        if n % 4 == 2:
            bulb(x, int(y) + 1, n // 4)


def stall(x, base, stripe):
    px(x, base - 7, WOOD, 18, 7)
    px(x, base - 5, DARK_WOOD, 18)
    px(x, base - 15, DARK_WOOD, 1, 8)
    px(x + 17, base - 15, DARK_WOOD, 1, 8)
    px(x + 1, base - 13, '#6b4128', 16, 6)
    for i in range(10):
        px(x - 1 + i * 2, base - 17, stripe if i % 2 else WHITE, 2, 4)
    px(x - 1, base - 18, WHITE, 20)
    for i, c in enumerate([RED, GLOW, '#2f8f5b', AMBER, '#2a6f97']):
        px(x + 2 + i * 3, base - 9, c, 2, 2)


def gift(x, base, c, ribbon):
    px(x, base - 4, c, 5, 4)
    px(x + 2, base - 4, ribbon, 1, 4)
    px(x + 1, base - 5, ribbon)
    px(x + 3, base - 5, ribbon)


def snowman(x, base):
    px(x, base - 5, WHITE, 7, 5)
    px(x + 5, base - 4, SHADE, 2, 4)
    px(x + 1, base - 9, WHITE, 5, 4)
    px(x + 2, base - 12, WHITE, 4, 3)
    px(x + 3, base - 11, INK)
    px(x + 5, base - 10, AMBER, 2)
    px(x + 1, base - 9, '#2f8f5b', 5)
    px(x + 3, base - 6, INK)
    px(x + 1, base - 13, INK, 6)
    px(x + 2, base - 16, INK, 4, 3)
    px(x - 2, base - 8, DARK_WOOD, 3)


def deer(x, base):
    px(x, base - 7, WOOD, 8, 3)
    for i in (0, 2, 5, 7):
        px(x + i, base - 4, DARK_WOOD, 1, 4)
    px(x + 7, base - 10, WOOD, 2, 4)
    px(x + 8, base - 11, WOOD, 3, 2)
    px(x + 7, base - 14, DARK_WOOD, 1, 3)
    px(x + 10, base - 14, DARK_WOOD, 1, 3)
    px(x + 6, base - 13, DARK_WOOD)
    px(x + 11, base - 13, DARK_WOOD)
    px(x, base - 8, WHITE)


# Far to near
mountains([(20, 48, .9), (95, 62, .95), (170, 44, .8), (238, 58, .9), (318, 68, 1), (400, 50, .85), (465, 60, .95)],
          '#b3cde0', '#a3c1d7', '#f5fafd', '#dcebf4', .62)
mountains([(55, 32, .7), (135, 38, .75), (205, 28, .6), (285, 36, .7), (365, 34, .7), (440, 38, .75)],
          '#8db3cb', '#7da5c0', '#e6f2f9', '#c9dfec', .75)
for x in range(0, W, 3):
    pine(x + random.randint(0, 2), 80 + int(wave(x, (2, 3, 1))), random.randint(9, 16), '#68979c', '#598a91', random.random() < .4)
for x in range(W):
    top = int(77 + wave(x, (3, 2, .4), (1.5, 5, 2)))
    px(x, top, WHITE, 1, 2)
    px(x, top + 2, '#d3e6f1', 1, H - top)
for x in (4, 16, 31, 70, 82, 141, 183, 265, 303, 362, 412, 425, 447, 461, 474):
    pine(x, 84 + random.randint(0, 3), random.randint(17, 25), '#3f8a6b', '#2c6d55')

# Clock tower
px(330, 45, '#b9624f', 15, 46)
for y in range(47, 91, 3):
    px(330, y, '#a4523f', 15)
px(342, 45, '#97493a', 3, 46)
for i in range(13):
    px(337 - i * 9 // 13, 32 + i, RED, 2 + i * 9 // 13 * 2)
    px(337 - i * 9 // 13, 32 + i, WHITE, 2 + i // 3)
px(337, 28, GLOW, 2, 4)
px(328, 45, WHITE, 19, 2)
px(333, 49, INK, 9, 9)
px(334, 50, '#fff6d8', 7, 7)
px(337, 51, INK, 1, 3)
px(337, 53, INK, 3)
window(336, 65)
px(334, 80, DARK_WOOD, 7, 11)

house(40, 92, 30, 14, '#7a4b2e', '#694026', '#5a3520')
house(98, 92, 28, 20, '#e8c9a0', '#d9b588', DARK_RED)
house(150, 91, 30, 14, '#b44a3c', '#a03e33', '#4b5d73')
house(188, 90, 26, 22, '#9fc3cf', '#8bb2c0', DARK_RED)
house(270, 90, 28, 22, '#e3b04f', '#d09c3f', '#4b5d73')
house(301, 91, 25, 14, '#6f9a80', '#5f8a70', DARK_RED)
house(368, 92, 32, 20, '#c9705c', '#b85f4d', '#4b5d73')
house(430, 92, 28, 14, '#e8dcc6', '#d8c9ae', DARK_RED)

# The town tree
for i in range(48):
    tier = i % 8
    half = int(i * .3) + tier // 3
    for k in range(-half, half + 1):
        px(241 + k, 42 + i, '#1c6640' if k > half * .4 else '#2f8f5b')
    if tier == 7:
        for n, k in enumerate(range(-half, half + 1, 3)):
            bulb(241 + k, 42 + i - (n % 2), n + i // 8)
    if tier == 5 and half > 2:
        px(241 - half, 42 + i, WHITE, half // 2 + 2)
px(239, 90, DARK_WOOD, 5, 5)
px(241, 35, GLOW, 1, 7)
px(238, 38, GLOW, 7)
px(239, 37, GLOW, 5, 3)
lights[(241, 38)] = WHITE
lantern_string(214, 70, 240, 52, 5)
lantern_string(243, 52, 270, 70, 5)
lantern_string(126, 73, 152, 78, 4)
lantern_string(400, 74, 430, 79, 4)

# Street, then the frozen river
for x in range(W):
    top = int(91 + wave(x, (1, 4, 1)))
    for y in range(top, 104):
        if grid[y][x] in ('#d3e6f1', None):
            px(x, y, '#e6f2f9')
    if random.random() < .12:
        px(x, random.randint(95, 101), SHADE, 2)
stall(212, 98, RED)
stall(254, 98, '#2f8f5b')
for x in (90, 138, 183, 303, 356, 410):
    lamp(x, 98)
for x, c, r in ((232, RED, WHITE), (238, '#2a6f97', GLOW), (245, '#2f8f5b', RED)):
    gift(x, 98, c, r)
for x, coat, hat, skin, child in (
    (76, '#2a6f97', RED, '#eebb92', False), (83, RED, '#2f8f5b', '#9a6240', True),
    (130, '#7d5ba6', '#f7c948', '#c98a5e', False), (166, RED, '#2a6f97', '#eebb92', False),
    (173, '#2f8f5b', RED, '#eebb92', True), (206, INK, RED, '#9a6240', False),
    (250, '#f08a24', '#2a6f97', '#c98a5e', True), (276, '#2a6f97', RED, '#eebb92', False),
    (289, RED, WHITE, '#9a6240', False), (295, '#7d5ba6', '#f7c948', '#eebb92', True),
    (350, '#2f8f5b', RED, '#c98a5e', False), (404, RED, INK, '#eebb92', False)):
    person(x, 101, coat, hat, skin, child=child)

for x in range(W):
    top = int(105 + wave(x, (1.6, 3, 0), (.8, 7, 1)))
    low = int(117 + wave(x, (1.6, 2, 2), (.8, 6, 0)))
    px(x, top - 1, WHITE, 1, 2)
    px(x, top + 1, '#8fbdd8', 1, 1)
    px(x, top + 2, '#a9d0e6', 1, low - top)
    px(x, low, WHITE, 1, 2)
    px(x, low + 2, '#dbeaf4', 1, H - low)
for _ in range(60):
    px(random.randint(0, W), random.randint(109, 114), random.choice(['#cfe8f5', '#e8f6fd']), random.randint(3, 10))

# Stone bridge
for x in range(308, 347):
    rise = int(7 * math.sin((x - 308) / 38 * math.pi))
    px(x, 104 - rise, '#8c99a8', 1, 5)
    px(x, 100 - rise, '#a8b4c0', 1, 4)
    px(x, 99 - rise, WHITE)
    if x % 6 == 0:
        px(x, 101 - rise, '#75828f', 1, 6)
for x in list(range(308, 315)) + list(range(340, 347)):
    px(x, 104, '#8c99a8', 1, 13)

# Foreground
for x in range(104, 160):
    px(x, 122, WOOD)
    px(x, 125, WOOD)
    if x % 7 == 0:
        px(x, 119, DARK_WOOD, 2, 9)
        px(x, 118, WHITE, 2)
snowman(270, 127)
person(281, 128, RED, '#2f8f5b', '#9a6240', GLOW, child=True)
person(262, 128, '#2a6f97', '#f7c948', '#eebb92', RED, child=True)
deer(186, 127)
deer(202, 128)
for x, b, h in ((12, 128, 34), (36, 127, 26), (60, 129, 38), (88, 128, 24), (366, 128, 28), (392, 129, 37), (424, 127, 27), (446, 129, 35), (470, 128, 26)):
    pine(x, b, h)


def runs(cells):
    """Joins neighbouring pixels of one colour into horizontal strips, one path per colour."""
    paths = {}
    for y, row in enumerate(cells):
        x = 0
        while x < W:
            c, start = row[x], x
            while x < W and row[x] == c:
                x += 1
            if c:
                paths.setdefault(c, []).append(f'M{start} {y}h{x - start}v1H{start}z')
    return ''.join(f'<path fill="{c}" d="{"".join(d)}"/>' for c, d in paths.items())


def save(name, cells):
    with open(f'public/{name}.svg', 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W * SIZE}" height="{H * SIZE}" viewBox="0 0 {W} {H}" '
                f'shape-rendering="crispEdges">{runs(cells)}</svg>\n')


save('village', grid)
glow = [[None] * W for _ in range(H)]
for (x, y), c in lights.items():
    if 0 <= x < W and 0 <= y < H:
        glow[y][x] = c
save('village-lights', glow)
