# Where "inside the place" ends, for every column count (owner, 7 Dec 2026: "Why would you be measuring from a Center point instead of a boundary?").
# Order: the place's region or coast outline (scripts/data/region-outlines.json, gateway towns already added per the folk boundary),
# then its national-park outline (scripts/data/park-outlines.json, with its gateway towns), then a whole country, island or state outline
# you supply (WHOLE_OUTLINES=<json {key: wkt}>, from Natural Earth). A circle is allowed only for a city (35 km) or a place listed with a
# reason under "_circles" in scripts/data/region-outlines-spec.json. Anything else raises: draw an outline first, never fall back to a circle.
# Keys are place keys (p0023), as written by dump-places-geo.ts. Set PLACES_DIR to that folder; PYTHONPATH to a folder with numpy and shapely.
import json, math, os
import numpy as np
from shapely import wkt as W
from shapely.geometry import Point, Polygon
from shapely.ops import unary_union

ROOT = os.environ.get('REPO_ROOT') or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../..'))
D = os.environ.get('PLACES_DIR', '.')
P = json.load(open(os.path.join(D, 'places.json')))['places']
PL = json.load(open(os.path.join(D, 'lat.json')))
REGION = json.load(open(os.path.join(ROOT, 'scripts/data/region-outlines.json')))
PARK = json.load(open(os.path.join(ROOT, 'scripts/data/park-outlines.json')))
SPEC = json.load(open(os.path.join(ROOT, 'scripts/data/region-outlines-spec.json')))
WHOLE = json.load(open(os.environ['WHOLE_OUTLINES'])) if os.environ.get('WHOLE_OUTLINES') else {}
CITY_KM = 35
# Places that keep circles, by place key, with the reason (two-city places get a circle round each named city). Keyed by key since 10 Dec 2026.
CIRCLES = SPEC.get('_circles', {})
TWO_CITY = {'tokyo-and-kyoto': [(35.68, 139.77), (35.01, 135.77)], 'charleston-and-savannah': [(32.78, -79.93), (32.08, -81.09)],
            'douro-valley-and-porto': [(41.15, -7.8), (41.15, -8.61)]}


def circle(la, lo, km, n=96):
    pts = []
    for i in range(n):
        b = 2 * math.pi * i / n; d = km / 6371.0; la1 = math.radians(la); lo1 = math.radians(lo)
        la2 = math.asin(math.sin(la1) * math.cos(d) + math.cos(la1) * math.sin(d) * math.cos(b))
        lo2 = lo1 + math.atan2(math.sin(b) * math.sin(d) * math.cos(la1), math.cos(d) - math.sin(la1) * math.sin(la2))
        pts.append((math.degrees(lo2), math.degrees(la2)))
    return Polygon(pts)


def place_area(pid, slug=None):
    """The place's area as a shapely geometry, and how it was drawn."""
    if pid in REGION: return W.loads(REGION[pid]['wkt']), 'outline'
    if pid in PARK: return W.loads(PARK[pid]['wkt']), 'park outline'
    if pid in WHOLE: return W.loads(WHOLE[pid]), 'whole outline'
    if slug in TWO_CITY: return unary_union([circle(la, lo, CITY_KM) for la, lo in TWO_CITY[slug]]), 'circle round each city'
    if P[pid]['pt'] == 'city' or pid in CIRCLES:
        return circle(PL[pid]['lat'], PL[pid]['lon'], CITY_KM), 'circle (' + (CIRCLES.get(pid) or 'city') + ')'
    raise ValueError(f"{P[pid]['name']}: no outline. Draw one (region-outlines-spec.json) or list it under _circles with the owner's reason; never fall back to a circle.")


def inside(pid, lats, lons, slug=None):
    """Mask of points inside the place's area, and each point's distance to it in km (0 inside)."""
    g, _ = place_area(pid, slug)
    m = np.array([g.contains(Point(lo, la)) for la, lo in zip(lats, lons)], bool)
    d = np.array([0.0 if ok else g.distance(Point(lo, la)) * 111.0 for ok, la, lo in zip(m, lats, lons)])
    return m, d
