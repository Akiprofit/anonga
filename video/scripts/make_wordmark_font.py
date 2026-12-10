"""Build the wordmark cut of Fraunces.

Fraunces' roman `g` is drawn with a detached swash descender: fine at 56 px in
the app header, obvious and broken-looking at 194 px in the film. This script
boils the two overlapping contours of the `g` into one, so the descender joins
the bowl, and writes the result as a small woff2 used only for the wordmark.

    python scripts/make_wordmark_font.py

Source: public/fonts/fraunces-600.woff2 (same file the app ships).
Output: public/fonts/fraunces-wordmark.woff2
"""

from __future__ import annotations

from pathlib import Path

import pathops
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public" / "fonts" / "fraunces-600.woff2"
OUTPUT = ROOT / "public" / "fonts" / "fraunces-wordmark.woff2"

GLYPH = "g"


class PathOpsPen:
    """Feed TrueType outlines into a pathops path."""

    def __init__(self, path: pathops.Path) -> None:
        self.path = path

    def moveTo(self, pt):  # noqa: N802 - pen protocol
        self.path.moveTo(pt[0], pt[1])

    def lineTo(self, pt):  # noqa: N802
        self.path.lineTo(pt[0], pt[1])

    def qCurveTo(self, *pts):  # noqa: N802
        # TrueType may imply on-curve midpoints between consecutive controls.
        stack = [p for p in pts[:-1] if p is not None]
        end = pts[-1]
        index = 0
        while index < len(stack):
            control = stack[index]
            if index + 1 < len(stack):
                following = stack[index + 1]
                mid = (
                    (control[0] + following[0]) / 2,
                    (control[1] + following[1]) / 2,
                )
                self.path.quadTo(control[0], control[1], mid[0], mid[1])
                index += 1
            else:
                self.path.quadTo(control[0], control[1], end[0], end[1])
                index += 1

    def curveTo(self, *pts):  # noqa: N802
        self.path.cubicTo(pts[0][0], pts[0][1], pts[1][0], pts[1][1], pts[2][0], pts[2][1])

    def closePath(self):  # noqa: N802
        self.path.close()

    def endPath(self):  # noqa: N802
        pass


def main() -> None:
    font = TTFont(SOURCE)
    glyphs = font.getGlyphSet()
    advance, _ = font["hmtx"][GLYPH]

    path = pathops.Path()
    path.fillType = pathops.FillType.WINDING
    glyphs[GLYPH].draw(PathOpsPen(path))
    path.simplify()
    path.fillType = pathops.FillType.WINDING

    pen = TTGlyphPen(glyphs)
    path.draw(pen)
    merged = pen.glyph()
    merged.recalcBounds(font["glyf"])

    font["glyf"][GLYPH] = merged
    font["hmtx"][GLYPH] = (advance, merged.xMin)
    font["head"].xMin = min(font["head"].xMin, merged.xMin)
    font["head"].yMin = min(font["head"].yMin, merged.yMin)
    font["maxp"].recalc(font)
    font["name"].setName("Fraunces Wordmark", 4, 3, 1, 0x409)

    font.flavor = "woff2"
    font.save(OUTPUT)
    print(f"Wrote {OUTPUT.relative_to(ROOT)} ({OUTPUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
