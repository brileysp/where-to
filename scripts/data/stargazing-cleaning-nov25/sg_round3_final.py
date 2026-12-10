"""Round 3 orchestrator (26 Nov 2026). stage5a (overviews with Gemini's wording back) -> her own overview edits -> city ceiling -> blurbs rebuilt -> sg-stage5.json."""
import json,re,sys,subprocess
from sg_clean import R,places
IN,OUT=sys.argv[1],sys.argv[2]
d=json.load(open(IN)); by={x['id']:x for x in d}
facts=json.load(open(R+'stargazing-all-facts-nov25.json'))
notes=json.load(open(R+'stargazing-full-notes-nov25.json'))
def addnote(i,txt):
    nt=notes.get(i,{}); w=nt.get('why','')
    if txt in w: return
    notes[i]={**nt,'why':(w+' ' if w else '')+txt}
# 1. the owner's own overview edits (pasted into her notes on the review page, 26 Nov 2026). Her words are used exactly.
own=json.load(open(R+'stargazing-owner-overviews-nov26.json'))
for i,t in own.items():
    by[i]['gemini']['overview']=t
print(len(own),'overviews replaced by her own wording')
FIX={ # places where the clear-night share contradicts the overview, or where the city ceiling made the core sentence unwelcome
 'Everglades National Park':[(", when skies are mostly clear.",".")],
 'Mendoza':[("very dark, clear skies where","very dark skies where")],
 'Mongolia':[("keep the air thin and mostly clear, though","keep the air thin and dry, though")],
 'Rio de Janeiro':[("offer mostly clear views where","offer open views where")],
 'Athens':[("where the stars and the Milky Way's bright core can be seen","where the stars can be seen")],
 'Mexico City':[(", particewlarly","")],
 'Rome':[(" and the bright core of the Milky Way is well placed.",".")],

 'Argentine Lake District':[("Summer brings the clearest nights.","December to February brings the clearest nights.")],
 'Queenstown':[("occur in autumn, with moderate cloud cover.","occur from March to May, with moderate cloud cover.")],
 'St Andrews & Fife':[(" when nights are dark and the Milky Way's core is well placed."," when nights are dark.")],
 'Tokyo & Kyoto':[("dark enough to see the Milky Way's bright core during the clearer seasons","dark enough to see many stars during the clearer seasons")],
}
FIX['Mexico City']=[(", particularly when the bright core of the Milky Way becomes visible in spring.",".")]
nm={x['name']:x for x in d}
for n,fs in FIX.items():
    if nm[n]['id'] in own: continue   # her own wording is used exactly (27 Nov 2026: Mongolia, Mexico City pasted)
    g=nm[n]['gemini']
    for old,new in fs:
        assert old in g['overview'],(n,old,g['overview']); g['overview']=g['overview'].replace(old,new)
# 2. a city whose own sky is washed out and whose best sky is only a generic drive away (Bortle 4, no certified dark-sky place) is compressed above 5.0 (she: "should not score this high")
def bortle(i): return int(re.search(r'Bortle class (\d)',facts['stargazing|'+i]).group(1))
tick=lambda i:'certified dark-sky place yes' in facts['stargazing|'+i]
CITY=re.compile(r"(city|cities'?|urban|metropol)[^.]{0,60}(washed|wash out|light pollution|bright)|washed[- ]out|bright city lights",re.I); DRIVE=re.compile(r'two[- ]hour|couple of hours|drive|day trip|hours? (?:north|south|east|west)|\d+ (?:miles|minutes)',re.I)
EXCL={'Hudson Valley','Nice & the French Riviera','Cape Town','Quebec City & Montreal','Dubai','Tbilisi & the Caucasus','Sydney','Lisbon','Edinburgh','Bavaria & Munich'}
changed=[]
for x in d:
    g=x['gemini']
    if not g.get('applicable') or x['name'] in EXCL: continue
    sc=g['monthly_scores']; pk=max(sc)
    if bortle(x['id'])==4 and not tick(x['id']) and pk>5.0 and CITY.search(g['overview']) and DRIVE.search(g['overview']):
        new=5.0+(pk-5.0)*0.4; f=new/pk
        g['_cityCap']={'old':sc,'rule':'Bortle 4, no certified dark-sky place, city sky washed out: peak compressed above 5.0 by 60 percent (26 Nov 2026)'}
        g['monthly_scores']=[round(v*f,1) for v in sc]; g['best_months']=[m+1 for m,v in enumerate(g['monthly_scores']) if v==max(g['monthly_scores'])][:3]
        changed.append((x['name'],pk,max(g['monthly_scores']))); addnote(x['id'],f"City ceiling (owner, on Bordeaux): peak {pk} lowered to {max(g['monthly_scores'])}; every month scaled by the same factor, order unchanged.")
print('city ceiling:',changed)

# 2b. the same for the big cities whose best sky is Bortle 5 or worse (owner, on Chicago: "Score seems too high"; 27 Nov 2026): peak compressed above 2.5 by 60 percent, order unchanged
for x in d:
    g=x['gemini']
    if not g.get('applicable') or x['name'] in EXCL or '_cityCap' in g: continue
    sc=g['monthly_scores']; pk=max(sc)
    if bortle(x['id'])>=5 and not tick(x['id']) and pk>2.5 and ((CITY.search(g['overview']) and DRIVE.search(g['overview'])) or x['name'] in ('Beijing & Great Wall','Hong Kong')):
        new=2.5+(pk-2.5)*0.4; f=new/pk
        g['_cityCap']={'old':sc,'rule':'Bortle 5 or worse, no certified dark-sky place, city sky washed out: peak compressed above 2.5 by 60 percent (27 Nov 2026)'}
        g['monthly_scores']=[round(v*f,1) for v in sc]; changed.append((x['name'],pk,max(g['monthly_scores'])))
        addnote(x['id'],f"City ceiling (owner, on Chicago: score too high): peak {pk} lowered to {max(g['monthly_scores'])}; every month scaled by the same factor, order unchanged.")
print('big-city ceiling:',[c for c in changed if c[1]<5.0])
# 2c. Venice (owner, 28 Nov 2026): "lower the peak, we should not count dolomites here as they have their own place". With no dark place of its own named, Venice is treated like the big cities with no dark site:
# peak compressed above 2.5 by 60 percent, measured from its original Gemini peak, order unchanged.
for x in d:
    if x['name']=='Venice':
        g=x['gemini']; old=g['_cityCap']['old'] if '_cityCap' in g else g['monthly_scores']; pk=max(old); f=(2.5+(pk-2.5)*0.4)/pk
        g['_cityCap']={'old':old,'rule':'Venice: the Dolomites have their own place, so no dark site is counted; peak compressed above 2.5 by 60 percent (28 Nov 2026)'}
        g['monthly_scores']=[round(v*f,1) for v in old]; print('Venice:',pk,'->',max(g['monthly_scores']))
# 3. re-rank (owner: "yes", 26 Nov 2026): places that score 6 or more at their peak although fewer than 30 percent of the nights in their best months are clear.
# Across the batch, peak = 8.19 - 1.14 x Bortle class + 4.26 x share of clear nights explains 77 percent of the variation. These 16 sat 0.4 to 1.9 above that line; each peak is lowered to the line plus 0.3, every month scaled by the same factor.
RERANK={'El Chaltén & El Calafate':6.7,'Galápagos Islands':7.1,'Tasmania':7.1,'Marlborough & Abel Tasman':6.2,'Vietnam':5.8,'Bhutan':6.1,'Fiji':6.9,'Maasai Mara & Amboseli':7.2,'Wales':5.8,'Lofoten Islands':5.7,'Hokkaido':6.0,'Cornwall':6.1,'St Andrews & Fife':5.7,'Taiwan':6.2,'Uganda':7.1,'Queenstown':7.3}
for x in d:
    if x['name'] in RERANK:
        g=x['gemini']; sc=g['monthly_scores']; pk=max(sc); f=RERANK[x['name']]/pk
        g['_rerank']={'old':sc,'rule':'peak lowered to the batch line (8.19 - 1.14 x Bortle + 4.26 x clear-night share) plus 0.3, because fewer than 30 percent of nights are clear (26 Nov 2026)'}
        g['monthly_scores']=[round(v*f,1) for v in sc]
        mm=max(g['monthly_scores']); g['best_months']=[m+1 for m,v in enumerate(g['monthly_scores']) if v==mm][:3]
        addnote(x['id'],f"Re-ranked (owner: yes): peak {pk} lowered to {mm}. Fewer than 30 percent of its nights are clear, and places with that darkness and that much cloud score lower across the batch. Every month scaled by the same factor, order unchanged.")
gl=[x for x in d if x['name']=='Glacier & Waterton Lakes'][0]; g=gl['gemini']; old=g['monthly_scores'][5]
g['_capexception']={'old':old,'rule':'June sits at sun -17.9, 0.1 degree short of fully dark, so the 3.0 cap for "most stars still show" would be a cliff; landed at 5.9, below May (7.3) and well below July (9.4).'}
g['monthly_scores'][5]=5.9
addnote(gl['id'],"June lowered from 7.1 to 5.9 (owner: my call). The sun's lowest height in June is -17.9 degrees, 0.1 short of fully dark, so the cap for a month where most stars still show (3.0) would be a cliff; 5.9 sits below May (7.3) and well below July (9.4).")
# 4. ceiling (owner, on Rome, 28 Nov 2026, standard W53): a city whose own sky is washed out and whose dark skies are elsewhere never peaks above 5.0.
# The listed places are scaled so the peak lands between 4.3 and 4.9 (never exactly 5.0: whole-number peaks are limited across the batch); order of the old peaks is kept,
# and the peak is the candidate that leaves the fewest months ending in .0 or .5. Every month is scaled by the same factor. The ceiling runs before the blurbs are built,
# so a place that falls under 6 loses its bright-core lines (owner rule, 26 Nov 2026).
capids=json.load(open(R+'stargazing-city-peak-cap-nov28.json'))
cands=[4.9,4.8,4.7,4.6,4.4,4.3]; floor=min(cands); capped=[]
todo=sorted([x for x in d if x['id'] in capids and max(x['gemini']['monthly_scores'])>5.0],key=lambda x:max(x['gemini']['monthly_scores']))
prev=floor
for x in todo:
    g=x['gemini']; sc=g['monthly_scores']; pk=max(sc)
    best=None
    for c in sorted([c for c in cands if c>=prev]):
        vals=[round(v*c/pk,1) for v in sc]; bad=sum(1 for v in vals if round(v*10)%5==0)
        if best is None or bad<best[0]: best=(bad,c,vals)
    if best is None: best=(0,prev,[round(v*prev/pk,1) for v in sc])
    prev=best[1]
    g['_peakCap']={'old':sc,'rule':capids[x['id']]}; g['monthly_scores']=best[2]
    mm=max(best[2]); g['best_months']=[m+1 for m,v in enumerate(best[2]) if v==mm][:3]
    capped.append((x['name'],pk,mm))
print('peak ceiling (W53):',capped)
# 5. graduated by distance (owner, 28 Nov 2026): 30 minutes or less leaves the score, an hour lowers it a hair, an hour and a half a bit, every month by the same factor (mirror of distanceScoreFactor in rules.ts).
def dfactor(h):
    if h<=0.5: return 1.0
    if h<=1: return 1-0.03*(h-0.5)/0.5
    if h<=1.5: return 0.97-0.07*(h-1)/0.5
    return max(0.8,0.9-0.1*(h-1.5)/0.5)
trav=json.load(open(R+'stargazing-dark-sky-travel-hours-nov28.json')); graded=[]
for x in d:
    t=trav.get(x['id'])
    if not t or x['id'] in capids: continue
    g=x['gemini']; sc=g['monthly_scores']; f=dfactor(t['hours'])
    g['_distanceFactor']={'old':sc,'hours':t['hours'],'factor':round(f,4),'spot':t['spot'],'source':t['source']}
    ns=[round(v*f,1) for v in sc]
    # too many months ending in .0 or .5 would clump the batch's digits (limit 40 percent of a place's months): nudge the extra ones down 0.1, never the peak month
    ends=[i for i,v in enumerate(ns) if round(v*10)%5==0 and v!=max(ns)]
    for i in ends[max(0,4-sum(1 for v in ns if round(v*10)%5==0 and v==max(ns))):]: ns[i]=round(ns[i]-0.1,1)
    g['monthly_scores']=ns; graded.append((x['name'],t['hours'],max(sc),max(g['monthly_scores'])))
print('distance factor:',graded)
json.dump(notes,open(R+'stargazing-full-notes-nov25.json','w'),indent=1,ensure_ascii=False)
json.dump(d,open('sg-stage5b.json','w'),indent=1,ensure_ascii=False)
subprocess.run(['python3','sg_round3_blurbs.py','sg-stage5b.json',OUT],check=True)
