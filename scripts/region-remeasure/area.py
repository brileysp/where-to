import json,math,os
from shapely import wkt as W
from shapely.geometry import Polygon
from shapely.ops import unary_union
H=os.path.dirname(os.path.abspath(__file__))
P=json.load(open(f'{H}/places.json'))['places']; L=json.load(open(f'{H}/lat.json')); O=json.load(open(f'{H}/outlines.json'))
RAD={'city':35,'region':60,'coastal_area':60,'national_park':40,'wilderness_area':40,'state_province':100,'island':100,'country':100}
# old circle bases (keys now), from geo.py BASES; slugs mapped
BASES={'p0182':[(35.68,139.77),(35.01,135.77)],'p0189':[(49.27,-123.12),(50.12,-122.95)],'p0147':[(46.81,-71.21),(45.50,-73.57)],
 'p0063':[(-49.33,-72.89),(-50.34,-72.27)],'p0040':[(32.78,-79.93),(32.08,-81.09)],'p0059':[(41.15,-7.8),(41.15,-8.61)],
 'p0150':[(27.2,76.3),(28.61,77.21),(27.18,78.02)],'p0023':[(48.14,11.58),(47.49,11.10),(47.63,13.0)]}
EXTRA_R={'p0182':120}
def circle(la,lo,R,n=96):
    pts=[]
    for i in range(n):
        b=2*math.pi*i/n; d=R/6371.0; la1=math.radians(la); lo1=math.radians(lo)
        la2=math.asin(math.sin(la1)*math.cos(d)+math.cos(la1)*math.sin(d)*math.cos(b))
        lo2=lo1+math.atan2(math.sin(b)*math.sin(d)*math.cos(la1),math.cos(d)-math.sin(la1)*math.sin(la2))
        pts.append((math.degrees(lo2),math.degrees(la2)))
    return Polygon(pts)
def old_area(pid):
    R=EXTRA_R.get(pid,RAD[P[pid]['pt']]); b=BASES.get(pid,[(L[pid]['lat'],L[pid]['lon'])])
    return unary_union([circle(la,lo,R) for la,lo in b])
def new_area(pid):
    return W.loads(O[pid]['wkt'])
