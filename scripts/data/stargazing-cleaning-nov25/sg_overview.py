import json,re,copy
from sg_clean import *
BORTLE={
'Assam & Northeast India':"The region has rural skies dark enough for good views of the stars and the Milky Way's bright core when it is well placed.",
'Bangkok':"The nearest darker skies are about a two-hour drive away, where a bright suburban sky still lets some of the brighter stars show.",
'Bhutan':"The skies away from the towns are dark enough for good views of the Milky Way and the stars.",
'Cambodia':"Cambodia has rural skies that get quite dark away from the cities, within a couple of hours' drive.",
'Chiang Mai & Northern Thailand':"Away from the towns the sky is dark, and the Milky Way is visible when conditions are right.",
'Chiapas':"The best skies within a couple of hours' drive are dark rural skies, a solid backdrop for stargazing.",
'Colombian Andes':"The Colombian Andes have dark rural skies away from the cities, in the best spots within a couple of hours' drive.",
'Costa Rica':"The skies away from the towns are dark rural skies, with good views of the stars when the weather cooperates.",
'Dolomites':"The region's best skies are dark rural skies, good for observing the stars and the Milky Way.",
'El Chaltén & El Calafate':"The remote stretches of southern Patagonia have very dark skies, reachable outside the towns.",
'Nicaragua':"Nicaragua has dark rural skies within a couple of hours of the major towns, giving a solid view of the stars.",
'Okinawa':"The best skies are dark rural skies, dark enough to see the Milky Way clearly when the core is well placed.",
'Olympic National Park':"The best stargazing is along the remote coastal beaches and high up at Hurricane Ridge, where the sky is dark and rural.",
'Piedmont':"The best skies are found by driving into the higher Alps or the remote valleys, where the sky is fairly dark.",
'Puerto Rico':"The best stargazing is found in areas like the Cabo Rojo salt flats and the dry forests, where the sky is dark and rural.",
'Redwood National and State Parks':"Redwood National and State Parks have dark skies along the Northern California coast away from the towns.",
'Salar de Uyuni':"Salar de Uyuni has some of the darkest skies on Earth.",
'Samarkand & Bukhara':"The Kyzylkum Desert around Samarkand and Bukhara has very dark skies within a couple of hours' drive.",
'Seychelles':"Away from the resorts the sky is dark enough for good views of the stars and the Milky Way's bright core when it is well placed.",
'South Luangwa':"South Luangwa has exceptionally dark skies away from the lodges.",
'St Andrews & Fife':"St Andrews and the Fife coast have dark skies away from the towns.",
'Victoria Falls & Hwange':"Victoria Falls and the surrounding Hwange region have very dark skies away from the towns."}
OVBAD=[re.compile(p,re.I) for p in [r'\d+(\.\d+)?\s*(to|-|–)\s*\d+(\.\d+)?\s*(hours|percent|%)|\d+(\.\d+)?\s*(percent|%)|\d+(\.\d+)?\s+hours of (true )?dark|\b(\d+|six|seven|eight|nine|ten|eleven|twelve|thirteen)\s+hours\b',r'\btrue (night|darkness)\b',
 r'milky way[^.]{0,80}\b(evening|small hours|midnight|dawn|early (in the )?night)\b|\b(early (in the )?(evening|night)|evening|small hours|midnight|dawn)\b[^.]{0,60}milky way']]
NIGHT=re.compile(r'\b(nights?|darkness)\b[^.]{0,30}\b(short|shorter|shorten\w*|long|longer|lengthen\w*)\b|\b(short|shorter|long|longer)\s+nights?\b|\blength of the night\b|\bhours of (full )?darkness\b',re.I)
def offer_fix(s):
    s=re.sub(r'\boffers (visitors|travelers|stargazers|you|people|those|anyone)\b',r'gives \1',s)
    s=re.sub(r'\boffers\b','has',s); s=re.sub(r'\boffering\b','giving',s); s=re.sub(r'\boffered\b','gave',s); s=re.sub(r'\boffer\b','give',s); return s
def clean_overview(x,log):
    lat=places[x['id']]['lat']; g=x['gemini']; ss=sents(g['overview']); out=[]
    for s in ss:
        if re.search('bortle',s,re.I):
            new=BORTLE.get(x['name']); 
            if new: log.append((x['name'],'bortle',s,new)); s=new
            else: log.append((x['name'],'BORTLE UNMAPPED',s,'')); continue
        if any(rx.search(s) for rx in OVBAD) or (abs(lat)<47.5 and NIGHT.search(s)):
            log.append((x['name'],'drop',s,'')); continue
        s2=offer_fix(s)
        if s2!=s: log.append((x['name'],'offer',s,s2)); s=s2
        out.append(s)
    g['overview']=' '.join(out)
    if not out: log.append((x['name'],'EMPTY OVERVIEW',' '.join(ss),''))
if __name__=='__main__':
    d=json.load(open('sg-stage1.json')); log=[]
    for x in d:
        if x['gemini'].get('applicable'): clean_overview(x,log)
    json.dump(d,open('sg-stage2.json','w'),indent=1,ensure_ascii=False)
    import collections
    print(collections.Counter(l[1] for l in log))
    for l in log:
        if l[1] in('drop','EMPTY OVERVIEW','BORTLE UNMAPPED'): print(l[0],'|',l[1],'|',l[2][:200])
