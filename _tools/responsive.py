"""Build optional non-hero WebP derivatives from original JPEGs.

Requires Pillow (pip install pillow). Originals remain untouched.
Run from any directory: python _tools/responsive.py
"""
from pathlib import Path
from PIL import Image

ASSETS = Path(__file__).resolve().parents[1] / "assets"
SOURCES = {
    "scene-dawn": (800, 1344),
    "scene-twilight": (800, 1344),
    "scene-midnight": (800, 1344),
    "gallery-pastel-cloud": (1600,),
    "gallery-neon-drive": (1600,),
    "hero-banner": (1600,),
    "vinyl-studio": (1024,),
}


def main():
    output = ASSETS / "responsive"
    output.mkdir(exist_ok=True)
    for name, widths in SOURCES.items():
        source = ASSETS / f"{name}.jpg"
        with Image.open(source) as original:
            image = original.convert("RGB")
        for width in widths:
            if width > image.width:
                raise ValueError(f"{source.name} is narrower than {width}px; adjust SOURCES")
            height = round(image.height * width / image.width)
            resized = image.resize((width, height), Image.Resampling.LANCZOS) if width != image.width else image
            target = output / f"{name}-{width}.webp"
            resized.save(target, "WEBP", quality=91, method=6)
            reduction = 100 * (1 - target.stat().st_size / source.stat().st_size)
            print(f"{target.name}: {target.stat().st_size:,} B ({reduction:.0f}% smaller than original JPEG)")


if __name__ == "__main__":
    main()
