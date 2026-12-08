import json,math,re,sys,os,urllib.request,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from area import *
import shapefile
from shapely.geometry import shape, Point
from shapely.strtree import STRtree
from shapely.ops import nearest_points
def hav(a,b,c,d):
    p=math.pi/180; x=math.sin((c-a)*p/2)**2+math.cos(a*p)*math.cos(c*p)*math.sin((d-b)*p/2)**2; return 2*6371*math.asin(math.sqrt(x))
COAST=[shape(s.__geo_interface__) for s in shapefile.Reader(f'{H}/ne_coast/ne_10m_coastline.shp').shapes()]
TREE=STRtree(COAST)
def coast_km(la,lo):
    p=Point(lo,la); best=1e9
    for i in TREE.query(p.buffer(0.05)):
        q=nearest_points(COAST[i],p)[0]; best=min(best,hav(la,lo,q.y,q.x))
    return best
ELEV_F=f'{H}/elev_cache.json'; ELEV=json.load(open(ELEV_F)) if os.path.exists(ELEV_F) else {}
def elevations(pts):
    need=[p for p in pts if f'{p[0]:.4f},{p[1]:.4f}' not in ELEV]
    for i in range(0,len(need),100):
        ch=need[i:i+100]
        u='https://api.open-meteo.com/v1/elevation?latitude='+','.join(f'{a:.4f}' for a,b in ch)+'&longitude='+','.join(f'{b:.4f}' for a,b in ch)
        for t in range(8):
            try: r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'where-to-research/1.0'}),timeout=60))['elevation']; break
            except Exception as e: time.sleep(30*(t+1))
        for (a,b),e in zip(ch,r): ELEV[f'{a:.4f},{b:.4f}']=e
        time.sleep(0.5)
    json.dump(ELEV,open(ELEV_F,'w'))
    return [ELEV[f'{a:.4f},{b:.4f}'] for a,b in pts]
DROP=re.compile((r'driving|range\b|' if os.environ.get('DROP_RANGE','1')=='1' else r'driving|')+r'putting|par[ -]?3|pitch|indoor|park ?golf|mini ?golf|minigolf|footgolf|foot golf|practice|simulator|disc golf|adventure golf|crazy golf|\bhoyo\b|\bhole\b',re.I)
LINKS=[n.lower() for n in json.load(open(f'{H}/links_list.json'))]
VEN=json.load(open(f'{H}/venues.json'))
def tier(n): return 0 if n==0 else 7 if n==1 else 8 if n<=3 else 9 if n<=6 else 10
def stopw(s): return set(w for w in re.findall(r'[a-z]+',s.lower()) if w not in {'golf','club','the','links','course','resort','royal','and','de','of','country'})
LC=json.load(open(f'{H}/links_coords.json'))
NOC=[l for l in LINKS if not any(l==t.lower() for t in LC)]
def onlinks_at(la,lo,name=None):
    if any(hav(la,lo,a,b)<=3 for a,b in LC.values()): return True
    if not name or not (49<=la<=61 and -11<=lo<=2): return False
    w=stopw(name)
    return bool(w) and any(stopw(l)==w for l in NOC if stopw(l))
def onlinks(name):
    if not name or not (49<=la<=61 and -11<=lo<=2): return False
    w=stopw(name)
    if not w: return False
    for l in LINKS:
        lw=stopw(l)
        if lw and lw<=w|{'old','new'} and len(lw&w)>=1 and (lw==w or lw<=w): return True
    return False
OSM=[]
for ln in open(f'{H}/osm_golf.tsv').read().splitlines()[1:]:
    f=ln.split('\t')
    try: OSM.append((f[1].strip('"').split('"')[0] if f[1] else None, float(f[4]), float(f[5]), f[3]))
    except Exception: pass
MIN_HA=float(os.environ.get('MIN_HA','5')); PT_CONF=float(os.environ.get('PT_CONF','0.6')); OSM_NAMED=os.environ.get('OSM_NAMED','1')=='1'
def score(key,A):
    raw=json.load(open(os.environ.get('RAW',f'{H}/golf_raw.json')))[key]
    cs=[c for c in raw['courses'] if not (c['name'] and DROP.search(c['name'])) and not (c['ha'] is not None and c['ha']<MIN_HA) and not (c.get('pointOnly') and float(c['pts'].split('|')[-1])<PT_CONF)]
    cs.sort(key=lambda c:(c.get('pointOnly',False), -(c['ha'] or 0)))
    kept=[]
    for c in cs:
        m=next((k for k in kept if hav(k['lat'],k['lon'],c['lat'],c['lon'])<=1.0),None)
        if m:
            if c['ha']: m['ha']=(m['ha'] or 0)+c['ha']
            if c['greens']: m['greens']=(m['greens'] or 0)+c['greens']
            if not m['name'] and c['name']: m['name']=c['name']
        else: kept.append(dict(c,src='area' if not c.get('pointOnly') else 'point'))
    nA=sum(k['src']=='area' for k in kept); nP=len(kept)-nA
    # OpenStreetMap courses not near any kept course
    x0,y0,x1,y1=A.bounds; nO=0
    for n,la,lo,g in OSM:
        if not (x0<=lo<=x1 and y0<=la<=y1): continue
        if n and DROP.search(n): continue
        if OSM_NAMED and not n: continue
        if g and g not in ('','golf_course'): continue
        if not A.contains(Point(lo,la)): continue
        if any(hav(k['lat'],k['lon'],la,lo)<=1.0 for k in kept): continue
        kept.append({'name':n,'ha':None,'greens':None,'lat':la,'lon':lo,'src':'osm'}); nO+=1
    for k in kept:
        ha,gr=k['ha'],k['greens']
        k['easy']=(ha is not None and ha<40) or (gr not in (None,0) and gr<18)
    hot=raw['hotels']
    for k in kept: k['hotels']=[h[0] for h in hot if abs(h[1]-k['lat'])<0.012 and hav(k['lat'],k['lon'],h[1],h[2])<=1.0]
    for k in kept: k['coast']=coast_km(k['lat'],k['lon'])
    inl=[k for k in kept if k['coast']>1.0]
    for k,e in zip(inl,elevations([(k['lat'],k['lon']) for k in inl])): k['elev']=e
    links=[k for k in kept if k['coast']<=1.0 and ((k['name'] and 'links' in k['name'].lower()) or onlinks_at(k['lat'],k['lon'],k['name']))]
    onwiki=[k for k in links if onlinks_at(k['lat'],k['lon'],k['name'])]
    scen_c=[k for k in kept if k['coast']<=1.0]; scen_m=[k for k in kept if k['coast']>1.0 and (k.get('elev') or 0)>=1000]
    resort=[k for k in kept if not k['easy'] and k['hotels']]
    vens=[]
    for t,v in VEN.items():
        if v and A.contains(Point(v[1],v[0])) and not any(hav(v[0],v[1],a,b)<=2 for a,b,_ in vens): vens.append((v[0],v[1],t))
    champ=[k for k in kept if (k['ha'] or 0)>=90 or any(hav(k['lat'],k['lon'],a,b)<=2 for a,b,_ in vens)]
    easy=[k for k in kept if k['easy']]; std=[k for k in kept if not k['easy'] and k not in champ]
    lt=tier(len(links)); lt=max(lt,9) if onwiki else lt
    kinds=[x for x,l in (('easy',easy),('standard',std),('championship',champ)) if l]
    eg=lambda L:', '.join(sorted(set(k['name'] for k in L if k['name']))[:3])
    v={'golfCourses':len(kept),'linksGolf':lt,'bucketListCourses':0 if not vens else 9 if len(vens)==1 else 10,'scenicCourses':tier(len(scen_c)+len(scen_m)),'resortCourses':tier(len(resort)),'courseKinds':kinds}
    ev={'golfCourses':f"{len(kept)} golf courses in the place's area: {nA} mapped course areas, {nP} courses known only as map points, {nO} more from OpenStreetMap; driving ranges, putting greens, par-3 and pitch-and-putt, indoor and park golf removed; entries within about 1 km of each other merged. Sources: Overture Maps land use and places, OpenStreetMap.",
      'linksGolf':f"{len(links)} links course(s) (of which {len(onwiki)} on Wikipedia's list of links courses){': '+eg(links) if links else ''}: within 1 km of the coast (Natural Earth 10 m coastline) and either named 'Links' or within 3 km of a course on Wikipedia's List of links golf courses (by the article's coordinates). Gives {lt} (none 0, 1 course 7, 2-3 gives 8, 4-6 gives 9, 7 or more gives 10; one course on Wikipedia's links list gives at least 9).",
      'bucketListCourses':f"{len(vens)} venue(s) in the place's area that hosted a men's major, a Ryder Cup, a Presidents Cup or Olympic golf since 1990{' ('+'; '.join(t for _,_,t in vens[:4])+')' if vens else ''}. Gives {v['bucketListCourses']} (none 0, one venue 9, two or more 10).",
      'scenicCourses':f"{len(scen_c)+len(scen_m)} scenic course(s): {len(scen_c)} within 1 km of the coast and {len(scen_m)} on land at 1,000 m or higher (Open-Meteo elevation at the course centre). Gives {v['scenicCourses']}, same scale as links.",
      'resortCourses':f"{len(resort)} full-size course(s) with a hotel, resort or lodge within 1 km (Overture Maps places){', e.g. '+eg(resort) if resort else ''}. Gives {v['resortCourses']}, same scale as links.",
      'courseKinds':f"Course kinds present: easy = 9-hole or short courses (under 40 ha or fewer than 18 greens) {len(easy)}; standard = regulation courses {len(std)}; championship = 90 ha or more, or a major or cup venue {len(champ)}."}
    return v,ev,kept
if __name__=='__main__':
    LIVE=json.load(open(f'{H}/facts_live.json'))['golf']
    res={}
    for pid in [k for k in O]:
        if 'golf' in P[pid]['na']: continue
        r={}
        for mode,fn in (('old',old_area),('new',new_area)):
            if f'{mode}:{pid}' not in json.load(open(f'{H}/golf_raw.json')): continue
            v,ev,_=score(f'{mode}:{pid}',fn(pid)); r[mode]=v; r[mode+'Ev']=ev
        r['live']={k:LIVE.get(pid,{}).get(k) for k in ('golfCourses','linksGolf','bucketListCourses','scenicCourses','resortCourses','courseKinds')}
        res[pid]=r
        f=lambda d:' '.join(f"{d.get(k)}" for k in ('golfCourses','linksGolf','bucketListCourses','scenicCourses','resortCourses')) if d else '-'
        print(f"{L[pid]['name'][:24]:24} live {f(r['live']):18} old {f(r.get('old')):18} new {f(r.get('new'))}")
    json.dump(res,open(f'{H}/golf_result.json','w'),indent=1)
