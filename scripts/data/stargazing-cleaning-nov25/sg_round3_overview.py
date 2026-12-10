"""Round 3, overviews (26 Nov 2026). The owner kept picking Gemini's overview (Azores) because the cleaner had turned every "offers" into "gives". 
"offer" is fine in Stargazing texts (W02: only a problem when leaned on), so every sentence changed only by that is put back as Gemini wrote it.
Sentences dropped whole for one bad clause now keep their good part. Reads the round-2 file, writes the round-3 overviews."""
import json,re,sys
from sg_overview import offer_fix
from sg_clean import sents,R
raw={x['id']:x for x in json.load(open(R+'stargazing-all-results-nov25-gemini-raw-all200.json'))}
d=json.load(open(sys.argv[1])); log=[]
FIX_AFTER={ # (place): (sentence to find after the offer restore, replacement or None)
 'Banff & Jasper National Parks':[("Banff and Jasper, in the Canadian Rockies, give some","Banff and Jasper National Parks, in the Canadian Rockies, offer some")],
 'Bordeaux':[("give skies dark","offer skies dark")],'London':[("gives open views","offers open views")],'New York City':[("These areas give a","These areas offer a")],
 'Nicaragua':[("giving a solid view","providing a solid view")],'Venice':[("give skies dark","offer skies dark")],
 'Assam & Northeast India':[("The region has rural skies dark enough for good views","The dark skies allow good views")],
 'Chiapas':[("are dark rural skies, a solid backdrop for stargazing.","are dark enough to make a solid backdrop for stargazing.")],
}
ADD={ # sentences that were dropped whole for one bad clause; the good part is back, in the position it had
 'Argentine Lake District':("append","Summer brings the clearest nights."),
 'Banff & Jasper National Parks':("append","In midsummer the sky stays in twilight all night, though most stars still show."),
 'Beijing & Great Wall':("append","The best stargazing happens in early autumn when the air clears."),
 'Bordeaux':("append","Summer brings the clearest nights."),
 'Chamonix & the French Alps':("append","The best stargazing happens in summer when the Milky Way's bright core is well placed."),
 'Hokkaido':("append","The best conditions align with the clearer skies of autumn."),
 'Kyrgyzstan':("append","The Milky Way's bright core is visible from spring through early autumn."),
 'Milford Sound & Fiordland':("append","The Milky Way's bright core is well placed from May to August."),
 'Namibia':("append","The Milky Way's bright core is visible for much of the year."),
 'Queenstown':("append","The best viewing conditions occur in autumn, with moderate cloud cover."),
 'Seychelles':("append","Frequent cloud cover often limits visibility."),
 'Tasmania':("append","The Milky Way's bright core is well placed from May to August."),
 'Upper Peninsula':("append","Summer brings the clearest nights and the bright core of the Milky Way."),
 'Yellowstone National Park':("append","Summer offers the clearest nights and the best views of the Milky Way's bright core."),
 'Zermatt & the Swiss Alps':("append","The best conditions come in late winter, when the skies are at their clearest."),
}
for x in d:
    g=x['gemini']
    if not g.get('applicable'): continue
    rs=sents(raw[x['id']]['gemini']['overview']); m={offer_fix(r):r for r in rs}
    out=[]
    for s in sents(g['overview']):
        t=m.get(s,s)
        if t!=s: log.append((x['name'],'offer put back'))
        out.append(t)
    ov=' '.join(out)
    for old,new in FIX_AFTER.get(x['name'],[]):
        assert old in ov,(x['name'],old,ov); ov=ov.replace(old,new); log.append((x['name'],'fix',new))
    if x['name'] in ADD:
        ov=(ov+' '+ADD[x['name']][1]).strip(); log.append((x['name'],'clause kept',ADD[x['name']][1]))
    sc=g['monthly_scores']; weak=max(sc)<6 or (max(sc)<6.5 and re.search(r'\bmodest\b',ov,re.I))
    if weak:
        keep=[t for t in sents(ov) if not re.search(r'\bcore\b',t,re.I)]
        if len(keep)!=len(sents(ov)): log.append((x['name'],'core dropped again (weak place)')); ov=' '.join(keep)
    g['overview']=ov
json.dump(d,open(sys.argv[2],'w'),indent=1,ensure_ascii=False)
import collections; print(collections.Counter(l[1] for l in log))
