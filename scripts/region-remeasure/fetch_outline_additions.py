import json,time,urllib.request,urllib.parse,sys,math,os
from shapely.geometry import shape
from shapely.ops import unary_union
from shapely import wkt as W
sys.path.insert(0,'../remeasure')
H='../remeasure'
A=json.load(open('adds.json')); O1=json.load(open(f'{H}/outlines.json'))
OUT='outlines2.json'; out=json.load(open(OUT)) if os.path.exists(OUT) else {}
UA={'User-Agent':'where-to-research/1.0'}
from area import circle
for pid,parts in A.items():
    if pid in out: continue
    geoms=[W.loads(O1[pid]['wkt'])]; src=[]
    for q,cc in parts:
        if q.startswith('@circle'):
            _,la,lo,km=q.split(); geoms.append(circle(float(la),float(lo),float(km))); src.append(f'{km} km round {la},{lo} (no official outline)'); continue
        if q.startswith('@osm'):
            u='https://nominatim.openstreetmap.org/lookup?'+urllib.parse.urlencode({'osm_ids':q.split()[1],'format':'json','polygon_geojson':1,'polygon_threshold':0.001})
        else: u='https://nominatim.openstreetmap.org/search?'+urllib.parse.urlencode({'q':q,'countrycodes':cc,'format':'json','polygon_geojson':1,'polygon_threshold':0.001,'limit':5})
        r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60)); time.sleep(1.1)
        r=[x for x in r if x.get('geojson',{}).get('type') in ('Polygon','MultiPolygon')]
        if not r: print('MISS',pid,q); continue
        x=r[0]; g=shape(x['geojson']).buffer(0); geoms.append(g)
        c=g.centroid; km2=g.area*(111.32**2)*math.cos(math.radians(c.y))
        src.append(f"{x['display_name'][:70]} (OSM {x['osm_type']} {x['osm_id']}, {x.get('class')}/{x.get('type')}, {round(km2)} km2)")
    u=unary_union(geoms).buffer(0); c=u.centroid
    out[pid]={'sure':O1[pid]['sure'],'parts':O1[pid]['parts']+src,'added':src,'wkt':u.wkt,'areaKm2':round(u.area*(111.32**2)*math.cos(math.radians(c.y))),'area1':O1[pid]['areaKm2']}
    print(pid,O1[pid]['areaKm2'],'->',out[pid]['areaKm2']); [print('   ',s) for s in src]
    json.dump(out,open(OUT,'w'))
