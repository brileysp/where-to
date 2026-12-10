import json,sys,os,urllib.request,urllib.parse,time
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from area import *
from shapely.geometry import Point
from shapely.ops import unary_union
F=json.load(open(f'{H}/facts_live.json'))['geologyVolcanoes']
CL={'volcanicLandscapes':'Q8072','glaciersIce':'Q35666','cavesKarst':'Q35509','geothermalFeatures':'Q83471 wd:Q192573 wd:Q1132657'}
OUT=f'{H}/geo_wd.json'; res=json.load(open(OUT)) if os.path.exists(OUT) else {}
for pid in [p for p in O if p in F]:
    if pid in res: continue
    A=unary_union([old_area(pid),new_area(pid)]); x0,y0,x1,y1=A.bounds; res[pid]={}
    for col,q in CL.items():
        s=f"""SELECT ?i ?l ?c ?n WHERE {{ VALUES ?k {{ wd:{q} }} ?i wdt:P31/wdt:P279* ?k . SERVICE wikibase:box {{ ?i wdt:P625 ?c . bd:serviceParam wikibase:cornerSouthWest "Point({x0} {y0})"^^geo:wktLiteral . bd:serviceParam wikibase:cornerNorthEast "Point({x1} {y1})"^^geo:wktLiteral . }} ?i wikibase:sitelinks ?n . FILTER(?n>=3) OPTIONAL {{ ?i rdfs:label ?l FILTER(lang(?l)='en') }} }}"""
        u='https://query.wikidata.org/sparql?'+urllib.parse.urlencode({'query':s,'format':'json'})
        for t in range(3):
            try: r=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'where-to-research/1.0'}),timeout=120)); break
            except Exception as e: print('retry',pid,col,e); time.sleep(10)
        items={}
        for b in r['results']['bindings']:
            lo,la=map(float,b['c']['value'].replace('Point(','').rstrip(')').split())
            items[b['i']['value']]=(b.get('l',{}).get('value'),int(b['n']['value']),la,lo)
        res[pid][col]=[[n,c,la,lo,bool(old_area(pid).contains(Point(lo,la))),bool(new_area(pid).contains(Point(lo,la)))] for n,c,la,lo in items.values()]
        time.sleep(1)
    json.dump(res,open(OUT,'w'))
    def s(col,which): 
        L=[x for x in res[pid][col] if x[which] and x[1]>=8]; return f"{len(L)}:{max([x[1] for x in L],default=0)}"
    print(L_:=json.load(open(f'{H}/lat.json'))[pid]['name'][:22], ' | '.join(f"{c[:6]} old {s(c,4)} new {s(c,5)}" for c in CL),flush=True)
