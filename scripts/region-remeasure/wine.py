import duckdb,json,sys,os,math,re,time,urllib.request,urllib.parse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from area import *
from shapely.geometry import Point
from shapely.ops import unary_union
REL='s3://overturemaps-us-west-2/release/2026-10-21.0'
con=duckdb.connect(); con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'; INSTALL spatial; LOAD spatial;")
F=json.load(open(f'{H}/facts_live.json'))['wineSpirits']
ids=[p for p in O if p in F and 'wineSpirits' not in P[p]['na']]
WD={'wine':'Q156362 wd:Q1515658','brew':'Q131734','dist':'Q588871 wd:Q10373548'}
def wd(A):
    x0,y0,x1,y1=A.bounds; out={}
    for k,q in WD.items():
        s=f"""SELECT ?i ?l ?c ?n ?w WHERE {{ VALUES ?k {{ wd:{q} }} ?i wdt:P31/wdt:P279* ?k . SERVICE wikibase:box {{ ?i wdt:P625 ?c . bd:serviceParam wikibase:cornerSouthWest "Point({x0} {y0})"^^geo:wktLiteral . bd:serviceParam wikibase:cornerNorthEast "Point({x1} {y1})"^^geo:wktLiteral . }} ?i wikibase:sitelinks ?n . FILTER(?n>=3) OPTIONAL {{ ?i rdfs:label ?l FILTER(lang(?l)='en') }} BIND(EXISTS {{ ?i wdt:P31/wdt:P279* wd:Q10373548 }} AS ?w) }}"""
        u='https://query.wikidata.org/sparql?'+urllib.parse.urlencode({'query':s,'format':'json'})
        for t in range(4):
            try: r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'where-to-research/1.0'}),timeout=120)); break
            except Exception as e: time.sleep(15)
        items={}
        for b in r['results']['bindings']:
            lo,la=map(float,b['c']['value'].replace('Point(','').rstrip(')').split())
            items[b['i']['value']]=(b.get('l',{}).get('value'),int(b['n']['value']),la,lo,b['w']['value']=='true')
        out[k]=list(items.values()); time.sleep(1)
    return out
def t_vine(a): return 0 if a<1 else 2 if a<5 else 4 if a<20 else 6 if a<60 else 8 if a<200 else 10
def t_wineries(n): return 10 if n>=1000 else 8 if n>=200 else 6 if n>=50 else 4 if n>=20 else 2 if n>=5 else 0
WH=re.compile(r'whisk',re.I)
OUT=f'{H}/wine_result.json'; res=json.load(open(OUT)) if os.path.exists(OUT) else {}
for pid in ids:
    if pid in res: continue
    U=unary_union([old_area(pid),new_area(pid)]); W=wd(U)
    r={'live':{k:F[pid].get(k) for k in ('wineRegion','beerCulture','whiskyCulture','otherSpirits')}}
    for mode,fn in (('old',old_area),('new',new_area)):
        A=fn(pid).simplify(0.002); x0,y0,x1,y1=A.bounds; bb=f"bbox.xmin BETWEEN {x0} AND {x1} AND bbox.ymin BETWEEN {y0} AND {y1}"; aw=A.wkt
        vine=con.execute(f"SELECT coalesce(sum(ST_Area_Spheroid(geometry)),0)/1e6 FROM read_parquet('{REL}/theme=base/type=land_use/*', hive_partitioning=1) WHERE class='vineyard' AND {bb} AND ST_Contains(ST_GeomFromText('{aw}'),ST_Centroid(geometry))").fetchone()[0]
        biz=con.execute(f"SELECT taxonomy.primary, names.primary, bbox.ymin, bbox.xmin FROM read_parquet('{REL}/theme=places/type=place/*', hive_partitioning=1) WHERE taxonomy.primary IN ('winery','brewery','distillery') AND websites IS NOT NULL AND {bb}").fetchall()
        biz=[b for b in biz if A.contains(Point(b[3],b[2]))]
        nW=sum(b[0]=='winery' for b in biz); nB=sum(b[0]=='brewery' for b in biz)
        dist=[b for b in biz if b[0]=='distillery']; dW=[b for b in dist if b[1] and WH.search(b[1])]; dO=[b for b in dist if not (b[1] and WH.search(b[1]))]
        inA=lambda L:[x for x in L if A.contains(Point(x[3],x[2]))]
        ww=[x for x in inA(W['wine']) if x[1]>=8]; bw=[x for x in inA(W['brew']) if x[1]>=8]
        dwW=[x for x in inA(W['dist']) if x[4] or (x[0] and WH.search(x[0]))]; dwO=[x for x in inA(W['dist']) if x not in dwW]
        wiki=max([x[1] for x in ww],default=0)
        city=P[pid]['pt']=='city' and vine<20
        wr=max(t_vine(vine),(8 if wiki>=30 else 6) if ww else 0,0 if city else t_wineries(nW))
        base=2 if nB==1 else 4 if 2<=nB<=9 else 6 if nB>=10 else 0
        if bw: base=max(base,8)
        depth=(2 if nB>=150 else 1 if nB>=50 else 0) if nB>=10 else 0
        fame=1 if bw and max(x[1] for x in bw)>=60 else 0
        beer=min(10,base+depth+fame) if base else 0
        def spirits(wdl,listed):
            if wdl: b=8 if max(x[1] for x in wdl)>=15 else 6
            elif listed: b=2 if len(listed)==1 else 3 if len(listed)<5 else 4
            else: return 0
            n=len(wdl)+len(listed); d=2 if n>=20 else 1 if n>=5 else 0
            f=1 if wdl and max(x[1] for x in wdl)>=40 else 0
            return min(10,b+d+f)
        v={'wineRegion':wr,'beerCulture':beer,'whiskyCulture':spirits(dwW,dW),'otherSpirits':spirits(dwO,dO)}
        r[mode]=v; r[mode+'N']={'vineKm2':round(vine,1),'wikiWine':[(x[0],x[1]) for x in sorted(ww,key=lambda x:-x[1])[:3]],'wineries':nW,'breweries':nB,'wikiBrew':[(x[0],x[1]) for x in bw[:3]],'whiskyWiki':[(x[0],x[1]) for x in dwW[:4]],'whiskyListed':len(dW),'otherWiki':[(x[0],x[1]) for x in dwO[:4]],'otherListed':len(dO)}
    res[pid]=r; json.dump(res,open(OUT,'w'),indent=1)
    f=lambda d:' '.join(str(d[c]) for c in ('wineRegion','beerCulture','whiskyCulture','otherSpirits'))
    print(f"{L[pid]['name'][:22]:22} live {f(r['live']):12} old {f(r['old']):12} new {f(r['new']):12} vine {r['oldN']['vineKm2']}->{r['newN']['vineKm2']} brew {r['oldN']['breweries']}->{r['newN']['breweries']}",flush=True)
