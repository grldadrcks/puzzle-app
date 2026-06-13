"""
Puzzle Games icon generator.
Design: 4×4 grid of rounded colored tiles on a dark background, bottom-right
tile missing — a nod to the classic 15-puzzle. Colors flow purple→blue→green→
orange→rose across the grid.
"""

from PIL import Image, ImageDraw, ImageFilter
import os, math

BASE = os.path.dirname(os.path.abspath(__file__))
RES  = os.path.join(BASE, "android", "app", "src", "main", "res")

# ── Palette ───────────────────────────────────────────────────────────────────
# 4×4 grid of (R,G,B) colors; None = empty / missing tile
COLORS = [
    [(139, 92, 246), (124, 58, 237), (109, 40, 217), (99,  102, 241)],
    [( 59,130, 246), (  6,182, 212), ( 14,165, 233), ( 56, 189, 248)],
    [( 16,185, 129), ( 34,197,  94), (245,158,  11), (249,115,  22)],
    [(239, 68,  68), (236, 72, 153), (244, 63,  94), None           ],
]

BG_COLOR = (15, 15, 26)   # #0f0f1a

# ── Drawing helpers ───────────────────────────────────────────────────────────

def hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def lighten(rgb, amount=60):
    return tuple(min(255, c + amount) for c in rgb)

def darken(rgb, amount=40):
    return tuple(max(0, c - amount) for c in rgb)

def draw_tile(draw, x0, y0, x1, y1, color, radius):
    """Draw a rounded tile with a subtle top-edge highlight."""
    # Main body
    draw.rounded_rectangle([x0, y0, x1, y1], radius=radius, fill=color)
    # Top highlight strip (gives slight 3-D lift)
    hi = lighten(color, 55)
    strip_h = max(3, (y1 - y0) // 10)
    inner_r = max(1, radius - 2)
    draw.rounded_rectangle(
        [x0 + 2, y0 + 2, x1 - 2, y0 + strip_h + radius],
        radius=inner_r,
        fill=hi
    )
    # Re-draw main body below the highlight to clean up overlap
    draw.rounded_rectangle(
        [x0, y0 + strip_h, x1, y1],
        radius=radius,
        fill=color
    )
    # Bottom shadow strip
    sh = darken(color, 35)
    draw.rounded_rectangle(
        [x0, y1 - strip_h - radius, x1, y1],
        radius=inner_r,
        fill=sh
    )

def make_icon(canvas_size, padding_frac=0.12):
    img  = Image.new("RGBA", (canvas_size, canvas_size), (*BG_COLOR, 255))
    draw = ImageDraw.Draw(img)

    pad   = int(canvas_size * padding_frac)
    inner = canvas_size - 2 * pad

    n_cols, n_rows = 4, 4
    gap    = max(2, int(inner * 0.03))
    tile_w = (inner - gap * (n_cols - 1)) // n_cols
    tile_h = (inner - gap * (n_rows - 1)) // n_rows
    radius = max(4, tile_w // 7)

    # Center the grid
    grid_w = n_cols * tile_w + (n_cols - 1) * gap
    grid_h = n_rows * tile_h + (n_rows - 1) * gap
    ox     = (canvas_size - grid_w) // 2
    oy     = (canvas_size - grid_h) // 2

    for r, row in enumerate(COLORS):
        for c, color in enumerate(row):
            if color is None:
                continue
            x0 = ox + c * (tile_w + gap)
            y0 = oy + r * (tile_h + gap)
            x1 = x0 + tile_w
            y1 = y0 + tile_h
            draw_tile(draw, x0, y0, x1, y1, color, radius)

    # Subtle vignette: darken corners slightly
    vignette = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    vd = ImageDraw.Draw(vignette)
    margin = int(canvas_size * 0.18)
    vd.ellipse(
        [-margin, -margin, canvas_size + margin, canvas_size + margin],
        fill=(0, 0, 0, 0)
    )
    img = Image.alpha_composite(img, vignette)
    return img

def make_foreground(canvas_size):
    """Adaptive icon foreground — transparent bg, artwork pushed inward for safe zone."""
    img  = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Fill background circle for the adaptive icon layer
    margin = int(canvas_size * 0.02)
    draw.ellipse(
        [margin, margin, canvas_size - margin, canvas_size - margin],
        fill=(*BG_COLOR, 255)
    )

    # Draw tiles with extra padding for safe zone (72/108 = 0.667 of canvas)
    pad_frac = 0.20
    pad      = int(canvas_size * pad_frac)
    inner    = canvas_size - 2 * pad
    n        = 4
    gap      = max(2, int(inner * 0.03))
    tile_w   = (inner - gap * (n - 1)) // n
    tile_h   = tile_w
    radius   = max(3, tile_w // 7)
    grid_w   = n * tile_w + (n - 1) * gap
    grid_h   = n * tile_h + (n - 1) * gap
    ox       = (canvas_size - grid_w) // 2
    oy       = (canvas_size - grid_h) // 2

    for r, row in enumerate(COLORS):
        for c, color in enumerate(row):
            if color is None:
                continue
            x0 = ox + c * (tile_w + gap)
            y0 = oy + r * (tile_h + gap)
            draw_tile(ImageDraw.Draw(img), x0, y0, x0 + tile_w, y0 + tile_h, color, radius)

    return img

# ── Sizes ─────────────────────────────────────────────────────────────────────

FLAT_SIZES = {
    "mipmap-mdpi":    48,
    "mipmap-hdpi":    72,
    "mipmap-xhdpi":   96,
    "mipmap-xxhdpi":  144,
    "mipmap-xxxhdpi": 192,
}

FOREGROUND_SIZES = {
    "mipmap-mdpi":    108,
    "mipmap-hdpi":    162,
    "mipmap-xhdpi":   216,
    "mipmap-xxhdpi":  324,
    "mipmap-xxxhdpi": 432,
}

def save(img, folder, filename):
    path = os.path.join(RES, folder, filename)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path, "PNG")
    print(f"  {os.path.relpath(path, BASE)}")

# ── Generate ──────────────────────────────────────────────────────────────────

print("Generating Puzzle Games icons...")

for folder, size in FLAT_SIZES.items():
    icon = make_icon(size)
    # For very small sizes, skip the highlight pass (too noisy)
    save(icon, folder, "ic_launcher.png")
    save(icon, folder, "ic_launcher_round.png")

for folder, size in FOREGROUND_SIZES.items():
    fg = make_foreground(size)
    save(fg, folder, "ic_launcher_foreground.png")

# Also export a high-res preview
preview = make_icon(1024)
preview_path = os.path.join(BASE, "icon_preview.png")
preview.save(preview_path)
print(f"\nPreview: {os.path.relpath(preview_path, BASE)}")
print("Done.")
