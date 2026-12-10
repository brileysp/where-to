# Recount of the five Mountain Biking columns for Cycling places with blanks (10 Dec 2026). Same method as the 28 Oct build
# (scripts/region-remeasure/mtb.py), counted inside each place's outline (standard D07) via geo.py, whole-place outlines from OSM (whole_full.json).
import json,os,re,sys
import numpy as np
from shapely import contains_xy
from shapely import wkt as W
from shapely.ops import unary_union
H=os.path.dirname(os.path.abspath(__file__))
os.environ.setdefault('PLACES_DIR',H)
WT=json.load(open(f'{H}/whole_full.json'))
json.dump({k:v['wkt'] for k,v in WT.items()},open(f'{H}/whole_wkt.json','w')); os.environ['WHOLE_OUTLINES']=f'{H}/whole_wkt.json'
REPO=os.environ['REPO_ROOT']
sys.path.insert(0,f'{REPO}/.claude/skills/research-a-column/scripts')
import geo
SLUG_FOR_GEO={'p0040':'charleston-and-savannah','p0182':'tokyo-and-kyoto','p0124':'northern-tanzania','p0179':'tbilisi-and-the-caucasus','p0105':'marrakech-and-atlas'}
T=json.load(open(f'{H}/targets.json'))
def uq(s): return s[1:-1] if s.startswith('"') else s
def rows(f): return [l.split('\t') for l in open(f'{H}/{f}',encoding='utf8').read().splitlines()[1:]]
def fl(x):
    try: return float(x)
    except: return None
MS=[(uq(r[0]),fl(r[1]),fl(r[2]),fl(r[3]) or 0) for r in rows('osm_mtb.tsv')]
IM=[(uq(r[0]),uq(r[4]) if len(r)>4 else '',fl(r[1]),fl(r[2]),fl(r[3]) or 0) for r in rows('osm_imba.tsv')]
LI=[(uq(r[1]),uq(r[2]),uq(r[3]),uq(r[4]),fl(r[5]),fl(r[6])) for r in rows('osm_lifts.tsv')]
RO=[(uq(r[1]),r[0],fl(r[4]),fl(r[5]),fl(r[6]) or 0) for r in rows('osm_routes.tsv')]
RE=[(uq(r[1]),uq(r[2]),uq(r[3]),fl(r[4]),fl(r[5])) for r in rows('osm_rent.tsv')]
OV=[(r[1],r[2],r[3],r[4]) for r in json.load(open(f'{H}/overture_bikes.json')) if r[2] in ('bike_rental','bike_store')]
MS=[x for x in MS if x[1] is not None]; IM=[x for x in IM if x[2] is not None]; LI=[x for x in LI if x[4] is not None]; RO=[x for x in RO if x[2] is not None]; RE=[x for x in RE if x[3] is not None]; OV=[x for x in OV if x[2] is not None and x[0]]
def inside(A,L,ila,ilo):
    la=np.array([x[ila] for x in L]); lo=np.array([x[ilo] for x in L]); x0,y0,x1,y1=A.bounds
    idx=np.where((la>=y0)&(la<=y1)&(lo>=x0)&(lo<=x1))[0]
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
EB=re.compile(r'e-?bike|electric|pedelec|elektro|vélo électrique|vae\b',re.I); RN=re.compile(r'rent|hire|location|noleggio|verleih|alquiler|e-?bike|aluguel|udlejning|uthyr',re.I)
MOTO=re.compile(r'motor|scoot|scooty|moped|bikes? on rent|bike ?rent(al)? service|activa|royal enfield|bullet|two.?wheeler|xe máy|motorbike|motocicleta|car rental|cars? (and|&) bikes?|showroom|electric cycle store|e-?bike store|sales?\b|dealer',re.I)
DOCK=re.compile(r'bahnhof|station|bicing|velib|vélib|nextbike|santander|citi ?bike|bike ?share|bikeshare|docking|lime|donkey|call a bike|mobike|ofo',re.I)
BIG=('gondola','chair_lift','cable_car','mixed_lift')
res={}
for pid in T:
    A,how=geo.place_area(pid,SLUG_FOR_GEO.get(pid) or re.sub(r'[^a-z0-9]+','-',geo.P[pid]['name'].lower().replace('&','and').replace('é','e').replace('á','a')).strip('-'))
    A=A.simplify(0.002)
    km={'green':0,'intermediate':0,'black':0,'expert':0}
    for s,la,lo,ln in inside(A,MS,1,2):
        g=grade_s(s)
        if g: km[g]+=ln/1000
    for s,s2,la,lo,ln in inside(A,IM,2,3):
        if s2: continue
        g=grade_i(s)
        if g: km[g]+=ln/1000
    L=inside(A,LI,4,5)
    big=[x for x in L if x[0] in BIG]
    bike=[x for x in L if x[0]!='zip_line' and (x[2] in ('yes','designated','permissive') or x[3] in ('yes','designated','summer','permissive'))]
    routes=[x for x in inside(A,RO,2,3) if x[4]>=150000 and '/relation/' in x[1]]
    ov=[o for o in inside(A,OV,2,3) if RN.search(o[0]) and not DOCK.search(o[0]) and not MOTO.search(o[0])]
    osr=[x for x in inside(A,RE,3,4) if ((x[1]=='shop') or (x[1]=='rental' and not x[2] and x[0] and not DOCK.search(x[0]) and RN.search(x[0] or ''))) and not MOTO.search(x[0] or '')]
    shops_all=len(inside(A,OV,2,3))
    biz=[]
    for n,la,lo in [(o[0],o[2],o[3]) for o in ov]+[(x[0],x[3],x[4]) for x in osr]:
        if any(abs(b[1]-la)<0.002 and abs(b[2]-lo)<0.003 for b in biz): continue
        biz.append((n,la,lo))
    eb=[b for b in biz if b[0] and EB.search(b[0])]
    res[pid]={'how':how,'km':{k:round(v,1) for k,v in km.items()},'bigLifts':len(big),'bigLiftNames':sorted({x[1] for x in big if x[1]})[:6],
      'bikeLifts':len(bike),'bikeLiftNames':sorted({x[1] for x in bike if x[1]})[:4],'routes':len(routes),'routeNames':sorted({x[0] for x in routes if x[0]})[:4],
      'motoDropped':len([o for o in inside(A,OV,2,3) if RN.search(o[0]) and MOTO.search(o[0])]),'rent':len(biz),'rentNames':sorted({b[0] for b in biz if b[0]})[:3],'ebike':len(eb),'ebNames':sorted({b[0] for b in eb if b[0]})[:3],'bikeBizAll':shops_all}
    r=res[pid]; print(f"{pid} {how[:12]:12} gr {r['km']['green']:7} tot {sum(r['km'].values()):7.0f} big {r['bigLifts']:3} bike {r['bikeLifts']:3} rt {r['routes']} rent {r['rent']:3} eb {r['ebike']:2} all {shops_all}",flush=True)
json.dump(res,open(f'{H}/counts.json','w'),indent=1,ensure_ascii=False)
