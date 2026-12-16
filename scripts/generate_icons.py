import math
import os
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ANDROID_RES_DIR = os.path.join(ROOT, "android-app", "app", "src", "main", "res")
WEB_ASSETS_DIR = os.path.join(ROOT, "assets")


def write_png(path, width, height, pixels):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = bytearray()
    for y in range(height):
        raw.append(0)  # filter type 0
        row = pixels[y]
        for r, g, b, a in row:
            raw.extend((r, g, b, a))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(bytes(raw), 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def render_icon(size, shape="rounded"):
    """shape: 'rounded' | 'circle' | 'square' (solid opaque for iOS Apple Touch & PWA maskable)"""
    pixels = []
    cx = size / 2.0
    cy = size / 2.0
    radius = size * 0.48
    corner_r = size * 0.22

    for y in range(size):
        row = []
        ny = (y + 0.5) / size
        for x in range(size):
            nx = (x + 0.5) / size

            if shape != "square":
                dx = abs(x + 0.5 - cx)
                dy = abs(y + 0.5 - cy)
                if shape == "circle":
                    if math.hypot(dx, dy) > radius:
                        row.append((0, 0, 0, 0))
                        continue
                else:
                    half = size * 0.47
                    if dx > half or dy > half:
                        row.append((0, 0, 0, 0))
                        continue
                    if dx > half - corner_r and dy > half - corner_r:
                        if math.hypot(dx - (half - corner_r), dy - (half - corner_r)) > corner_r:
                            row.append((0, 0, 0, 0))
                            continue

            # Rich Haram Midnight Navy background with subtle diamond accent
            r, g, b, a = 19, 40, 68, 255
            if abs(nx - 0.5) + abs(ny - 0.5) < 0.40:
                r, g, b = 30, 58, 95

            # Kiswah champagne gold halo ring (sized safely inside maskable safe-zone)
            ring_d = abs(math.hypot(nx - 0.5, ny - 0.5) - 0.34)
            if ring_d < 0.011:
                r, g, b = 223, 192, 125

            # Kaaba silhouette
            if 0.30 <= nx <= 0.70 and 0.36 <= ny <= 0.73:
                if nx < 0.324 or nx > 0.676 or ny < 0.384 or ny > 0.706:
                    r, g, b = 240, 207, 130
                else:
                    r, g, b = 17, 25, 23
                    if 0.445 <= ny <= 0.50:
                        r, g, b = 223, 186, 99
                    if 0.53 <= nx <= 0.625 and 0.56 <= ny <= 0.695:
                        r, g, b = 240, 207, 130

            # Small gold star above Kaaba
            star_dx = abs(nx - 0.5)
            star_dy = abs(ny - 0.27)
            if (star_dx + star_dy < 0.044) and (star_dx < 0.018 or star_dy < 0.018 or star_dx + star_dy < 0.030):
                r, g, b = 244, 215, 139

            row.append((r, g, b, a))
        pixels.append(row)
    return pixels


def main():
    # Android legacy fallback mipmaps
    for folder, sz in (("mipmap-xhdpi", 96), ("mipmap-xxhdpi", 144), ("mipmap-xxxhdpi", 192)):
        write_png(os.path.join(ANDROID_RES_DIR, folder, "ic_launcher.png"), sz, sz, render_icon(sz, shape="rounded"))
        write_png(os.path.join(ANDROID_RES_DIR, folder, "ic_launcher_round.png"), sz, sz, render_icon(sz, shape="circle"))

    # PWA + iOS Home Screen icons (solid opaque square so iOS squircle & Android maskable look pristine)
    write_png(os.path.join(WEB_ASSETS_DIR, "apple-touch-icon.png"), 180, 180, render_icon(180, shape="square"))
    write_png(os.path.join(WEB_ASSETS_DIR, "icon-192.png"), 192, 192, render_icon(192, shape="square"))
    write_png(os.path.join(WEB_ASSETS_DIR, "icon-512.png"), 512, 512, render_icon(512, shape="square"))
    write_png(os.path.join(WEB_ASSETS_DIR, "favicon.png"), 64, 64, render_icon(64, shape="rounded"))
    print("Generated Android, iOS Apple Touch, and PWA icons.")


if __name__ == "__main__":
    main()
