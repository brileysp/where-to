import duckdb,json,sys,os,math,re
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from area import *
from shapely import contains_xy
from shapely.geometry import Point
REL='s3://overturemaps-us-west-2/release/2026-10-21.0'
con=duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2';")
F=json.load(open(f'{H}/facts_live.json'))['cyclingRoad']
COLS=['easyFlowTrails','liftServedParks','bikepackingRoutes','mtbBikeRental','mtbEBikeRental','trailGrades']
ids=[p for p in O if p in F and any(F[p].get(c) is not None for c in COLS) and 'cyclingRoad' not in P[p]['na']]
def uq(s): return s[1:-1] if s.startswith('"') else s
def load(f,cols):
    rows=[l.split('\t') for l in open(f'{H}/{f}',encoding='utf8').read().splitlines()[1:]]
    out=[]
    for r in rows:
        try: out.append(tuple(uq(r[i]) for i in cols[:-3])+(float(r[cols[-3]]),float(r[cols[-2]]),float(r[cols[-1]]) if cols[-1] is not None and r[cols[-1]] else 0.0))
        except Exception: pass
    return out
MS=load('osm_mtb.tsv',[0,1,2,3]); IM=load('osm_imba.tsv',[0,4,1,2,3])
LI=load('osm_lifts.tsv',[1,2,3,4,5,6,7]); RO=load('osm_routes.tsv',[1,4,5,6]); RE=load('osm_rent.tsv',[1,2,3,4,5,None]) if False else None
RE=[]
for l in open(f'{H}/osm_rent.tsv',encoding='utf8').read().splitlines()[1:]:
    r=l.split('\t')
    try: RE.append((uq(r[1]),uq(r[2]),uq(r[3]),float(r[4]),float(r[5])))
    except Exception: pass
def arr(L,i,j): return np.array([x[i] for x in L]),np.array([x[j] for x in L])
def inside(A,L,ila,ilo):
    la,lo=arr(L,ila,ilo); x0,y0,x1,y1=A.bounds; m=(la>=y0)&(la<=y1)&(lo>=x0)&(lo<=x1); idx=np.where(m)[0]
    ok=contains_xy(A,lo[idx],la[idx]); return [L[i] for i,k in zip(idx,ok) if k]
def grade_s(s):
    s=s.replace('+','').replace('-','').strip()
    try: v=int(float(s))
    except: return None
    return 'green' if v<=1 else 'intermediate' if v<=3 else 'black' if v==4 else 'expert'
def grade_i(s):
    try: v=int(float(s))
    except: return None
    return 'green' if v<=1 else 'intermediate' if v==2 else 'black' if v==3 else 'expert'
def tkm(k): return 0 if k<=0 else 2 if k<20 else 4 if k<50 else 6 if k<150 else 8 if k<400 else 10
def tlift(n): return 0 if n==0 else 4 if n==1 else 6 if n<=3 else 8 if n<=6 else 9 if n<=10 else 10
def troute(n): return 0 if n==0 else 7 if n==1 else 8 if n<=3 else 9 if n<=6 else 10
def trent(n): return 0 if n==0 else 2 if n==1 else 3 if n<=3 else 4 if n<=6 else 6 if n<=10 else 8 if n<=20 else 10
def tebike(n): return 0 if n==0 else 2 if n==1 else 4 if n<=3 else 6 if n<=6 else 8 if n<=10 else 10
EB=re.compile(r'e-?bike|electric|pedelec|elektro|vélo électrique|vae\b',re.I); RN=re.compile(r'rent|hire|location|noleggio|verleih|alquiler|e-?bike|aluguel|udlejning|uthyr',re.I)
DOCK=re.compile(r'bahnhof|station|bicing|velib|vélib|nextbike|santander|citi ?bike|bike ?share|bikeshare|docking|lime|donkey|call a bike|mobike|ofo',re.I)
OUT=f'{H}/mtb_result.json'; res=json.load(open(OUT)) if os.path.exists(OUT) else {}
for pid in ids:
    if pid in res: continue
    r={'live':{c:F[pid].get(c) for c in COLS}}
    for mode,fn in (('old',old_area),('new',new_area)):
        A=fn(pid).simplify(0.002)
        km={'green':0,'intermediate':0,'black':0,'expert':0}
        for s,la,lo,ln in inside(A,MS,1,2):
            g=grade_s(s)
            if g: km[g]+=ln/1000
        for s,s2,la,lo,ln in inside(A,IM,2,3):
            if s2: continue
            g=grade_i(s)
            if g: km[g]+=ln/1000
        lifts=[x for x in inside(A,LI,4,5) if x[0]!='zip_line' and (x[2] in ('yes','designated','permissive') or x[3] in ('yes','designated','summer','permissive'))]
        routes=[x for x in inside(A,RO,1,2) if x[3]>=150000]
        x0,y0,x1,y1=A.bounds
        ov=con.execute(f"SELECT names.primary, bbox.ymin, bbox.xmin FROM read_parquet('{REL}/theme=places/type=place/*', hive_partitioning=1) WHERE taxonomy.primary IN ('bike_rental','bike_store') AND bbox.xmin BETWEEN {x0} AND {x1} AND bbox.ymin BETWEEN {y0} AND {y1}").fetchall()
        ov=[o for o in ov if o[0] and RN.search(o[0]) and not DOCK.search(o[0]) and A.contains(Point(o[2],o[1]))]
        osr=[x for x in inside(A,RE,3,4) if (x[1]=='shop') or (x[1]=='rental' and not x[2] and x[0] and not DOCK.search(x[0]) and RN.search(x[0] or ''))]
        biz=[]
        for n,la,lo in [(o[0],o[1],o[2]) for o in ov]+[(x[0],x[3],x[4]) for x in osr]:
            if any(abs(b[1]-la)<0.002 and abs(b[2]-lo)<0.003 for b in biz): continue
            biz.append((n,la,lo))
        eb=[b for b in biz if b[0] and EB.search(b[0])]
        grades=[g for g in ('green','intermediate','black','expert') if km[g]>=5]
        v={'easyFlowTrails':tkm(km['green']),'liftServedParks':tlift(len(lifts)),'bikepackingRoutes':troute(len(routes)),'mtbBikeRental':trent(len(biz)),'mtbEBikeRental':tebike(len(eb)),'trailGrades':grades}
        n={'km':{k:round(x) for k,x in km.items()},'lifts':len(lifts),'routes':len(routes),'rent':len(biz),'ebike':len(eb),'liftNames':sorted(set(x[1] for x in lifts if x[1]))[:4],'routeNames':sorted(set(x[0] for x in routes if x[0]))[:4],'rentNames':sorted(set(b[0] for b in biz if b[0]))[:3],'ebNames':sorted(set(b[0] for b in eb if b[0]))[:3]}
        r[mode]=v; r[mode+'N']=n
    res[pid]=r; json.dump(res,open(OUT,'w'),indent=1)
    f=lambda d:' '.join(str(d[c]) for c in COLS[:5])
    print(f"{L[pid]['name'][:22]:22} live {f(r['live']):16} old {f(r['old']):16} new {f(r['new']):16} kmG {r['oldN']['km']['green']}->{r['newN']['km']['green']} rent {r['oldN']['rent']}->{r['newN']['rent']}",flush=True)
