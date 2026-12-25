"""Calculate the sea lanes drawn on the globe (D-144): the shortest way by water between large ports, through the straits.

    python scripts/sea_lanes.py            # writes frontend/src/world/lanes.json

The lanes are our own calculation on the app's own world map (Natural Earth, public domain). They are not measured traffic
and not for navigation. Straits and canals narrower than the grid are opened by hand (PASSES).
"""
import heapq
import json
import math
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
STEP = 0.25  # degrees per cell
W, H = int(360 / STEP), int(180 / STEP)

PORTS = {
    "Rotterdam": (3.6, 52.0), "New York": (-73.6, 40.3), "Houston": (-94.4, 29.1), "Los Angeles": (-118.9, 33.1),
    "Shanghai": (122.8, 31.0), "Singapore": (104.2, 1.25), "Tokyo": (140.0, 34.7), "The Gulf": (50.8, 27.0),
    "Santos": (-46.0, -24.3), "Port Hedland": (118.4, -19.6), "Qingdao": (121.0, 35.7), "Primorsk": (28.4, 60.1),
    "Novorossiysk": (37.6, 44.5), "Augusta": (15.6, 37.2), "Bonny": (7.0, 3.9), "Suez": (32.55, 29.7), "Panama": (-79.4, 8.6),
    "Cape": (18.4, -35.6), "Channel": (-5.8, 48.9),  # not ports, only places to pass
}
# Water narrower than a cell of the grid: lines along which ships may pass.
PASSES = [
    [(32.33, 31.6), (32.33, 30.6), (32.55, 30.0), (32.55, 29.5)],                      # Suez Canal
    [(-79.95, 9.6), (-79.9, 9.3), (-79.55, 8.95), (-79.4, 8.5)],                       # Panama Canal
    [(25.6, 39.9), (26.2, 40.05), (26.7, 40.4), (27.6, 40.7), (28.9, 40.9), (29.05, 41.1), (29.2, 41.4)],  # Dardanelles, Bosporus
    [(10.9, 57.6), (11.5, 56.9), (12.4, 56.2), (12.7, 55.9), (12.75, 55.5), (12.9, 55.2), (13.6, 54.9)],   # Oresund
    [(-6.2, 35.92), (-5.4, 35.98), (-4.6, 36.05)],                                     # Gibraltar
    [(43.0, 13.2), (43.35, 12.6), (43.8, 12.2)],                                       # Bab el-Mandeb
    [(55.6, 25.9), (56.4, 26.5), (56.9, 26.1), (57.2, 25.2)],                          # Hormuz
    [(97.0, 5.9), (99.6, 3.6), (101.0, 2.6), (102.6, 1.6), (103.5, 1.17), (104.3, 1.25), (105.2, 1.6)],    # Malacca and Singapore
    [(1.0, 50.7), (1.5, 51.05), (2.3, 51.6)],                                          # Dover
    [(115.7, -9.2), (115.75, -8.5), (115.9, -7.9)],                                    # Lombok
]
# name, ports in order
LANES = [
    ("Asia to Europe through Suez", ["Shanghai", "Singapore", "Suez", "Rotterdam"]),
    ("Asia to Europe around Africa", ["Singapore", "Cape", "Rotterdam"]),
    ("Oil from the Gulf to Asia", ["The Gulf", "Singapore"]),
    ("Oil from the Gulf to Suez", ["The Gulf", "Suez"]),
    ("Across the Pacific", ["Shanghai", "Los Angeles"]),
    ("Asia to the US East Coast through Panama", ["Tokyo", "Panama", "New York"]),
    ("Across the North Atlantic", ["Rotterdam", "Channel", "New York"]),
    ("US Gulf Coast to Europe", ["Houston", "Channel", "Rotterdam"]),
    ("US Gulf Coast to Panama", ["Houston", "Panama"]),
    ("Brazil to China", ["Santos", "Cape", "Singapore"]),
    ("Iron ore from Australia to China", ["Port Hedland", "Qingdao"]),
    ("Baltic Sea to the North Sea", ["Primorsk", "Rotterdam"]),
    ("Black Sea to the Mediterranean", ["Novorossiysk", "Augusta"]),
    ("West Africa to Europe", ["Bonny", "Rotterdam"]),
    ("Singapore to Japan", ["Singapore", "Tokyo"]),
]


def land() -> np.ndarray:
    """Which cells of the grid are land (even-odd rule along each row)."""
    world = json.loads((ROOT / "frontend/src/news/world.json").read_text(encoding="utf-8"))
    out = np.zeros((H, W), bool)
    lats = 90 - (np.arange(H) + 0.5) * STEP
    lons = -180 + (np.arange(W) + 0.5) * STEP
    for country in world["countries"]:
        inside = np.zeros((H, W), bool)
        for ring in country["rings"]:
            p = np.array(ring, float).reshape(-1, 2) / 100
            a, b = p, np.roll(p, -1, axis=0)
            for y in np.nonzero((lats > p[:, 1].min()) & (lats < p[:, 1].max()))[0]:
                lat = lats[y]
                cross = (a[:, 1] > lat) != (b[:, 1] > lat)
                for x in a[cross, 0] + (lat - a[cross, 1]) / (b[cross, 1] - a[cross, 1]) * (b[cross, 0] - a[cross, 0]):
                    # Shapes that cross the date line go past 180 degrees: count them on the other side as well.
                    for shift in (-360, 0, 360):
                        inside[y] ^= lons > x + shift
        out |= inside
    return out


def cell(lon: float, lat: float) -> tuple[int, int]:
    return min(H - 1, max(0, int((90 - lat) / STEP))), int(((lon + 180) % 360) / STEP) % W


def middle(y: int, x: int) -> tuple[float, float]:
    return -180 + (x + 0.5) * STEP, 90 - (y + 0.5) * STEP


def distance(a: tuple[float, float], b: tuple[float, float]) -> float:
    """Degrees along the great circle."""
    p, q = math.radians(a[1]), math.radians(b[1])
    d = math.sin((q - p) / 2) ** 2 + math.cos(p) * math.cos(q) * math.sin(math.radians(b[0] - a[0]) / 2) ** 2
    return math.degrees(2 * math.asin(min(1.0, math.sqrt(d))))


def between(a: tuple[float, float], b: tuple[float, float], step: float) -> list[tuple[float, float]]:
    """Points along the great circle from a to b, about `step` degrees apart, without a itself."""
    d = distance(a, b)
    n = max(1, math.ceil(d / step))
    if d < 1e-6:
        return [b]
    def vec(p):
        la, lo = math.radians(p[1]), math.radians(p[0])
        return np.array([math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)])
    u, v, w = vec(a), vec(b), math.radians(d)
    out = []
    for i in range(1, n + 1):
        t = i / n
        r = (math.sin((1 - t) * w) * u + math.sin(t * w) * v) / math.sin(w)
        out.append((math.degrees(math.atan2(r[1], r[0])), math.degrees(math.asin(max(-1, min(1, r[2]))))))
    return out


def route(cost: np.ndarray, start: tuple[float, float], goal: tuple[float, float]) -> list[tuple[int, int]]:
    s, g = cell(*start), cell(*goal)
    aim = middle(*g)
    best, came, heap = {s: 0.0}, {}, [(0.0, s)]
    done = set()
    while heap:
        _, at = heapq.heappop(heap)
        if at == g:
            path = [at]
            while at in came:
                at = came[at]
                path.append(at)
            return path[::-1]
        if at in done:
            continue
        done.add(at)
        here = middle(*at)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1):
                if not (dy or dx) or not 0 <= at[0] + dy < H:
                    continue
                nxt = (at[0] + dy, (at[1] + dx) % W)
                if not math.isfinite(cost[nxt]) or nxt in done:
                    continue
                there = middle(*nxt)
                total = best[at] + distance(here, there) * cost[nxt]
                if total < best.get(nxt, 1e9):
                    best[nxt], came[nxt] = total, at
                    heapq.heappush(heap, (total + distance(there, aim), nxt))
    raise SystemExit(f"no way by water from {start} to {goal}")


def pull(path: list[tuple[int, int]], cost: np.ndarray) -> list[tuple[float, float]]:
    """Straighten the staircase of the grid: from each point go straight to the farthest one that is reached over open water."""
    points = [middle(*c) for c in path]
    out, i = [points[0]], 0
    def open_water(a, b, limit):
        return all(cost[cell(*p)] <= limit for p in between(a, b, STEP / 2))
    while i < len(points) - 1:
        j = i + 1
        step = 512
        while step:
            k = min(len(points) - 1, j + step)
            if k > j and open_water(points[i], points[k], max(1.2, float(cost[path[i]]), float(cost[path[k]]))):
                j = k
            else:
                step //= 2
        out.append(points[j])
        i = j
    return out


def costs() -> np.ndarray:
    """What a degree of sailing costs in each cell: endless on land, more near the coast."""
    dry = land()
    # The coast costs more, so that lanes keep a little distance where there is room.
    near = np.zeros((H, W))
    for r, extra in ((1, 1.6), (2, 0.6), (3, 0.2)):
        wide = np.zeros_like(dry)
        for dy in range(-r, r + 1):
            for dx in range(-r, r + 1):
                moved = np.roll(dry, dx, axis=1)
                if dy:
                    moved = np.roll(moved, dy, axis=0)
                wide |= moved
        near = np.where(wide & (near == 0), extra, near)
    cost = np.where(dry, np.inf, 1 + near)
    for line in PASSES:
        for a, b in zip(line, line[1:]):
            for p in [a, *between(a, b, STEP / 4)]:
                y, x = cell(*p)
                if not cost[y, x] < 3:
                    cost[y, x] = 1.9
    return cost


def leg(ends: tuple[str, str]) -> list[tuple[float, float]]:
    cost = costs()
    return pull(route(cost, PORTS[ends[0]], PORTS[ends[1]]), cost)


def main() -> int:
    legs = sorted({(a, b) for _, ports in LANES for a, b in zip(ports, ports[1:])})
    with ProcessPoolExecutor(4) as pool:
        ways = dict(zip(legs, pool.map(leg, legs)))
    lanes = []
    for name, ports in LANES:
        points, length = [], 0.0
        for a, b in zip(ports, ports[1:]):
            bent = ways[(a, b)]
            points += [] if points else [bent[0]]
            for p, q in zip(bent, bent[1:]):
                points += between(p, q, 1.5)
                length += distance(p, q)
        lanes.append({"name": name, "km": round(length * 111.195, -1), "points": [round(v * 100) for p in points for v in p]})
        print(f"{name}: {len(points)} points, about {length * 111.195:,.0f} km ({length * 60:,.0f} nautical miles)")
    target = ROOT / "frontend/src/world/lanes.json"
    note = "Own calculation: the shortest way by water between large ports on the Natural Earth map. Not measured traffic, not for navigation. scripts/sea_lanes.py"
    target.write_text(json.dumps({"note": note, "lanes": lanes}, separators=(",", ":")) + "\n", encoding="utf-8", newline="\n")
    print(f"{target.stat().st_size:,} bytes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
