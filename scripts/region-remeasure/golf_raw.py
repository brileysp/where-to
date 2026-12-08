import duckdb,json,sys,os,math
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from area import *
from shapely.geometry import Point
REL='s3://overturemaps-us-west-2/release/2026-10-21.0'
con=duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; INSTALL spatial; LOAD spatial;")
OUT=f'{H}/golf_raw.json'; out=json.load(open(OUT)) if os.path.exists(OUT) else {}
mode=sys.argv[1]; ids=sys.argv[2].split(',') if len(sys.argv)>2 else [k for k in O]
for pid in ids:
    key=f'{mode}:{pid}'
    if key in out: continue
    A=(old_area if mode=='old' else new_area)(pid).simplify(0.002)
    x0,y0,x1,y1=A.bounds; bb=f"bbox.xmin BETWEEN {x0} AND {x1} AND bbox.ymin BETWEEN {y0} AND {y1}"
    aw=A.wkt
    lu=f"read_parquet('{REL}/theme=base/type=land_use/*', hive_partitioning=1)"; pl=f"read_parquet('{REL}/theme=places/type=place/*', hive_partitioning=1)"
    con.execute(f"CREATE OR REPLACE TEMP TABLE g AS SELECT id, names.primary AS name, geometry AS geom, ST_Area_Spheroid(geometry)/10000.0 AS ha FROM {lu} WHERE class='golf_course' AND {bb}")
    con.execute(f"CREATE OR REPLACE TEMP TABLE gr AS SELECT ST_Centroid(geometry) AS c, bbox FROM {lu} WHERE class='green' AND {bb}")
    con.execute(f"CREATE OR REPLACE TEMP TABLE pt AS SELECT names.primary AS pname, taxonomy.primary AS cat, confidence, ST_Point(bbox.xmin,bbox.ymin) AS p FROM {pl} WHERE taxonomy.primary IN ('golf_course','driving_range','miniature_golf_course') AND {bb}")
    con.execute(f"CREATE OR REPLACE TEMP TABLE ho AS SELECT names.primary AS n, bbox.ymin AS y, bbox.xmin AS x FROM {pl} WHERE taxonomy.primary IN ('hotel','resort','lodge','bed_and_breakfast','inn','resort_hotel') AND {bb} AND confidence>0.5")
    rows=con.execute(f"""SELECT g.id,g.name,round(g.ha,1),ST_Y(ST_Centroid(g.geom)),ST_X(ST_Centroid(g.geom)),
       (SELECT count(*) FROM gr WHERE ST_Contains(g.geom,gr.c)),(SELECT string_agg(pname||'|'||cat,';') FROM pt WHERE ST_Contains(g.geom,pt.p))
       FROM g WHERE ST_Contains(ST_GeomFromText('{aw}'), ST_Centroid(g.geom))""").fetchall()
    courses=[{'name':r[1],'ha':r[2],'lat':r[3],'lon':r[4],'greens':r[5],'pts':r[6]} for r in rows]
    prow=con.execute(f"""SELECT pname, confidence, ST_Y(p), ST_X(p) FROM pt WHERE cat='golf_course' AND ST_Contains(ST_GeomFromText('{aw}'),p)
        AND NOT EXISTS (SELECT 1 FROM g WHERE ST_Contains(g.geom,pt.p))""").fetchall()
    for n,cf,y,x in prow: courses.append({'name':n,'ha':None,'lat':y,'lon':x,'greens':None,'pts':f'{n}|golf_course|{cf}','pointOnly':True})
    hotels=con.execute("SELECT n,y,x FROM ho").fetchall()
    out[key]={'courses':courses,'hotels':hotels}
    print(key,len(courses),len(hotels),flush=True); json.dump(out,open(OUT,'w'))
print('done')
