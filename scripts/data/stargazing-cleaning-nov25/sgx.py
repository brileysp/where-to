import json,re,collections
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
res=json.load(open(R+'stargazing-all-results-nov25.json'))
def texts(x):
    g=x['gemini']; out=[('overview',g['overview'])]
    for i,b in enumerate(g['blurbs']): out.append((f"b{i}:{','.join(map(str,b['months']))}",b['text']))
    return out
def sents(t): return re.split(r'(?<=[.!?])\s+',t)
PAT={
 'bortle':r'bortle',
 'figures':r'\d+(\.\d+)?\s*(to|-|–)\s*\d+(\.\d+)?\s*(hours|percent|%)|\d+(\.\d+)?\s*(percent|%)|\d+(\.\d+)?\s+hours of (true )?dark|\b(\d+|six|seven|eight|nine|ten|eleven|twelve|thirteen)\s+hours\b',
 'milkyWayTime':r'milky way[^.]{0,80}\b(evening|small hours|midnight|dawn|early (in the )?night)\b|\b(early (in the )?(evening|night)|evening|small hours|midnight|dawn)\b[^.]{0,60}milky way',
 'trueNight':r'\btrue (night|darkness)\b',
 'night':r'\b(nights?|darkness)\b[^.]{0,30}\b(short|shorter|shorten\w*|long|longer|lengthen\w*)\b|\b(short|shorter|long|longer)\s+nights?\b|\blength of the night\b',
}
if __name__=='__main__':
    import sys
    rule=sys.argv[1]; rx=re.compile(PAT[rule],re.I); n=0
    for x in res:
        for w,t in texts(x):
            for s in sents(t):
                if rx.search(s): n+=1; print(f"{x['name']} [{w}] {s}")
    print(n)
