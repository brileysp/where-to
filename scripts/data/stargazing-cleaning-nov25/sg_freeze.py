"""Standard H11 made mechanical (27 Nov 2026): text and scores the owner has already read stay exactly as they were.
Run last. Reads the new pipeline output and the previous published results; for every place, month blurbs and scores are copied back from the previous results
unless the place is named in --blurbs= or --scores= (the places this pass meant to change). Overviews are not frozen (they come from her notes and the edits file).
Why: the cleaning steps rotate stock sentences with counters that shift whenever any other place changes, which silently rewrote blurbs of places she had finished (27 Nov 2026).
Usage: sg_freeze.py new.json previous.json out.json [--blurbs=p0148,p0152] [--scores=p0153]"""
import json,sys
new=json.load(open(sys.argv[1])); prev={x['id']:x for x in json.load(open(sys.argv[2]))}
arg=lambda n:{v for a in sys.argv[4:] if a.startswith('--'+n+'=') for v in a.split('=',1)[1].split(',') if v}
okb,oks=arg('blurbs'),arg('scores'); fb=fs=0
for x in new:
    p=prev.get(x['id'])
    if not p: continue
    g,q=x['gemini'],p['gemini']
    if g.get('blurbs')!=q.get('blurbs') and x['id'] not in okb: g['blurbs']=json.loads(json.dumps(q['blurbs'])); fb+=1
    if g.get('monthly_scores')!=q.get('monthly_scores') and x['id'] not in oks:
        for k in ('monthly_scores','best_months','_cityCap'):
            if k in q: g[k]=json.loads(json.dumps(q[k]))
            else: g.pop(k,None)
        fs+=1
json.dump(new,open(sys.argv[3],'w'),indent=1,ensure_ascii=False); print('frozen: blurbs of',fb,'places and scores of',fs,'places put back to what she had read')
