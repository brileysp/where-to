import json,re
from sg_clean import lvl
d=json.load(open('sg-stage2.json')); by={x['name']:x for x in d}
def ov(n,old,new):
    g=by[n]['gemini']; assert old in g['overview'],(n,old,g['overview']); g['overview']=g['overview'].replace(old,new)
ov('Colombian Andes','persistent cloud cover throughout the year','persistent cloud cover')
ov('Fiji','though cloud cover can be a factor throughout the year','though cloud cover can be a factor')
ov('Ireland','that persists throughout the year','')
ov('Raja Ampat','heavy cloud cover persists throughout the year, often obscuring the view','heavy cloud cover is common, often obscuring the view')
g=by['Ireland']['gemini']; g['overview']=g['overview'].replace('cloud cover .','cloud cover.').replace('  ',' ')
ov('Banff & Jasper National Parks','Banff and Jasper National Parks give','Banff and Jasper, in the Canadian Rockies, give')
SEAS={
'Argentine Lake District':("though winter clouds often block the view","though clouds often block the view then"),
'Atacama Desert':("The best conditions align with the southern winter, when","The best conditions run from May to August, when"),
'Bali':("well placed from spring through late summer","well placed from about May to August"),
'Chilean Lake District':("While winter brings heavy clouds, the clearer summer nights provide good conditions for stargazing.","While the cooler months from May to August bring heavy clouds, the clearer nights from December to February provide good conditions for stargazing."),
'El Chaltén & El Calafate':("The long summer days mean short nights, and in December the sky never gets fully dark.","From November to January the days are long, and in December the sky never gets fully dark."),
'Falkland Islands':("during the long nights of winter","during the long nights from May to August"),
'Kruger & Sabi Sands':("aligns with the dry winter months","aligns with the dry months from May to September"),
'Okavango Delta':("during the dry winter months when","during the dry months from May to September when"),
'Pantanal':("during the dry winter months","during the dry months from May to September"),
'Rio de Janeiro':("align with the drier winter months","align with the drier months from May to September"),
'Tierra del Fuego':("The long winter nights provide","The long nights from May to August provide"),
'Torres del Paine':("during the longer nights of the austral winter, when","during the longer nights from May to August, when"),
'Uluru & the Outback':("well placed through the southern winter","well placed from May to August")}
for n,(o,nw) in SEAS.items(): ov(n,o,nw)
ov('Northern Ireland','highlighted by the certified OM Dark Sky Park and Observatory in Davagh Forest','highlighted by the certified dark-sky park and observatory in Davagh Forest')
json.dump(d,open('sg-stage3.json','w'),indent=1,ensure_ascii=False)
print(by['Ireland']['gemini']['overview'])
