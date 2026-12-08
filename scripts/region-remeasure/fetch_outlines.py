import json,time,urllib.request,urllib.parse,sys
from shapely.geometry import shape, mapping
from shapely.ops import unary_union
S=json.load(open(sys.argv[1])); out={}
try: out=json.load(open(sys.argv[2]))
except Exception: pass
UA={'User-Agent':'where-to-research/1.0'}
for pid,spec in S.items():
    if pid.startswith('_') or pid in out: continue
    geoms=[];src=[]
    for q,cc in spec['parts']:
        u='https://nominatim.openstreetmap.org/search?'+urllib.parse.urlencode({'q':q,'countrycodes':cc,'format':'json','polygon_geojson':1,'polygon_threshold':0.003,'limit':5})
        r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=60)); time.sleep(1.1)
        r=[x for x in r if x.get('geojson',{}).get('type') in ('Polygon','MultiPolygon')]
        if not r: print('MISS',pid,q); continue
        x=r[0]; g=shape(x['geojson']); geoms.append(g); src.append(f"{x['display_name'][:70]} (OSM {x['osm_type']} {x['osm_id']}, {x.get('class')}/{x.get('type')})")
    if not geoms: continue
    u=unary_union(geoms).buffer(0)
    out[pid]={'sure':spec['sure'],'parts':src,'wkt':u.wkt}
    import math
    c=u.centroid; km2=u.area*(111.32**2)*math.cos(math.radians(c.y))
    out[pid]['areaKm2']=round(km2)
    print(pid, round(km2), '|', ' + '.join(s[:45] for s in src))
    json.dump(out,open(sys.argv[2],'w'))
