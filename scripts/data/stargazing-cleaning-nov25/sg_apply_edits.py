"""Editor pass 27 Nov 2026: apply the hand edits (stargazing-editor-edits-nov27.json, keyed by place and months) on top of the engine output.
Every blurb and overview was read as an editor would read it (logic, awkward wording, odd pairings, excess words); this file holds the result of that read."""
import json,sys,re
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
d=json.load(open(sys.argv[1])); ed=json.load(open(R+'stargazing-editor-edits-nov27.json')); by={x['name']:x for x in d}; n=0
for name,e in ed.items():
    g=by[name]['gemini']
    if 'ov' in e: g['overview']=e['ov']; n+=1
    for b in g['blurbs']:
        k=','.join(MN[m-1] for m in b['months'])
        if k in e.get('b',{}): b['text']=e['b'][k]; n+=1
# Sameness: the same stock sentence in many places reads as a template. Rotate through alternates (not for places whose text is the owner's own).
ALT={
 "Stargazing is good on clear nights, though cloud comes and goes.":["Clear nights give good stargazing, though cloud comes and goes.","Cloud comes and goes, but clear nights are good for stargazing.","Stargazing is good whenever the sky is clear, though cloud is a regular visitor."],
 "Skies are good for stargazing, though some nights are cloudy.":["Stargazing is good, though some nights are cloudy.","Skies are good, though cloud spoils some nights.","Most nights are good for stargazing, though some are cloudy."],
 "Stargazing is good, with some cloud.":["Stargazing is good, though cloud is a factor.","Skies are good, with cloud on some nights.","Stargazing is good, with the odd cloudy night."],
 "Stargazing is hit and miss, with cloud on many nights.":["Cloud on many nights makes stargazing hit and miss.","Stargazing is a gamble, with cloud on many nights.","Cloud is common, so stargazing is hit and miss."],
 "Results are patchy, with cloud on many nights.":["Cloud on many nights makes for patchy results.","Many nights are lost to cloud, so results are patchy.","Cloud is common, and results are patchy."],
}
OWN={'Chiapas','Chiang Mai & Northern Thailand'}
seen={}
for x in d:
    if x['name'] in OWN or not x['gemini'].get('applicable'): continue
    for b in x['gemini']['blurbs']:
        parts=re.split(r'(?<=[.!?])\s+',b['text']); out=[]
        for t in parts:
            if t in ALT:
                i=seen.get(t,0); seen[t]=i+1; alts=[t]+ALT[t]; t=alts[i%len(alts)]
            out.append(t)
        b['text']=' '.join(out)
json.dump(d,open(sys.argv[2],'w'),indent=1,ensure_ascii=False); print(n,'texts replaced')
