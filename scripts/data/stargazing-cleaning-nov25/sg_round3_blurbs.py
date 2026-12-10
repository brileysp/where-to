"""Round 3, month blurbs (26 Nov 2026), from the owner's notes on Atacama, Bali, Banff, Barbados, Budapest and Buenos Aires.
What changes from rounds 1 and 2:
 * The cloud sentence now comes from the real share of clear nights in each month (hourly cloud cover 2021-2023, 10 pm to 4 am; a clear night averages under 30 percent cloud),
   not from the monthly average, which called a 43 percent clear month in Barbados "about half the nights hidden".
 * Months are split where the nights really change, even when Gemini's scores stay flat (Buenos Aires keeps Jan-Apr, May-Sep and Oct-Dec apart again).
 * The bright core is mentioned only in months when the sky is fully dark (not in all-night twilight, Banff) and only for a real stargazing place.
   It is part of how months are grouped, so a month where the core is well placed no longer hides in a blurb with months where it is not.
 * Opposite-direction pairs (core and cloud) are joined in one sentence, as in round 2.
Input: round-3 overviews (sg-stage5a.json). Output: sg-stage5.json."""
import json,re,sys,collections,hashlib
from sg_clean import *
IN,OUT=sys.argv[1],sys.argv[2]
raw={x['id']:x for x in json.load(open(R+'stargazing-all-results-nov25-gemini-raw-all200.json'))}
clear=json.load(open(R+'stargazing-night-clear-nov26.json'))
CL=[["Nights are mostly clear, so the stars show on most evenings out.","The sky is clear on most nights, a dependable time for stars.","Clear nights are the norm."],           # 70+ percent of nights clear
    ["Most nights are clear enough for stars, with only the odd cloudy spell.","Skies are often clear, though some nights are lost to cloud.","Clear nights outnumber cloudy ones."],   # 55-70
    ["Clear and cloudy nights are about equally common.","Clear nights come about as often as cloudy ones.","About as many nights are clear as are cloudy."],                                         # 40-55
    ["Cloudy nights outnumber clear ones, so allow a few tries.","Clear nights are less common than cloudy ones, so allow a few tries.","Cloud spoils many nights, so allow a few tries."],  # 25-40
    ["Clear nights are uncommon.","Most nights are cloudy, so clear windows are worth taking.","Cloud covers the sky on most nights, and clear spells are brief."],                       # 12-25
    ["Heavy cloud hides the stars on nearly every night.","Nearly every night is cloudy, and clear skies are rare.","The sky is rarely clear."]]                                              # under 12
def cb(c): return 0 if c>=70 else 1 if c>=55 else 2 if c>=40 else 3 if c>=25 else 4 if c>=12 else 5
POLB={0:1,1:1,2:0,3:-1,4:-1,5:-1}
def cband_of(s):
    for i,b in enumerate(CL):
        if s in b: return i
def mw_kind(s):
    for k,v in MWT.items():
        if s in v: return k
def lc(t): return t[0].lower()+t[1:]
def join(c,m,cp,mk):
    mp=1 if mk=='well' else -1; cs=c.rstrip('.'); ms=m.rstrip('.')
    if cp==-1 and mp==1: return ms+', but '+lc(cs)+'.'
    if cp==1 and mp==-1: return cs+', but '+lc(ms)+'.'
    if cp==0 and mp==-1: return cs+', though '+lc(ms)+'.'
    return None
modest=re.compile(r'\bmodest\b',re.I)
def groups2(sc,keys,cl,thr):
    adj,rng=thr
    out=[]; cur=[1]
    def ok(g,m):
        if keys[g[-1]]!=keys[m]: return False
        if keys[m][0]<=2:   # stars show: the clear-night share matters
            v=[cl[k-1] for k in g+[m]]
            if abs(cl[g[-1]-1]-cl[m-1])>adj or max(v)-min(v)>rng: return False
        return spread_ok([sc[k-1] for k in g+[m]])
    for m in range(2,13):
        if ok(cur,m): cur.append(m)
        else: out.append(cur); cur=[m]
    out.append(cur)
    if len(out)>1:
        a,b=out[0],out[-1]; merged=b+a
        if all(keys[m]==keys[a[0]] for m in merged) and (keys[a[0]][0]>2 or (max(cl[k-1] for k in merged)-min(cl[k-1] for k in merged)<=rng and abs(cl[a[0]-1]-cl[b[-1]-1])<=adj)) and spread_ok([sc[k-1] for k in merged]):
            out=out[1:-1]+[merged]
    out.sort(key=lambda g:g[0]); return out
def build(x,seed):
    p=places[x['id']]; lat=p['lat']; d=parse(x['id']); g=x['gemini']; sc=g['monthly_scores']; best=max(sc)
    weak=best<6 or (best<6.5 and modest.search(g['overview']))
    cl=clear[x['id']].get('clearAdj') or clear[x['id']]['clear']; alt=d['alt']; hz=set(d.get('haze',[]))
    def core(m):
        if weak or band(alt[m-1])!=0: return None
        s=mw(lat,m)
        if s=='eq': s='well' if m in (5,6,7,8) else 'up'   # at the equator the core is up some of the night all year, best placed May to August
        return s if s in('well','up','no') else None
    keys={m:(band(alt[m-1]),m in hz,core(m)) for m in range(1,13)}
    for thr in [(15,20),(25,30),(40,50),(100,100)]:
        gr=groups2(sc,keys,cl,thr)
        if len(gr)<=7: break
    old=raw[x['id']]['gemini']['blurbs']; new=[]; used=set()
    for gi,mm in enumerate(gr):
        single=len(mm)==1
        ob=max(old,key=lambda b:len(set(b['months'])&set(mm))); oi=id(ob); extras=[]
        if oi not in used:
            ss=[s for s in sents(ob['text']) if good(s,single) and EXTRA.search(s) and not SKYWORDS.search(s) and (named_months(s)<=set(mm) if single else not named_months(s))]
            if set(mm)<=set(ob['months']) or len(set(mm)&set(ob['months']))*2>=len(mm): extras=ss[:1]; used.add(oi)
        k0=keys[mm[0]]; b0=k0[0]; c=sum(cl[m-1] for m in mm)/len(mm); k=seed+gi
        parts=[]
        if b0>=1: parts.append(SKY[b0][k%2])
        cs=None
        if b0<=2: cs=CL[cb(c)][k%3]
        status=k0[2] if k0[2] in('well','no') else None
        ms=MWT[status][k%2] if status else None
        joined=join(cs,ms,POLB[cb(c)] if cs else 0,status) if (cs and ms) else None
        if joined: parts.append(joined)
        else:
            if cs: parts.append(cs)
            if ms: parts.append(ms)
        if k0[1]: parts.append(HAZE[d['hazekind']][k%2])
        parts+=extras
        lim=maxlen(max(sc[m-1] for m in mm))
        txt=' '.join(parts)
        while len(txt)>lim and len(parts)>1: parts.pop(); txt=' '.join(parts)
        mx=max(sc[m-1] for m in mm)
        new.append(dict(months=mm,level=lvl(mx,best),text=txt))
    for i in range(1,len(new)):
        if new[i]['text']==new[i-1]['text'] and new[i]['level']==new[i-1]['level']:
            alt2=new[i]['text'].replace('Nights are mostly clear','Most nights are clear'); new[i]['text']=alt2 if alt2!=new[i]['text'] else new[i]['text']+' '
    for b in new: b['text']=b['text'].strip()
    return new
if __name__=='__main__':
    d=json.load(open(IN)); n=[]
    for x in d:
        g=x['gemini']
        if not g.get('applicable'): continue
        seed=int(hashlib.md5(x['id'].encode()).hexdigest(),16)%7
        g['blurbs']=build(x,seed); n.append(len(g['blurbs']))
    json.dump(d,open(OUT,'w'),indent=1,ensure_ascii=False)
    print(len(n),'places; blurbs avg %.2f max %d; counts'%(sum(n)/len(n),max(n)),sorted(collections.Counter(n).items()))
