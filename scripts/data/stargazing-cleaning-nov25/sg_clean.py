import json,re,copy,hashlib,sys
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
MONTH_WORDS=r'\b(january|february|march|april|june|july|august|september|october|november|december)\b|\bmay\b(?=\s+(and|to|through|until)|,)|\b(early|late|mid)[- ]?(spring|summer|autumn|fall|winter)\b'
places={x['id']:x for x in json.load(open('sg-places.json'))}
facts=json.load(open(R+'stargazing-all-facts-nov25.json'))
def parse(id):
    t=facts['stargazing|'+id]; d={}
    for line in t.split('\n'):
        if line.startswith("The sun's lowest height"): d['alt']=sunalt(places[id]['lat'])
        if line.startswith('Average cloud cover'): d['cloud']=[int(v) for v in re.findall(r'(?:%s) (\d+)'%'|'.join(MN),line)]
        if line.startswith('Recorded '):
            d['hazekind']='dust' if 'dust' in line.split(':')[0] else 'smoke'
            d['haze']=[MN.index(m)+1 for m in re.findall(r'(%s) \(cut'%'|'.join(MN),line)]
    return d
import math
MID=[15,46,74,105,135,166,196,227,258,288,319,349]
def sunalt(lat):
    out=[]
    for n in MID:
        dec=23.44*math.sin(math.radians((360/365)*(284+n))); la=abs(lat); d=dec if lat>=0 else -dec
        out.append(round((la+d-90)*10)/10)
    return out
def band(a): return 0 if a<-18 else 1 if a<-12 else 2 if a<-6 else 3 if a<0 else 4
def mw(lat,m):
    if abs(lat)<5: return 'eq'
    if m in(11,12,1): return 'no'
    well=(6,7,8) if lat>0 else (5,6,7,8)
    return 'well' if m in well else 'up'
def cband(c): return 0 if c<25 else 1 if c<40 else 2 if c<60 else 3 if c<80 else 4
CLOUD=[["Nights are mostly clear, so the stars show on most evenings out.","The sky is clear on most nights, a dependable time for stars.","Clear nights are the norm."],
["Most nights are clear enough for stars, with only the odd cloudy spell.","Skies are often clear, though some nights are lost to cloud.","Clear nights outnumber cloudy ones."],
["Cloud hides the stars on about half the nights, so a clear night takes some luck.","Clear and cloudy nights are about equally common.","Cloud spoils many nights, so allow a few tries."],
["Cloud covers the sky on most nights, and clear spells are brief.","Most nights are cloudy, so clear windows are worth taking.","Clear nights are uncommon."],
["Heavy cloud hides the stars on nearly every night.","Nearly every night is cloudy, and clear skies are rare.","The sky is rarely clear."]]
SKY={1:["Twilight lingers all night, but most stars still show.","The sky stays in twilight, yet most stars are still visible."],
 2:["Twilight lasts all night, so only the brightest stars and planets show.","Only the brightest stars and planets show through the night twilight."],
 3:["Twilight lasts all night, and no star shows at all.","The night is all twilight, and no star can be seen."],
 4:["The sun stays up all night, so no star shows at all.","With the sun up around the clock, no star can be seen."]}
MWT={'well':["The Milky Way's bright core is well placed.","The bright core of the Milky Way is well placed in the night sky.","The bright core of the Milky Way is well placed after dark.","The Milky Way's bright core is well placed for viewing."],'no':["The Milky Way's bright core is not up at night.","The bright core of the Milky Way is below the horizon all night.","The Milky Way's bright core stays below the horizon all night.","The bright core of the Milky Way is not up at night."]}
HAZE={'smoke':["Smoke haze dulls the sky.","Haze from burning dulls the stars."],'dust':["Dust haze dulls the sky.","Dust in the air dulls the stars."]}
BAD=[r'\d',r'\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen)\b[^.]{0,25}\b(hours?|percent)\b',r'\bhours? of\b',r'\bpercent\b|%',r'bortle',r'\btrue (night|darkness)\b',
 r'\b(nights?|darkness)\b[^.]{0,30}\b(short|shorter|shorten\w*|long|longer|lengthen\w*)\b|\b(short|shorter|long|longer)\s+nights?\b|\blength of the night\b',
 r'milky way[^.]{0,80}\b(evening|small hours|midnight|dawn|early (in the )?night)\b|\b(early (in the )?(evening|night)|evening|small hours|midnight|dawn)\b[^.]{0,60}milky way',
 r'\bmonths\b',r'\b(this|that|the same) (stretch|period|season|time of year)\b|\bthe (rest|remainder) of the (year|season)\b',MONTH_WORDS,
 r'\b(begins?|starts?|ends?|ceases|clears|opens|closes|winds down|tapers|eases|arrives?|arriving|returns?|returning|grows?|growing|lengthen\w*|shorten\w*|fades?|rolls? in|roll in|building|builds|increases?|decreases?|improves?|worsens?|drops?|dropping|rises?|rising|climbs?)\b',
 r'\b(eventually|gradually|slowly|toward the end|towards the end|later in)\b',r'\boffer(s|ing)?\b',r'never (gets? |get )?(fully |completely )?dark|never fully dark',r'\bif any\b']
BADRX=[re.compile(b,re.I) for b in BAD]
EXTRA=re.compile(r'meteor|perseid|geminid|leonid|lyrid|quadrantid|\broads?\b|\bpass(es)?\b|snow|\bclosed\b|closure|lodge|observatory|dark[- ]sky|national park|reserve|shuttle|\bdrive\b|\bhut\b|\bski(ing)?\b|\btrails?\b|\bcamp',re.I)
FULLMON=['january','february','march','april','may','june','july','august','september','october','november','december']
SKYWORDS=re.compile(r'\b(sky|skies|star|stars|cloud|clouds|cloudy|clear|clearest|overcast|dark|darkest|darkness|milky|visible|haze|hazy|smoke|fog|foggy|dim|bright|twilight)\b',re.I)
def named_months(s):
    out=set()
    for i,m in enumerate(FULLMON):
        if m=='may':
            if re.search(r'\bMay\b',s): out.add(5)
        elif re.search(r'\b'+m+r'\b',s,re.I): out.add(i+1)
    return out
def sents(t): return [s.strip() for s in re.split(r'(?<=[.!?])\s+',t) if s.strip()]
def good(s,single=False):
    for i,rx in enumerate(BADRX):
        if single and i in (9,10,11,12,13): continue   # month and transition wording is allowed in a one-month blurb
        if rx.search(s): return False
    return True
def maxlen(peak): return 180 if peak<4 else 260 if peak<6 else 320 if peak<8.5 else 326
def lvl(s,best):
    if s<0.05: return 'closed'
    r=s/best; return 'peak' if r>=.93 else 'good' if r>=.75 else 'fair' if r>=.5 else 'poor'
def spread_ok(vals):
    sp=max(vals)-min(vals)
    if sp<=0.5+1e-9: return True
    up=all(vals[i]>=vals[i-1]-.05 for i in range(1,len(vals))); dn=all(vals[i]<=vals[i-1]+.05 for i in range(1,len(vals)))
    return sp<=1.0+1e-9 and (up or dn)
def groups(x,d,lat):
    sc=x['gemini']['monthly_scores']; alt=d['alt']; cl=d['cloud']; hz=set(d.get('haze',[]))
    key=lambda m:(band(alt[m-1]),m in hz)
    out=[]; cur=[1]
    def ok(g,m):
        if key(g[-1])!=key(m): return False
        if abs(cl[g[-1]-1]-cl[m-1])>20 or max(cl[k-1] for k in g+[m])-min(cl[k-1] for k in g+[m])>30: return False
        return spread_ok([sc[k-1] for k in g+[m]])
    for m in range(2,13):
        if ok(cur,m): cur.append(m)
        else: out.append(cur); cur=[m]
    out.append(cur)
    # merge the wrap (Dec with Jan) when the first and last groups agree
    if len(out)>1:
        a,b=out[0],out[-1]; merged=b+a
        if key(a[0])==key(b[-1]) and all(key(m)==key(a[0]) for m in merged) and max(cl[k-1] for k in merged)-min(cl[k-1] for k in merged)<=30 and spread_ok([sc[k-1] for k in merged]):
            out=out[1:-1]+[merged]
    out.sort(key=lambda g:g[0]); return out
def build(x,seed):
    p=places[x['id']]; lat=p['lat']; d=parse(x['id']); g=x['gemini']; sc=g['monthly_scores']; best=max(sc)
    old=g['blurbs']; new=[]; used=set()
    gr=groups(x,d,lat)
    for gi,mm in enumerate(gr):
        single=len(mm)==1
        # extras kept from the old blurb that covers most of these months, once
        ob=max(old,key=lambda b:len(set(b['months'])&set(mm))); oi=id(ob); extras=[]
        if oi not in used:
            ss=[s for s in sents(ob['text']) if good(s,single) and EXTRA.search(s) and not SKYWORDS.search(s) and (named_months(s)<=set(mm) if single else not named_months(s))]
            if set(mm)<=set(ob['months']) or len(set(mm)&set(ob['months']))*2>=len(mm): extras=ss[:1]; used.add(oi)
        b0=band(d['alt'][mm[0]-1]); c=sum(d['cloud'][m-1] for m in mm)/len(mm); k=(seed+gi)
        parts=[]
        if b0>=1: parts.append(SKY[b0][k%2])
        if b0<=2 or True:
            if b0<=2: parts.append(CLOUD[cband(c)][k%3])
        sts={mw(lat,m) for m in mm}; status=sts.pop() if len(sts)==1 and b0<=1 else 'x'
        if status in MWT: parts.append(MWT[status][k%2])
        if d.get('haze') and mm[0] in d['haze']: parts.append(HAZE[d['hazekind']][k%2])
        parts+=extras
        txt=' '.join(parts)
        lim=maxlen(max(sc[m-1] for m in mm) if sc else 0)
        while len(txt)>lim and len(parts)>1: parts.pop(); txt=' '.join(parts)
        mx=max(sc[m-1] for m in mm)
        new.append(dict(months=mm,level=lvl(mx,best),text=txt))
    # make neighbours differ
    for i in range(1,len(new)):
        if new[i]['text']==new[i-1]['text'] and new[i]['level']==new[i-1]['level']:
            alt=new[i]['text'].replace('Nights are mostly clear','Most nights are clear'); new[i]['text']=alt if alt!=new[i]['text'] else new[i]['text']+' '
    return new
CAPFIX={'Norwegian Fjords':{5:0.9,6:0.0,7:0.4,8:2.1},'Greenland':{8:1.5}}  # months scored above the cap for their sky (scope sheet caps: no star 0.0, a few stars 0.5, brightest only 1.5)
if __name__=='__main__':
    import collections
    res=json.load(open(R+'stargazing-all-results-nov25.json')); out=copy.deepcopy(res)
    for x in out:
        if not x['gemini'].get('applicable'): continue
        if x['name']=='Okavango Delta':
            sc=x['gemini']['monthly_scores']
            for m,v in zip(range(5,10),[9.7,9.8,9.9,9.8,9.7]): sc[m-1]=v
            x['gemini']['best_months']=[7]
            x['gemini']['_note']='Gemini scored May to September exactly 10; Stargazing 10s are limited to the anchor list (src/lib/scoring/anchors.ts), so these are 9.7 to 9.9 with the same shape. 25 Nov 2026.'
        if x['name'] in CAPFIX:
            sc=x['gemini']['monthly_scores']
            for m,v in CAPFIX[x['name']].items(): sc[m-1]=v
            x['gemini']['_capfix']=CAPFIX[x['name']]
        seed=int(hashlib.md5(x['id'].encode()).hexdigest(),16)%7
        x['gemini']['blurbs_before']=x['gemini']['blurbs']; x['gemini']['blurbs']=build(x,seed)
    json.dump(out,open('sg-stage1.json','w'),indent=1,ensure_ascii=False)
    n=[len(x['gemini']['blurbs']) for x in out]; print(len(out),'cells; blurbs avg',sum(n)/len(n),'max',max(n))
