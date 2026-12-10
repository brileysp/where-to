"""28 Nov 2026: hand overrides of single month blurbs, keyed by place name and month group, applied after sg_freeze.py (so they are the only blurb changes of the pass).
Used when a place drops under a peak of 6 (standard W53 ceiling) and its blurbs must lose the bright-core sentences (owner rule, 26 Nov 2026), without rebuilding the place's blurbs.
Usage: sg_overrides.py in.json out.json"""
import json,sys
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
ov=json.load(open(R+'stargazing-blurb-overrides-nov28.json')); d=json.load(open(sys.argv[1])); n=0
for x in d:
    for key,text in ov.get(x['name'],{}).items():
        if key=='_overview': x['gemini']['overview']=text; n+=1; continue  # fact-check fix to a Gemini-picked overview (Queenstown, 28 Nov 2026)
        hit=[b for b in x['gemini']['blurbs'] if ','.join(MN[m-1] for m in b['months'])==key]
        assert hit,(x['name'],key)
        hit[0]['text']=text; n+=1
json.dump(d,open(sys.argv[2],'w'),indent=1,ensure_ascii=False); print(n,'blurbs overridden by hand')
