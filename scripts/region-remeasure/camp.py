import duckdb,json,sys,os,math,re
import numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from area import *
from shapely.geometry import Point
from shapely import contains_xy
REL='s3://overturemaps-us-west-2/release/2026-10-21.0'
con=duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; INSTALL spatial; LOAD spatial;")
F=json.load(open(f'{H}/facts_live.json'))['campingBackcountry']
ids=[p for p in O if p in F]
osm=[]
for ln in open(f'{H}/osm_camps.tsv').read().splitlines()[1:]:
    f=ln.split('\t')
    try: osm.append((f[1].split('"')[1] if f[1].startswith('"') else (f[1] or None), f[2].split('"')[1] if f[2].startswith('"') else f[2], float(f[7]), float(f[8]), f[0]))
    except Exception: pass
OLA=np.array([o[2] for o in osm]); OLO=np.array([o[3] for o in osm])
cit=[l.split('\t') for l in open(f'{H}/cities1000.txt',encoding='utf8')]
CLA=np.radians(np.array([float(c[4]) for c in cit])); CLO=np.radians(np.array([float(c[5]) for c in cit]))
def hav_np(la,lo,lats,lons):
    p=np.pi/180; x=np.sin((lats-la)*p/2)**2+np.cos(la*p)*np.cos(lats*p)*np.sin((lons-lo)*p/2)**2; return 2*6371*np.arcsin(np.sqrt(x))
def near_town(la,lo):
    m=(np.abs(np.degrees(CLA)-la)<1.5)
    if not m.any(): m=np.ones(len(CLA),bool)
    d=hav_np(la,lo,np.degrees(CLA[m]),np.degrees(CLO[m])); return float(d.min())
GL=re.compile(r"glamp|yurt|safari tent|tipi|teepee|bell tent|tented camp|treehouse|tree house|dome|shepherd'?s hut",re.I)
def tc(n): return 4 if n<20 else 5 if n<40 else 6 if n<80 else 7 if n<150 else 8 if n<300 else 9 if n<600 else 10
def tg(n): return 0 if n==0 else 2 if n==1 else 3 if n<=3 else 4 if n<=6 else 6 if n<=10 else 8 if n<=20 else 10
def tr(d): return 1 if d<3 else 3 if d<8 else 5 if d<15 else 7 if d<30 else 9 if d<60 else 10
OUT=f'{H}/camp_result.json'; res=json.load(open(OUT)) if os.path.exists(OUT) else {}
for pid in ids:
    if pid in res: continue
    r={'live':{k:F[pid].get(k) for k in ('campgrounds','glamping','backcountry','howRemote')}}
    for mode,fn in (('old',old_area),('new',new_area)):
        A=fn(pid).simplify(0.002); x0,y0,x1,y1=A.bounds; bb=f"bbox.xmin BETWEEN {x0} AND {x1} AND bbox.ymin BETWEEN {y0} AND {y1}"
        pts=con.execute(f"SELECT names.primary, bbox.ymin, bbox.xmin FROM read_parquet('{REL}/theme=places/type=place/*', hive_partitioning=1) WHERE taxonomy.primary IN ('campground','rv_park') AND {bb}").fetchall()
        lus=con.execute(f"SELECT names.primary, ST_Y(ST_Centroid(geometry)), ST_X(ST_Centroid(geometry)) FROM read_parquet('{REL}/theme=base/type=land_use/*', hive_partitioning=1) WHERE class IN ('camp_site','caravan_site') AND {bb}").fetchall()
        inA=lambda L:[x for x in L if A.contains(Point(x[2],x[1]))]
        pts=inA(pts); lus=inA(lus)
        m=(OLA>=y0)&(OLA<=y1)&(OLO>=x0)&(OLO<=x1); idx=np.where(m)[0]
        ok=contains_xy(A,OLO[idx],OLA[idx]); oi=[osm[i] for i,k in zip(idx,ok) if k]
        sites=[]; src={'ov':0,'osm':0,'lu':0}
        def add(n,la,lo,s):
            for q in sites:
                if abs(q[1]-la)<0.004 and math.hypot((q[1]-la)*111,(q[2]-lo)*111*math.cos(math.radians(la)))<=0.3:
                    if not q[0] and n: q[0]=n
                    return
            sites.append([n,la,lo]); src[s]+=1
        for n,la,lo in pts: add(n,la,lo,'ov')
        for o in oi: add(o[0],o[2],o[3],'osm')
        for n,la,lo in lus: add(n,la,lo,'lu')
        gl=sorted(set(s[0] for s in sites if s[0] and GL.search(s[0])))
        back=[o for o in oi if o[1]=='yes']
        dists=sorted(near_town(s[1],s[2]) for s in sites)
        p90=dists[int(0.9*(len(dists)-1))] if dists else None; med=dists[len(dists)//2] if dists else None
        v={'campgrounds':tc(len(sites)),'glamping':tg(len(gl)),'backcountry':tg(len(back)),'howRemote':tr(p90) if p90 is not None else None}
        ev={'campgrounds':f"{len(sites)} distinct campgrounds, caravan sites and camp sites in the place's area ({src['ov']} from Overture Maps places, {src['osm']} from OpenStreetMap, {src['lu']} mapped camp-site areas; duplicates within about 300 m merged). Gives {v['campgrounds']} (under 20 -> 4, 20-39 -> 5, 40-79 -> 6, 80-149 -> 7, 150-299 -> 8, 300-599 -> 9, 600 or more -> 10).",
            'glamping':f"{len(gl)} glamping-style place(s) by name (glamp, yurt, safari tent, tipi, bell tent, tented camp, treehouse, dome, shepherd's hut){', e.g. '+', '.join(gl[:3]) if gl else ''}. Gives {v['glamping']} (none 0, 1 -> 2, 2-3 -> 3, 4-6 -> 4, 7-10 -> 6, 11-20 -> 8, 21 or more -> 10). Names in other languages are missed, so this can undercount.",
            'backcountry':f"{len(back)} backcountry camp sites mapped (OpenStreetMap camp_site with backcountry=yes){', e.g. '+', '.join(sorted(set(b[0] for b in back if b[0]))[:3]) if back else ''}. Gives {v['backcountry']}, same tiers. How much is mapped differs by country, so a blank or low figure does not rule out walk-in camping.",
            'howRemote':f"For the {len(sites)} mapped sites, the farthest-flung tenth are {p90:.1f} km or more from the nearest town or village of 1,000 people or more (median {med:.1f} km; GeoNames). Gives {v['howRemote']} (under 3 km -> 1, 3-8 -> 3, 8-15 -> 5, 15-30 -> 7, 30-60 -> 9, over 60 -> 10). This is straight-line distance to a settlement, not road distance." if p90 is not None else 'no sites'}
        r[mode]=v; r[mode+'Ev']=ev; r[mode+'N']=[len(sites),len(gl),len(back),p90]
    res[pid]=r; json.dump(res,open(OUT,'w'),indent=1)
    print(f"{L[pid]['name'][:24]:24} live {r['live']} old {r['old']} {r['oldN']} new {r['new']} {r['newN']}",flush=True)
