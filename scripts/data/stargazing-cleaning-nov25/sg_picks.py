"""27 Nov 2026: places where the owner picked Gemini's own overview and month blurbs on the review page (ovPick / blPick: gemini). Her pick wins over every cleaning step, so this runs last.
Input: sg-stage9.json. Output: sg-stage10.json. The picks live in stargazing-owner-blurb-picks-nov27.json ({place key: 'gemini'})."""
import json,sys
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
picks=json.load(open(R+'stargazing-owner-blurb-picks-nov27.json'))
raw={x['id']:x for x in json.load(open(R+'stargazing-all-results-nov25-gemini-raw-all200.json'))}
d=json.load(open(sys.argv[1])); n=0
for x in d:
    if picks.get(x['id'])=='gemini':
        x['gemini']['blurbs']=json.loads(json.dumps(raw[x['id']]['gemini']['blurbs']))
        x['gemini']['overview']=raw[x['id']]['gemini']['overview']; n+=1   # 27 Nov 2026: she meant the Gemini overview too ('ok to use gemini for both')
json.dump(d,open(sys.argv[2],'w'),indent=1,ensure_ascii=False); print(n,'places use Gemini\'s own blurbs (her pick)')
