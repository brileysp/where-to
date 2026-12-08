import duckdb,json,sys,os,math,re
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from area import *
import shapefile
from shapely.geometry import shape, Point
from shapely.strtree import STRtree
REL='s3://overturemaps-us-west-2/release/2026-10-21.0'
con=duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
F=json.load(open(f'{H}/facts_live.json'))['kayakingRafting']
ids=[p for p in O if p in F and 'kayakingRafting' not in P[p]['na']]
COAST=[shape(s.__geo_interface__) for s in shapefile.Reader(f'{H}/ne_coast/ne_10m_coastline.shp').shapes()]; TREE=STRtree(COAST)
def km_len(g):
    if g.is_empty: return 0
    gs=getattr(g,'geoms',[g]); t=0
    for l in gs:
        c=list(l.coords)
        for (x1,y1),(x2,y2) in zip(c,c[1:]):
            t+=math.hypot((y2-y1)*111.2,(x2-x1)*111.2*math.cos(math.radians((y1+y2)/2)))
    return t
def tkm(k): return 0 if k<=0 else 2 if k<20 else 4 if k<50 else 6 if k<150 else 8 if k<400 else 10
def tc(n): return 0 if n==0 else 2 if n==1 else 3 if n<=3 else 4 if n<=6 else 6 if n<=10 else 8 if n<=20 else 10
res={}
for pid in ids:
    ev=[l for l in F[pid].get('evidence','').split('\n') if l.startswith('Sea kay')]; ev=ev[0] if ev else ''
    m=re.search(r'floor of (\d+)',ev); floor=int(m.group(1)) if m else 0
    red=2 if 'Minus 2' in ev else 0
    r={'live':F[pid].get('seaKayaking'),'floor':floor,'red':red}
    for mode,fn in (('old',old_area),('new',new_area)):
        A=fn(pid); As=A.simplify(0.002)
        segs=[COAST[i].intersection(A) for i in TREE.query(A)]
        ck=sum(km_len(s) for s in segs)
        x0,y0,x1,y1=A.bounds
        rent=con.execute(f"SELECT names.primary, bbox.ymin, bbox.xmin FROM read_parquet('{REL}/theme=places/type=place/*', hive_partitioning=1) WHERE taxonomy.primary='canoe_and_kayak_hire_service' AND bbox.xmin BETWEEN {x0} AND {x1} AND bbox.ymin BETWEEN {y0} AND {y1}").fetchall()
        cl=[s for s in segs if not s.is_empty]
        def nearcoast(la,lo):
            p=Point(lo,la)
            return any(s.distance(p)*111*math.cos(math.radians(la))<=3 for s in cl)
        rent=[x for x in rent if As.contains(Point(x[2],x[1])) and nearcoast(x[1],x[2])]
        base=(tkm(ck)+tc(len(rent)))/2 if ck>0 else 0
        val=max(floor, int(base-red)) if ck>0 else 0
        r[mode]=val; r[mode+'N']={'coastKm':round(ck),'rent':len(rent),'avg':base}
    res[pid]=r
    print(f"{L[pid]['name'][:22]:22} live {r['live']} old {r['old']} {r['oldN']} new {r['new']} {r['newN']} floor {floor} red {red}",flush=True)
json.dump(res,open(f'{H}/kayak_result.json','w'),indent=1)
