"""Round 2 of the Stargazing cleaning (26 Nov 2026), from the owner's comments on the review page.
Reads the round-1 result (sg-stage3.json = stargazing-full-results-nov25 as first published), writes sg-stage4.json.
 1. Bright-core sentences come out of every place that is not a real stargazing place: peak under 6, or peak under 6.5 and Gemini's own overview calls it modest.
 2. Where a blurb says a good thing and a bad thing about the sky, they are joined in one sentence ("..., but ...").
 3. Overviews that claim clear skies where the best months are 40 percent cloudy or worse lose the claim.
 4. Blurbs that end up identical next to each other are merged when the rules for a shared blurb still hold.
 5. Antarctic Peninsula becomes not applicable (the dark months are winter, when nobody can go).
"""
import json,re,copy,sys
from sg_clean import *
S3=sys.argv[1]; OUT=sys.argv[2]
d=json.load(open(S3)); log=[]
flat=[s for band in CLOUD for s in band]
def cband_of(s):
    for i,band_ in enumerate(CLOUD):
        if s in band_: return i
    if s.startswith('Most nights are clear'): return 0
    return None
def mw_kind(s):
    for k,v in MWT.items():
        if s in v: return k
    return None
CORE=re.compile(r'\bcore\b',re.I)
POL={0:1,1:1,2:0,3:-1,4:-1}   # cloud sentence polarity (band 2: "about equally common" is neutral, the other two lean bad)
def pol(cs):
    if cs in CLOUD[2]: return 0 if cs==CLOUD[2][1] else -1
    return POL[cband_of(cs)]
def lc(s): return s[0].lower()+s[1:]
def join(c,m,cb,mk):
    cp=pol(c); mp=1 if mk=='well' else -1
    cs=c.rstrip('.'); ms=m.rstrip('.')
    if cp==-1 and mp==1:  return ms+', but '+lc(cs)+'.'      # the owner's wording: core first, then the clouds
    if cp==1 and mp==-1:  return cs+', but '+lc(ms)+'.'
    if cp==0 and mp==-1:  return cs+', though '+lc(ms)+'.'
    return None   # same direction (both good or both bad): two plain sentences
# Overview rewrites. None drops the sentence.
OVR={ # core sentences in places that are not real stargazing places
'Amsterdam':{"The Milky Way's bright core is well placed from March to October.":None},
'Bali':{"The Milky Way's bright core is well placed from about May to August.":None},
'Basque Country':{"Summer brings the clearest nights and the chance to see the bright core of the Milky Way.":"Summer brings the clearest nights."},
'Bordeaux':{"The best nearby areas give skies dark enough to see many stars and the Milky Way's bright core during the warmer months.":"The best nearby areas give skies dark enough to see many stars during the warmer months."},
'Buenos Aires':{"Away from the urban glow, the stars become visible, and the Milky Way's bright core can be seen during the cooler months.":"Away from the urban glow, the stars become visible."},
'Cape Cod & the Islands':{"The Milky Way's bright core is visible during the warmer months, though coastal clouds often roll in at night.":"Coastal clouds often roll in at night."},
'Chicago':{"Even then, the skies remain moderately light-polluted, though the Milky Way's bright core can be spotted on clear summer nights.":"Even then, the skies remain moderately light-polluted."},
'Colombian Andes':{"When the sky does clear, the Milky Way's bright core is well placed from March to October.":None},
'Cotswolds':{"Visitors can find the darkest spots in the rural hills and valleys, where the Milky Way's bright core is visible on clear nights from spring to early autumn.":"Visitors can find the darkest spots in the rural hills and valleys."},
'Ecuadorian Andes':{"The bright core of the Milky Way is well placed from March to October, with the driest conditions arriving in the middle of the year.":"The driest conditions come in the middle of the year."},
'Faroe Islands':{"The best viewing is during the long winter nights, when the Milky Way's bright core is not up but the surrounding stars are visible.":"The best viewing is during the long winter nights, when the stars are visible."},
'Ghana':{"The Milky Way's bright core is well placed from March to October, but the wet season often hides the stars.":"The wet season often hides the stars."},
'Guatemala':{"The Milky Way's bright core is well placed from spring through early fall.":None},
'Hong Kong':{"The Milky Way's bright core is well placed from March to October, though summer clouds often hide the stars.":"Summer clouds often hide the stars."},
'Hudson Valley':{"The region is best visited in the warmer months when the Milky Way's core is visible.":"The region is best visited in the warmer months."},
'Malaysian Borneo':{"The Milky Way's bright core is well placed from March to October, though finding a clear night to see it requires patience.":"Finding a clear night takes patience."},
'Napa & Sonoma':{"Summer brings the clearest skies and the best views of the Milky Way's bright core.":"Summer brings the clearest skies."},
'New York City':{"These areas give a modest view of the stars and the Milky Way's bright core during the warmer months.":"These areas give a modest view of the stars during the warmer months."},
'Palawan':{"The Milky Way's bright core is above the horizon from March to October.":None},
'Paris':{"The Milky Way's bright core is visible during the warmer months.":None},
'Phuket & the Andaman Coast':{"The best skies are found away from the main resort towns, where the Milky Way's bright core can be seen during the clearer months.":"The best skies are found away from the main resort towns."},
'Piedmont':{"Late summer provides the clearest nights and the best chance to see the bright core of the Milky Way.":"Late summer provides the clearest nights."},
'Prague':{"The best stargazing happens outside the city limits, where the Milky Way's bright core is visible during the warmer months.":"The best stargazing happens outside the city limits."},
'Raja Ampat':{"When the skies do clear, the Milky Way's bright core is well placed from May to August.":None},
'Seoul':{"The Milky Way's bright core is visible in the warmer months, though summer clouds and spring dust often hide the stars.":"Summer clouds and spring dust often hide the stars."},
'Sri Lanka':{"The bright core of the Milky Way is well placed from March to October.":None},
'Tierra del Fuego':{"The long nights from May to August provide the best opportunities, especially for viewing the bright core of the Milky Way.":"The long nights from May to August provide the best opportunities."},
'Torres del Paine':{"The best viewing happens during the longer nights from May to August, when the bright core of the Milky Way is well placed.":"The best viewing happens during the longer nights from May to August."},
'Venice':{"The best nearby areas give skies dark enough to see the Milky Way's bright core during the clearer summer months.":"The best nearby areas give skies dark enough to see many stars during the clearer summer months."},
'Vienna':{"The Milky Way's bright core is well placed from March to October.":None},
'Scottish Highlands & Isle of Skye':{"The best stargazing happens in early spring when astronomical darkness (the sun more than 18 degrees below the horizon) lasts long enough and the Milky Way's bright core is well placed.":"The best stargazing happens in early spring when astronomical darkness (the sun more than 18 degrees below the horizon) lasts long enough."},
# 'modest' places a little above the line (peak 6.0 to 6.5, called modest by Gemini): same rule
'Amalfi Coast':{"The best views come in late summer when the skies are mostly clear and the Milky Way's bright core is well placed.":"The best views come in late summer."},
'Aruba':{"The Milky Way's bright core is well placed from March to October.":None},
'Barbados':{"The island's best skies are found in the less developed eastern and northern parishes, where the Milky Way's bright core can be seen during the warmer months.":"The island's best skies are found in the less developed eastern and northern parishes."},
'Charleston & Savannah':{"The sky is dark enough to see the Milky Way's bright core during the warmer months, though humidity and coastal clouds often soften the view.":"The sky is dark enough for stargazing during the warmer months, though humidity and coastal clouds often soften the view."},
'Colombian Caribbean':{"The best skies within a couple of hours' drive reach a moderate darkness, where the Milky Way's bright core can be seen when well placed.":"The best skies within a couple of hours' drive reach a moderate darkness."},
# overview said clear skies where the best months are 40 percent cloudy or worse
'Acadia National Park':{"The best conditions are in the fall when the skies are darkest and mostly clear.":"The best conditions are in the fall, when the skies are darkest."},
'Bavaria & Munich':{"The best stargazing happens in late summer and early fall when nights are longer and skies are often clearer.":"The best stargazing happens in late summer and early fall."},
'Budapest':{"Late summer and early fall provide the best balance of clear skies and long nights.":"Late summer and early fall are the best time for stargazing."},
'Cambodia':{"The best stargazing is found in the dry season, when the skies are mostly clear.":"The best stargazing is found in the dry season."},
'Champagne':{"September has the best balance of clear skies and long nights.":"September is the best month for stargazing."},
'Cusco & Sacred Valley':{"The best conditions align with the dry season, when the skies are mostly clear.":"The best conditions align with the dry season."},
'Great Barrier Reef':{"The skies are mostly clear during this time, allowing for excellent views of the stars.":None},
'London':{"The South Downs National Park has mostly clear views of the stars away from the urban glow.":"The South Downs National Park gives open views of the stars away from the urban glow."},
'Marlborough & Abel Tasman':{"Visitors can find mostly clear nights away from the towns to view the stars.":"Visitors can find dark skies away from the towns to view the stars."},
'Nicaragua':{"The best stargazing happens during the dry season when the skies are mostly clear.":"The best stargazing happens during the dry season."},
'North Island':{"Visitors can find mostly clear nights to view the stars, especially along the eastern coast and on Great Barrier Island.":"Visitors can find dark skies to view the stars, especially along the eastern coast and on Great Barrier Island."},
'Paris2':{"The best stargazing happens in late summer and early fall when the nights lengthen and the weather is often mostly clear.":"The best stargazing happens in late summer and early fall."},
'Provence':{"The region's dry climate helps keep nights mostly clear, especially in late summer and early fall.":"The region's dry climate helps, especially in late summer and early fall."},
'Black Forest':{"The best viewing happens in late summer and early fall when the skies are often clear and the nights grow longer.":"The best viewing happens in late summer and early fall."},
}
OVR['Paris'].update(OVR.pop('Paris2'))
modest=re.compile(r'\bmodest\b',re.I)
for x in d:
    g=x['gemini']
    if x['name']=='Antarctic Peninsula':
        g['_was']={'monthly_scores':g['monthly_scores'],'overview':g['overview']}
        g['applicable']=False
        g['na_reason']="The Antarctic Peninsula has some of the darkest skies on Earth, but the months when it is dark enough to see stars are the southern winter, when the peninsula is closed to visitors. Cruises run in the southern summer, when the sky is bright, so stargazing here is not something a traveler can plan."
        log.append((x['name'],'N/A')); continue
    if not g.get('applicable'): continue
    sc=g['monthly_scores']; pk=max(sc); best=max(sc)
    weak = pk<6 or (pk<6.5 and modest.search(g['overview']))
    # 1/3: overview
    for old,new in OVR.get(x['name'],{}).items():
        assert old in g['overview'],(x['name'],old,g['overview'])
        g['overview']=(g['overview'].replace(old,new) if new else g['overview'].replace(old,'')).replace('  ',' ').strip()
        log.append((x['name'],'overview',old,new))
    if weak and CORE.search(g['overview']): print('CORE LEFT IN OVERVIEW',x['name'],g['overview'])
    # 1/2: blurbs
    p=parse(x['id']); lat=places[x['id']]['lat']
    nb=[]
    for b in g['blurbs']:
        ss=sents(b['text'].strip()); out=[]; i=0
        # find the cloud sentence and the core sentence
        cl=[(k,s) for k,s in enumerate(ss) if cband_of(s) is not None]; mwi=[(k,s) for k,s in enumerate(ss) if mw_kind(s)]
        if mwi and weak:
            k,s=mwi[0]; ss=[t for j,t in enumerate(ss) if j!=k]; log.append((x['name'],'core dropped',s))
        elif mwi and cl:
            (ck,cs),(mk,ms)=cl[0],mwi[0]
            lim=maxlen(max(sc[m-1] for m in b['months']))
            joined=join(cs,ms,cband_of(cs),mw_kind(ms))
            if joined is None: out=None
            if joined is None: b=dict(b); b['text']=' '.join(ss); nb.append(b); continue
            ss2=ss[:ck]+[joined]+[t for t in ss[ck+1:] if t not in(ms,)]  # keeps order: sky, joined, haze, extras
            ss2=[t for t in ss2]
            txt=' '.join(ss2)
            if len(txt)>lim: ss=[t for t in ss if t!=ms]; log.append((x['name'],'core dropped for length',ms))
            else: ss=ss2; log.append((x['name'],'joined',joined))
        b=dict(b); b['text']=' '.join(ss).strip(); nb.append(b)
    g['blurbs']=nb
    # 4: merge identical neighbours
    def key(m): return (band(p['alt'][m-1]) if 'alt' in p else 0, m in set(p.get('haze',[])))
    changed=True
    while changed:
        changed=False
        for i in range(len(g['blurbs'])):
            for j in range(len(g['blurbs'])):
                if i==j: continue
                A,B=g['blurbs'][i],g['blurbs'][j]
                if A['text']!=B['text']: continue
                if A['months'][-1]%12+1==B['months'][0]: mm=A['months']+B['months']
                else: continue
                if len({key(m) for m in mm})>1: continue
                cv=[p['cloud'][m-1] for m in mm]
                if max(cv)-min(cv)>30: continue
                if not spread_ok([sc[m-1] for m in mm]): continue
                mx=max(sc[m-1] for m in mm)
                new=dict(months=mm,level=lvl(mx,best),text=A['text'])
                g['blurbs']=[b for k,b in enumerate(g['blurbs']) if k not in(i,j)]+[new]; log.append((x['name'],'merged',mm)); changed=True; break
            if changed: break
    g['blurbs'].sort(key=lambda b:b['months'][0])
json.dump(d,open(OUT,'w'),indent=1,ensure_ascii=False)
import collections
print(collections.Counter(l[1] for l in log))
json.dump([list(map(str,l)) for l in log],open('sg-round2-log.json','w'),indent=1,ensure_ascii=False)
