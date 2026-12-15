"""Generate the Lottie oscilloscope trace from Manim cubic splines (offline)."""
import json
from pathlib import Path

import numpy as np
from manim.utils.bezier import get_smooth_cubic_bezier_handle_points


def trace(second, third):
    # Two periods, with equal anchor positions across all keyframes.
    x = np.linspace(0, 4 * np.pi, 33)
    y = np.sin(x) + second * np.sin(2 * x) + third * np.sin(3 * x)
    pts = np.column_stack((2 + x * 44 / np.pi, 55 - 36 * y, np.zeros_like(x)))
    first, last = get_smooth_cubic_bezier_handle_points(pts)
    # Lottie stores handles relative to the corresponding vertex.
    return {
        "v": pts[:, :2].round(2).tolist(),
        "i": [[0, 0]] + (last - pts[1:])[:, :2].round(2).tolist(),
        "o": (first - pts[:-1])[:, :2].round(2).tolist() + [[0, 0]],
        "c": False,
    }


def fixed(value):
    return {"a": 0, "k": value}


frames = [
    {"t": t, "s": [trace(h2, h3)], "i": {"x": 0.68, "y": 1}, "o": {"x": 0.32, "y": 0}}
    for t, h2, h3 in [(0, .32, 0), (20, 0, 0), (45, -.39, .18),
                      (73, 0, .33), (105, .32, 0)]
]
layer = {
    "ty": 4, "ind": 1, "ip": 0, "op": 106, "st": 0, "sr": 1,
    "ks": {"p": fixed([0, 0]), "a": fixed([0, 0]), "r": fixed(0),
           "s": fixed([100, 100]), "o": fixed(100)},
    "shapes": [
        {"ty": "sh", "ks": {"a": 1, "k": frames}},
        {"ty": "st", "c": fixed([.60, 1, .74, 1]), "o": fixed(100),
         "w": fixed(3), "lc": 2, "lj": 2},
    ],
}
animation = {"v": "5.13.0", "fr": 36, "ip": 0, "op": 106, "w": 180, "h": 110,
             "assets": [], "layers": [layer]}
out = Path(__file__).resolve().parents[1] / "assets" / "scope.json"
out.write_text(json.dumps(animation, separators=(",", ":")) + "\n")
