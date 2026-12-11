import json,time,urllib.request,urllib.parse,sys,math
from shapely.geometry import shape
from shapely.ops import unary_union
S=json.load(open(sys.argv[1])); out={}
try: out=json.load(open(sys.argv[2]))
except Exception: pass
UA={'User-Agent':'where-to-research/1.0'}
for pid,parts in S.items():
    if pid in out: continue
    geoms=[];src=[]
    for q,cc in parts:
        u='https://nominatim.openstreetmap.org/search?'+urllib.parse.urlencode({'q':q,'format':'json','polygon_geojson':1,'polygon_threshold':0.003,'limit':5})
        r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers=UA),timeout=90)); time.sleep(1.2)
        r=[x for x in r if x.get('geojson',{}).get('type') in ('Polygon','MultiPolygon')]
        if not r: print('MISS',pid,q,flush=True); continue
        x=r[0]; g=shape(x['geojson']).buffer(0); geoms.append(g); src.append(f"{x['display_name'][:70]} (OSM {x['osm_type']} {x['osm_id']}, {x.get('class')}/{x.get('type')})")
    if not geoms: continue
    u=unary_union(geoms).buffer(0); c=u.centroid
    out[pid]={'parts':src,'wkt':u.wkt,'areaKm2':round(u.area*(111.32**2)*math.cos(math.radians(c.y)))}
    print(pid,out[pid]['areaKm2'],'|',' + '.join(s[:50] for s in src),flush=True)
    json.dump(out,open(sys.argv[2],'w'))
