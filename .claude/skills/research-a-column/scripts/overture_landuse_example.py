# Working example (area code updated 7 Dec 2026 to use outlines) from the 28 Oct 2026 Golf / Mountain Biking / Camping build. Set PLACES_DIR to the folder written by dump-places-geo.ts and run with PYTHONPATH pointing at a folder with duckdb, numpy and shapely installed (pip install --target <folder> duckdb numpy shapely).
import duckdb,json,math,os
P=json.load(open(os.path.join(os.environ.get('PLACES_DIR','.'),'places.json'))); pl=json.load(open(os.path.join(os.environ.get('PLACES_DIR','.'),'lat.json')))
import sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from geo import place_area  # the place's outline (owner, 7 Dec 2026: count inside the boundary, never a circle round the centre)
from shapely.geometry import Point
REL='s3://overturemaps-us-west-2/release/2026-10-21.0'
con=duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; INSTALL spatial; LOAD spatial;")
def hav(a,b,c,d):
    R=6371;p=math.pi/180
    x=math.sin((c-a)*p/2)**2+math.cos(a*p)*math.cos(c*p)*math.sin((d-b)*p/2)**2
    return 2*R*math.asin(math.sqrt(x))
OUT='camp2_raw.json'; out=json.load(open(OUT)) if os.path.exists(OUT) else {}
ids=[p for p,v in P['places'].items() if 'campingBackcountry' not in v['na'] or 'mountainBiking' not in v['na']]
for pid in ids:
    if pid in out: continue
    g,how=place_area(pid); x0,y0,x1,y1=g.bounds
    items={}
    if True:
        rows=con.execute(f"""SELECT id, names.primary, class, ST_Y(ST_Centroid(geometry)), ST_X(ST_Centroid(geometry)), round(ST_Area_Spheroid(geometry)/10000.0,2)
          FROM read_parquet('{REL}/theme=base/type=land_use/*', hive_partitioning=1)
          WHERE class IN ('camp_site','caravan_site','downhill','ski_jump','cross_country') AND bbox.xmin BETWEEN {x0} AND {x1} AND bbox.ymin BETWEEN {y0} AND {y1}""").fetchall()
        for i,n,c,y,x,ha in rows:
            if g.contains(Point(x,y)): items[i]={'n':n,'c':c,'lat':y,'lon':x,'ha':ha}
    out[pid]={'area':how,'items':list(items.values())}
    print(pid,len(items),flush=True); json.dump(out,open(OUT,'w'))
print('done')
