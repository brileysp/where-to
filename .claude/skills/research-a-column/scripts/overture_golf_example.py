# Working example (area code updated 7 Dec 2026 to use outlines) from the 28 Oct 2026 Golf / Mountain Biking / Camping build. Set PLACES_DIR to the folder written by dump-places-geo.ts and run with PYTHONPATH pointing at a folder with duckdb, numpy and shapely installed (pip install --target <folder> duckdb numpy shapely).
import duckdb,json,math,time,sys,os
P=json.load(open(os.path.join(os.environ.get('PLACES_DIR','.'),'places.json'))); pl=json.load(open(os.path.join(os.environ.get('PLACES_DIR','.'),'lat.json')))
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from geo import place_area  # the place's outline (owner, 7 Dec 2026: count inside the boundary, never a circle round the centre)
from shapely.geometry import Point
REL='s3://overturemaps-us-west-2/release/2026-10-21.0'
con=duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; INSTALL spatial; LOAD spatial;")
def hav(a,b,c,d):
    R=6371;p=math.pi/180
    x=math.sin((c-a)*p/2)**2+math.cos(a*p)*math.cos(c*p)*math.sin((d-b)*p/2)**2
    return 2*R*math.asin(math.sqrt(x))
out=json.load(open('golf_raw.json')) if os.path.exists('golf_raw.json') else {}
ids=[p for p,v in P['places'].items() if 'golf' not in v['na']]
print(len(ids),'golf places',flush=True)
for pid in ids:
    if pid in out: continue
    g,how=place_area(pid); x0,y0,x1,y1=g.bounds
    courses={}; hotels=[]
    if True:
        bb=f"bbox.xmin BETWEEN {x0} AND {x1} AND bbox.ymin BETWEEN {y0} AND {y1}"
        rows=con.execute(f"""
        WITH g AS (SELECT id, names.primary AS name, geometry AS geom, ST_Area_Spheroid(geometry)/10000.0 AS ha FROM read_parquet('{REL}/theme=base/type=land_use/*', hive_partitioning=1) WHERE class='golf_course' AND {bb}),
        gr AS (SELECT ST_Centroid(geometry) AS c FROM read_parquet('{REL}/theme=base/type=land_use/*', hive_partitioning=1) WHERE class='green' AND {bb}),
        pt AS (SELECT names.primary AS pname, taxonomy.primary AS cat, confidence, ST_Point(bbox.xmin,bbox.ymin) AS p FROM read_parquet('{REL}/theme=places/type=place/*', hive_partitioning=1) WHERE taxonomy.primary IN ('golf_course','driving_range','miniature_golf_course') AND {bb})
        SELECT g.id, g.name, round(g.ha,1), round(ST_Y(ST_Centroid(g.geom)),5), round(ST_X(ST_Centroid(g.geom)),5),
               (SELECT count(*) FROM gr WHERE ST_Contains(g.geom, gr.c)),
               (SELECT string_agg(pname||'|'||cat, ';') FROM pt WHERE ST_Contains(g.geom, pt.p))
        FROM g
        """).fetchall()
        for r in rows:
            if g.contains(Point(r[4],r[3])): courses[r[0]]={'name':r[1],'ha':r[2],'lat':r[3],'lon':r[4],'greens':r[5],'pts':r[6]}
        # standalone golf course points not inside any polygon (no land-use mapped)
        prow=con.execute(f"""
        SELECT names.primary, taxonomy.primary, round(confidence,2), bbox.ymin, bbox.xmin FROM read_parquet('{REL}/theme=places/type=place/*', hive_partitioning=1)
        WHERE taxonomy.primary IN ('golf_course') AND {bb}""").fetchall()
        for n,c,cf,y,x in prow:
            if g.contains(Point(x,y)): courses.setdefault('pt:%s:%s'%(round(y,4),round(x,4)),{'name':n,'ha':None,'lat':y,'lon':x,'greens':None,'pts':'%s|%s|%s'%(n,c,cf),'pointOnly':True})
        hrow=con.execute(f"""
        SELECT names.primary, taxonomy.primary, bbox.ymin, bbox.xmin FROM read_parquet('{REL}/theme=places/type=place/*', hive_partitioning=1)
        WHERE taxonomy.primary IN ('hotel','resort','lodge','bed_and_breakfast','inn','resort_hotel') AND {bb} AND confidence>0.5""").fetchall()
        hotels+= [(n,c,y,x) for n,c,y,x in hrow]
    # hotels within 1 km of each course
    for k,c in courses.items():
        c['hotels']=[h[0] for h in hotels if abs(h[2]-c['lat'])<0.012 and hav(c['lat'],c['lon'],h[2],h[3])<=1.0][:5]
    out[pid]={'area':how,'courses':courses}
    print(pid,len(courses),flush=True)
    json.dump(out,open('golf_raw.json','w'))
print('done')
