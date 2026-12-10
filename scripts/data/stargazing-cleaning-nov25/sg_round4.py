"""Round 4, month blurbs (27 Nov 2026), after the owner's comment on the Canary Islands:
"every single month blurb in the cleaned text sounds the same, cloudy nights outnumber clear, basically. what a depressing and unhelpful way to frame that.
 the gemini blurb said it much better, 'skies are at their clearest'... why did you rewrite it the way you did?"
What went wrong: in round 3 I threw away Gemini's blurbs and wrote every month from templates and one measured number (share of clear nights at one representative point).
That broke my own standard W45 (keep everything that passes the rules), flattened every place into the same few sentences, and framed every cloud sentence as an absolute count,
which is gloomy and wrong for places like the Canary Islands whose best sites sit above the clouds.
This round starts from Gemini's own blurbs again. Each sentence is split into clauses; only the clause that breaks a rule is removed (a night-length remark near the equator,
a month name in a shared blurb, a change word, a core sentence for a place that is not a real stargazing place, and so on). Gemini's groups are kept and split only where a rule
needs it (months that are not neighbors, scores too far apart, a different sky, a different state of the core). The core sentence is written from the astronomy, as before.
A sentence is added only when Gemini's text leaves a group with no statement about cloud or sky, and that sentence is relative to the place ("skies are at their clearest here")."""
import json,re,sys,hashlib,collections
from sg_clean import *
IN,OUT=sys.argv[1],sys.argv[2]
raw={x['id']:x for x in json.load(open(R+'stargazing-all-results-nov25-gemini-raw-all200.json'))}
clearf=json.load(open(R+'stargazing-night-clear-nov26.json'))
MONTHS_ONLY={'AUS','NZL','ZAF','NAM','BWA','ZWE','ZMB','MOZ','MDG','MUS','AGO','MWI','LSO','SWZ','ARG','CHL','URY','PRY','BOL','PER','BRA','ECU','FLK','ATA','FJI','PYF','WSM','TON','COK','NCL','VUT','SLB','PNG','REU','SYC','TZA','KEN','RWA','UGA','COD','IDN','TLS'}
SEASON=re.compile(r'\b(spring|summer|autumn|winter)\b|\b(in|the|during|late|early) fall\b|\bFall\b',re.I)
NIGHT=re.compile(r'\b(nights?|darkness)\b[^.]{0,30}\b(short|shorter|shorten\w*|long|longer|lengthen\w*)\b|\b(short|shorter|long|longer)\s+nights?\b|\blength of the night\b|\bhours of (full |astronomical |true )?(darkness|dark)\b',re.I)
FIG=[re.compile(p,re.I) for p in [r'\d',r'\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen)\b[^.]{0,25}\b(hours?|percent)\b',r'\bhours? of\b',r'\bpercent\b|%',r'bortle',r'\btrue (night|darkness)\b',r'\bif any\b']]
MWTIME=re.compile(r'milky way[^.]{0,80}\b(evening|small hours|midnight|dawn|early (in the )?night)\b|\b(early (in the )?(evening|night)|evening|small hours|midnight|dawn)\b[^.]{0,60}milky way',re.I)
CORE=re.compile(r'\bcore\b|galactic cent',re.I)
PROMO=re.compile(r'\bboasts?\b|world[- ]class|unparalleled|stunning|incredible|spectacular|breathtaking|paradise|unforgettable|legendary',re.I)
FILLER=re.compile(r'year[- ]round|all year|throughout the year|every season|all seasons|regardless of|\bconsistent(ly)?\b',re.I)
GROUPTALK=re.compile(r'\bmonths\b|\b(this|that|the same) (stretch|period|season|time of year)\b|\bthe (rest|remainder) of the (year|season)\b',re.I)
TRANS=re.compile(r'\b(begins?|starts?|ends|ceases|clears|opens|closes|winds down|tapers|eases|arrives?|arriving|returns?|returning|rolls? in|builds?|building|fades?|improves?|worsens?|rises?|rising|grows?|growing|increases?|decreases?|lengthen\w*|shorten\w*|closes)\b|\b(eventually|gradually|slowly|toward the end|towards the end|later in)\b|\bas (?:the )?(?:autumn|fall|winter|summer|spring|season|year|month)s? (?:progress|advance|continue|wear)\w*|\bprogress(?:es)?\b|\bby (early|mid|late)[- ]?(spring|summer|autumn|fall|winter|season)\b|\bas the (season|summer|spring|autumn|fall|winter)s? (progress|advance|go on|goes on|continue)\w*',re.I)
NEVERDARK=re.compile(r'never (gets? |get )?(fully |completely )?dark|never fully dark',re.I)
SUBST=[(r'\bwhen the (sky|skies|clouds?) clears?\b','on clear nights'),(r'\bwhen the weather clears\b','when the weather is clear'),(r'\bwhen (the )?clouds? (part|break)s?\b','on clear nights'),(r'\bwhen the clouds? lifts?\b','on clear nights'),(r'\bwhen the sky does clear\b','on clear nights')]
# rewrites that keep what a clause says while removing the word that breaks a rule (used for shared blurbs, where change words, month talk and seasons are not allowed)
def _be(noun): return 'are' if re.search(r'(clouds|rains)$',noun,re.I) else 'is'
def _lighter(m): return f"{m.group(1)} {_be(m.group(1))} {(m.group(2) or '').strip()+' ' if m.group(2) else ''}lighter"
def _heavier(m): return f"{m.group(1)} {_be(m.group(1))} {(m.group(2) or '').strip()+' ' if m.group(2) else ''}heavier"
ADV=r'(?:\s+(slightly|somewhat|a little|steadily))?'
def SEASONSUB(b,a): return isinstance(a,str) and ('winter|summer|spring|autumn' in a)
SUBST2=[(r'^These months (offer|bring|provide|have) ','Expect '),(r'\bThese are the (best|clearest|darkest|driest) months for ','These are the \\1 nights for '),
 (r'\b(cloud cover|clouds?|the clouds|rain|rains|the rains|the monsoon rains?|the monsoon) (?:begins?|starts?) to (?:break up|thin|thin out|clear|lift|ease|fade)'+ADV+r'\b',_lighter),
 (r'\b(cloud cover|clouds?|the clouds) (?:begins?|starts?) to (?:increase|build|return|roll in|thicken)'+ADV+r'\b',_heavier),
 (r'\b(cloud cover|clouds?|the clouds) (?:increases?|builds?|returns?|thickens?)'+ADV+r'\b',_heavier),(r'\b(cloud cover|clouds?|the clouds) (?:decreases?|eases|fades|breaks up|thins out)'+ADV+r'\b',_lighter),
 (r'\b(the )?skies (?:slowly |gradually )?(?:begin|start)s? to clear\b','the skies are clearer'),
 (r'\b(winter|summer|spring|autumn) (?=clouds?|cloud cover|rains?|storms?|haze|smoke|fog|skies)',''),(r'\b(?:during|in) (?:the )?(?:winter|summer|spring|autumn)( months)?,? ','')]
CLOUDY=re.compile(r'cloud|clear|overcast|cloudy|rain|monsoon|storm|fog\b|foggy|mist|sky is|skies (are|is)|dry\b',re.I)
HAZEW=re.compile(r'haze|hazy|smoke|dust|burning|fog\b',re.I)
TWI=re.compile(r'twilight|sun (stays|is) up|midnight sun',re.I)
GOODX=re.compile(r'clear nights are the norm|clear nights outnumber|mostly clear|clear on most nights|skies are often clear|most nights are clear|nights are mostly clear|at their clearest|almost entirely clear|very little cloud|good for stargazing|stargazing is good|at their best|best skies|clearest skies',re.I)
BADX=re.compile(r'most nights are cloudy|clear spells are brief|clear nights are uncommon|rarely clear|every night is cloudy|on about half the nights|cloud spoils many|heavy cloud hides|clouds? often|cloud covers the sky|cloudy nights outnumber|clear nights are less common|some clouds?|clouds? (may|can) \w+|cloud (blocks|obscures|hides)|obscur\w*|persistent cloud|cloud (gets )?in the way|many nights remain overcast|stargazing is difficult',re.I)
POS=re.compile(r'clearest|mostly clear|clear (nights|skies)|skies? (are|is|remain|stay)s? (often |mostly |generally |reasonably |very |largely )?clear|dry\b|excellent|dependable|reliable|best',re.I)
NEG=re.compile(r'cloud|overcast|obscur|hides?|hidden|rain|monsoon|storm|haze|smoke|dust|fog|frequent|heavy|rare',re.I)
def lc(t): return t[0].lower()+t[1:]
def viol(c,ctx):
    if CORE.search(c): return 'core'
    if any(f.search(c) for f in FIG): return 'figures'
    if PROMO.search(c): return 'promo'
    if FILLER.search(c): return 'filler'
    if MWTIME.search(c): return 'mwtime'
    if NIGHT.search(c) and abs(ctx['lat'])<47.5: return 'night'
    if GROUPTALK.search(c): return 'group'
    if ctx['monthsonly'] and SEASON.search(c): return 'season'
    nm=named_months(c)
    if nm and (ctx['multi'] or not nm<=set(ctx['months'])): return 'month'
    if ctx['multi'] and TRANS.search(c): return 'transition'
    if ctx['low'] and NEVERDARK.search(c): return 'neverdark'
    return None
SPLIT=re.compile(r'(;\s+|\s+and\s+(?=(?:the|a|an|cloud|clouds|skies|sky|nights?|temperatures?|wildfire|smoke|haze|dust|clear|most|many|some|it|they)\b[^,.;]*\b(?:is|are|remain|remains|stay|stays|can|may|often|become|becomes|gets?|shows?|drops?|lingers?)\b)|,\s+(?=(?:though|but|while|although|whereas|yet|and|with|which|when|so|before|until|as|offering|providing|making|allowing|giving|revealing|showing|ensuring|creating|leaving|bringing|including|featuring|thanks|where|since|because)\b))')
LEAD=re.compile(r'^(though|but|while|although|whereas|yet|and|so)\s+',re.I)
def repair(sentence,ctx):
    s=sentence.strip()
    for a,b in SUBST: s=re.sub(a,b,s,flags=re.I)
    if ctx['multi'] or ctx['monthsonly']:
        for a,b in SUBST2:
            if not ctx['multi'] and not SEASONSUB(b,a): continue   # owner, 27 Nov 2026: a change word ("begin to increase", "start to clear") is fine in a month that stands alone; only shared text may not use it
            s=re.sub(a,b,s,flags=re.I)
        s=s[0].upper()+s[1:] if s else s
    toks=SPLIT.split(s); cl=[(None,toks[0])]
    for i in range(1,len(toks),2): cl.append((toks[i].strip(),toks[i+1]))
    cl=[(('and' if c0 and c0.lower()=='and' else c0),t) for c0,t in cl]
    kept=[]
    for k,(conn,c) in enumerate(cl):
        if viol(c,ctx): continue
        kept.append((conn,c))
    if not kept: return None
    # a leading clause that survives alone must stand as a sentence
    # a clause that is left first after the clause before it was removed must be able to stand alone: no leading participle or connector clause, no subjectless verb
    VERBS=r'(is|are|was|were|remains?|stays?|begins?|starts?|rises?|can|may|often|still|also|do|does|offers?|provides?|brings?|makes?|gives?|allows?|keeps?|becomes?|leaves?|lingers?|ends?|opens?|means?|adds?)'
    while kept and kept[0][0] and re.match(r'(when|before|until|as|which|with|offering|providing|making|allowing|giving|revealing|showing|ensuring|creating|leaving|bringing|including|featuring|thanks|where|since|because)\b|'+VERBS+r'\b',LEAD.sub('',kept[0][1].strip()),re.I): kept=kept[1:]
    if not kept: return None
    out=LEAD.sub('',kept[0][1].strip())
    for conn,c in kept[1:]:
        if re.match(r'(when|before|until|as|which|with)\b',c,re.I) and not out: continue
        out+=(' and ' if conn=='and' else conn+' ' if conn and conn.startswith(',') else '; ' if conn==';' else ', ')+c.strip()
    out=out.strip().rstrip(',;')
    if len(out)<12: return None
    out=out[0].upper()+out[1:]
    if out[-1] not in '.!?': out+='.'
    return out
TIER={ # a sentence added only when Gemini's text for a group says nothing about cloud or sky. It follows Gemini's own score level for the group (so it agrees with the score and the overview);
       # the measured share of clear nights only decides whether to mention cloud, never claims a number. Plain and short on purpose (editor pass, 27 Nov 2026).
 ('peak',0):["Skies are at their best.","This is the best stargazing of the year.","Stargazing is at its best."],
 ('peak',1):["Stargazing is at its best, though cloud still gets in the way on some nights.","Skies are at their best, with some cloud.","This is the best stargazing of the year, though not every night is clear."],
 ('good',0):["Skies are good for stargazing.","Stargazing is good, with plenty of clear sky.","Stargazing is good."],
 ('good',1):["Skies are good for stargazing, though some nights are cloudy.","Stargazing is good on clear nights, though cloud comes and goes.","Stargazing is good, with some cloud."],
 ('fair',0):["Skies are decent, though not the best of the year.","Stargazing is decent, but better nights come at other times."],
 ('fair',1):["Stargazing is hit and miss, with cloud on many nights.","Cloud interrupts the view on many nights.","Results are patchy, with cloud on many nights."],
 ('poor',0):["Stargazing is possible but not at its best.","Skies are weaker than at other times, though a clear night is still possible."],
 ('poor',1):["Cloud covers most nights, so a clear night is a bonus.","Cloud dominates, so any clear night is a bonus.","Cloud covers most nights, leaving only occasional gaps for stars."]}
LOWTIER={'peak':["These are the better skies of the year, though cloud still gets in the way.","These are the better skies of the year, though they are modest at best."],
 'good':["Skies are fair, though cloud gets in the way on many nights.","Skies are fair, with cloud in the way on many nights."],
 'fair':["Cloud gets in the way on most nights.","Stargazing is limited, with cloud in the way on most nights."],
 'poor':["Stargazing is difficult, with cloud in the way on most nights.","Cloud blocks the stars on most nights, so a clear night is a bonus."]}
def tier_sentence(level,c,k,best=10):
    if level=='closed': level='poor'
    if best<5: L=LOWTIER[level]; return L[k%len(L)]
    cl=0 if c>=60 else 1
    L=TIER[(level,cl)]; return L[k%len(L)]

SUP=re.compile(r"clearest|\bbest (skies|time|nights|conditions|stargazing|month)\b|at (their|its) best|best of the year|finest|most rewarding",re.I)
DEFLATE=[(r"Expect the clearest skies of the year, with (?:low|very little) cloud(?: cover)?(?: making it the best time to look for stars| to obscure the stars)?","Cloud cover is low"),
 (r"(?:These are|These months offer) the clearest skies of the year","Skies are clear"),(r"the clearest skies of the year","clear skies"),(r"the clearest nights for stargazing","clear nights"),
 (r"\bat their clearest\b","clear"),(r"making it the best time to look for stars",""),(r"\bthe best time to look (?:up|for stars)\b","a good time to look for stars"),
 (r"\bbest skies\b","good skies"),(r"\bbest stargazing\b","good stargazing"),(r"\bat (their|its) best\b","good"),(r"\bthe best of the year\b","among the best"),(r"\bbest nights\b","good nights")]
def deflate(t):
    for a,b in DEFLATE: t=re.sub(a,b,t,flags=re.I)
    t=re.sub(r"\s+,",",",t); t=re.sub(r",\s*\.",".",t); t=re.sub(r"\s{2,}"," ",t).strip()
    return t[0].upper()+t[1:] if t else t
def editor(g,hazeflags):
    """Editor pass 27 Nov 2026. A superlative (the clearest, the best) stays only in the group with the highest score; a group with haze never claims the clearest skies."""
    bl=g['blurbs']; sc=g['monthly_scores']
    top=max(max(sc[m-1] for m in b['months']) for b in bl if SUP.search(b['text'])) if any(SUP.search(b['text']) for b in bl) else None
    for b in bl:
        if not SUP.search(b['text']): continue
        mx=max(sc[m-1] for m in b['months'])
        hz=any(m in hazeflags for m in b['months'])
        if hz or mx<top-0.05:
            new=' '.join(deflate(x) if SUP.search(x) else x for x in sents(b['text']))
            if new!=b['text']: b['text']=new

def build(x,seed):
    p=places[x['id']]; lat=p['lat']; cc=p['cc']; g=x['gemini']; sc=g['monthly_scores']; best=max(sc)
    monthsonly=cc in MONTHS_ONLY
    weak=best<6 or (best<6.5 and re.search(r'\bmodest\b',g['overview'],re.I))
    d=parse(x['id']); alt=d['alt']; hz=set(d.get('haze',[]))
    ca=clearf[x['id']].get('clearAdj') or clearf[x['id']]['clear']
    def core(m):
        if weak or band(alt[m-1])!=0: return None
        s=mw(lat,m)
        if s=='eq': s='well' if m in (5,6,7,8) else 'up'   # at the equator the core is up some of the night all year, best placed May to August
        return s if s in('well','up','no') else None
    keys={m:(band(alt[m-1]),m in hz,core(m)) for m in range(1,13)}
    old=raw[x['id']]['gemini']['blurbs']
    cover=collections.Counter(m for b in old for m in b['months'])
    groups=[]  # (months, source text): Gemini's groups, cut only where a rule needs it
    for b in old:
        ms=sorted(set(b['months']))
        runs=[]; cur=[ms[0]]
        for m in ms[1:]:
            if m==cur[-1]+1: cur.append(m)
            else: runs.append(cur); cur=[m]
        runs.append(cur)
        if len(runs)>1 and runs[0][0]==1 and runs[-1][-1]==12: runs=[runs[-1]+runs[0]]+runs[1:-1]
        for run in runs:
            sub=[run[0]]; subs=[]
            for m in run[1:]:
                if keys[m]==keys[sub[-1]] and spread_ok([sc[k-1] for k in sub+[m]]): sub.append(m)
                else: subs.append(sub); sub=[m]
            subs.append(sub)
            for s_ in subs: groups.append((s_,b['text'],len(ms)>1))
    for m in [m for m in range(1,13) if m not in cover]: groups.append(([m],'',False))
    groups.sort(key=lambda t:t[0][0])
    new=[]; log=collections.Counter()
    for gi,(mm,src,src_multi) in enumerate(groups):
        multi=len(mm)>1 or src_multi; k0=keys[mm[0]]; b0=k0[0]; k=seed+gi
        ctx=dict(lat=lat,monthsonly=monthsonly,multi=multi,months=mm,low=b0<=1)
        kept=[]
        for s in sents(src):
            r=repair(s,ctx)
            if r: kept.append(r)
            if r!=s: log['sentence changed' if r else 'sentence dropped']+=1
        c0=sum(ca[m-1] for m in mm)/len(mm)
        if c0<35: kept=[re.sub(r'\b(mostly|almost entirely|exceptionally|very) clear\b','clearer',t_,flags=re.I) for t_ in kept]; 
        txt_kept=' '.join(kept)
        parts=[]
        c=sum(ca[m-1] for m in mm)/len(mm); mx0=max(sc[m-1] for m in mm)
        if b0>=1 and not TWI.search(txt_kept): parts.append(SKY[b0][k%2])
        cs=None
        if b0<=2 and not CLOUDY.search(txt_kept): cs=tier_sentence(lvl(mx0,best),c,k,best); log['added tier sentence']+=1
        status=k0[2] if k0[2] in('well','no') else None
        ms=MWT[status][k%len(MWT[status])] if status else None
        lev=lvl(mx0,best); strongneg=bool(re.search(r'dominates|overcast|difficult|rarely clear|blocks? the (stars|view|sky)|nearly every night|most nights|heavy (rain|cloud)|no clear|blocked|a clear night is a bonus',txt_kept+' '+(cs or ''),re.I))
        # editor pass (27 Nov 2026, her Chiapas and Chiang Mai edits): a core line is dropped when the cloud is the story, and a "not up" line is kept only in the best months
        if status=='well' and (lev not in('peak','good') or strongneg): ms=None; log['core line dropped (cloud is the story)']+=1
        if status=='no' and lev!='peak': ms=None; log['core not-up line dropped (not a best month)']+=1
        parts_g=list(kept)
        if cs: parts_g=[cs]+parts_g
        if ms:
            want_bad_partner = (status=='well')   # a good core is joined to a bad cloud sentence, a bad core to a good one
            idx=None
            for i,t in enumerate(parts_g):
                g_,b_=bool(GOODX.search(t)),bool(BADX.search(t))
                if want_bad_partner and b_ and not g_: idx=i; break
                if not want_bad_partner and g_ and not b_: idx=i; break
            if idx is not None:
                t=parts_g[idx]
                if status=='well': parts_g[idx]=ms.rstrip('.')+', but '+lc(t)
                else: parts_g[idx]=t.rstrip('.')+', though '+lc(ms.rstrip('.'))+'.'
                ms=None
            else:
                # no partner to join: keep the core sentence next to the cloud sentence, or last
                j=next((i for i,t in enumerate(parts_g) if CLOUDY.search(t)),len(parts_g)-1)
                parts_g.insert(j+1,ms); ms=None
        if ms: parts_g.append(ms)
        if k0[1] and not HAZEW.search(txt_kept): parts_g.append(HAZE[d['hazekind']][k%2])
        parts+=parts_g
        lim=maxlen(mx0)
        txt=' '.join(parts)
        while len(txt)>lim and len(parts)>1: parts.pop(); txt=' '.join(parts); log['trimmed for length']+=1
        if not txt.strip(): txt=tier_sentence(lvl(mx0,best),c,k,best); log['empty, template']+=1
        new.append(dict(months=mm,level=lvl(mx0,best),text=txt.strip()))
    return new,log
if __name__=='__main__':
    d=json.load(open(IN)); tot=collections.Counter(); n=[]
    for x in d:
        g=x['gemini']
        if not g.get('applicable'): continue
        seed=int(hashlib.md5(x['id'].encode()).hexdigest(),16)%7
        g['blurbs'],log=build(x,seed); tot+=log; n.append(len(g['blurbs']))
        editor(g,set(parse(x['id']).get('haze',[])))
    # W02: an occasional "offers" is fine, but not leaned on: from the third use in a place's texts on, say "provides"
    for x in d:
        g=x['gemini']
        if not g.get('applicable'): continue
        cnt=0
        def fix(t):
            global cnt
            def rep(m):
                global cnt
                cnt+=1
                if cnt<=2: return m.group(0)
                w=m.group(0).lower(); out='provides' if w=='offers' else 'provide' if w=='offer' else 'providing' if w=='offering' else 'provided'
                return out.capitalize() if m.group(0)[0].isupper() else out
            return re.sub(r'\boffer(s|ing|ed)?\b',rep,t,flags=re.I)
        g['overview']=fix(g['overview'])
        for b in g['blurbs']: b['text']=fix(b['text'])
    json.dump(d,open(OUT,'w'),indent=1,ensure_ascii=False)
    print(len(n),'places; blurbs avg %.2f max %d'%(sum(n)/len(n),max(n)),sorted(collections.Counter(n).items())); print(dict(tot))
