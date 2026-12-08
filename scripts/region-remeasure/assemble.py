import json,os,sys
H=os.path.dirname(os.path.abspath(__file__))
J=lambda f:json.load(open(f'{H}/{f}'))
L=J('lat.json'); O=J('outlines.json'); F=J('facts_live.json')
NAME=lambda p:L[p]['name']
LABEL={'golfCourses':'Golf courses','linksGolf':'Links golf','bucketListCourses':'Bucket-list courses','scenicCourses':'Scenic courses','resortCourses':'Resort courses','courseKinds':'Course kinds',
 'campgrounds':'Campgrounds','glamping':'Glamping','backcountry':'Backcountry camping','howRemote':'How remote',
 'easyFlowTrails':'Easy flow trails','liftServedParks':'Lift-served bike parks','bikepackingRoutes':'Bikepacking routes','mtbBikeRental':'Bike rental','mtbEBikeRental':'E-bike rental','trailGrades':'Trail grades',
 'seaKayaking':'Sea kayaking','wineRegion':'Vineyards and wine regions','beerCulture':'Craft beer and breweries','whiskyCulture':'Whisky','otherSpirits':'Other spirits',
 'volcanicLandscapes':'Volcanoes and volcanic landscapes','glaciersIce':'Glaciers and ice','cavesKarst':'Caves and karst'}
IL={'golf':'Golf','campingBackcountry':'Camping','cyclingRoad':'Cycling (mountain biking)','kayakingRafting':'Kayaking & Rafting','wineSpirits':'Wine, Beer & Spirits','geologyVolcanoes':'Geology & Volcanoes'}
EVK={'cyclingRoad':'mtbEvidence'}
HOLD_PLACES={'p0003'}   # Amalfi Coast: scope question to the owner
HOLD_CELLS={('wineSpirits','p0174','whiskyCulture'):'Your anchor says Fife is 10 for whisky; Fife alone gives 6 (the old circle took in distilleries south of the Forth).',
            ('wineSpirits','p0164','whiskyCulture'):'Your anchor says the Highlands are 7 for whisky because Speyside is outside; the Highland council area itself gives 10.'}
def clamp(x): return max(0,min(10,x))
T5=[0,7,8,9,10]; CNT=[0,2,3,4,6,8,10]
SCALE={'linksGolf':T5,'scenicCourses':T5,'resortCourses':T5,'bucketListCourses':[0,9,10],'bikepackingRoutes':T5,'liftServedParks':[0,4,6,8,9,10],
 'mtbBikeRental':CNT,'mtbEBikeRental':[0,2,4,6,8,10],'easyFlowTrails':[0,2,4,6,8,10],'campgrounds':[4,5,6,7,8,9,10],'glamping':CNT,'backcountry':CNT,'howRemote':[1,3,5,7,9,10]}
def snap(col,x):
    sc=SCALE.get(col)
    return min(sc,key=lambda v:(abs(v-x),-v)) if sc else x
changes=[]; holds=[]; kept=[]
def decide(inter,pid,col,live,old,new,kind,note):
    if new==old or live is None: return
    if kind=='list':
        if sorted(live or [])!=sorted(old or []): kept.append((inter,pid,col,live,old,new,'stored value was set another way')); return
        val=new; how='recount'
    elif kind=='count':
        if live==old or old==0: val=new; how='recount'
        else: val=round(live*new/old); how='scale'
    else:
        if live==old: val=new; how='recount'
        elif abs(live-old)<=2: val=snap(col,clamp(live+(new-old))); how='shift'
        else: kept.append((inter,pid,col,live,old,new,'stored value was set another way (more than 2 away from today\'s recount)')); return
    if val==live: return
    rec={'label':LABEL[col],'interest':inter,'pid':pid,'col':col,'before':live,'after':val,'how':how,'old':old,'new':new,'note':note}
    if pid in HOLD_PLACES: holds.append(dict(rec,why='Amalfi Coast scope question'))
    elif (inter,pid,col) in HOLD_CELLS: holds.append(dict(rec,why=HOLD_CELLS[(inter,pid,col)]))
    else: changes.append(rec)
G=J('golf_result.json')
for p,r in G.items():
    for c,k in [('golfCourses','count'),('linksGolf','t'),('bucketListCourses','t'),('scenicCourses','t'),('resortCourses','t'),('courseKinds','list')]:
        decide('golf',p,c,r['live'][c],r['old'][c],r['new'][c],k,r['newEv'][c] if c in r['newEv'] else '')
for p,r in J('camp_result.json').items():
    for c in ('campgrounds','glamping','backcountry','howRemote'): decide('campingBackcountry',p,c,r['live'][c],r['old'][c],r['new'][c],'t',r['newEv'][c])
for p,r in J('mtb_result.json').items():
    o,n=r['oldN'],r['newN']
    notes={'easyFlowTrails':f"{n['km']['green']} km of easy (green) trail mapped inside the outline (old circle {o['km']['green']} km), OpenStreetMap mtb:scale; none 0, under 20 km 2, 20-50 4, 50-150 6, 150-400 8, over 400 10.",
     'liftServedParks':f"{n['lifts']} lift(s) tagged open to bikes inside the outline (old circle {o['lifts']}){': '+', '.join(n['liftNames']) if n['liftNames'] else ''}; none 0, 1 lift 4, 2-3 6, 4-6 8, 7-10 9, 11 or more 10.",
     'bikepackingRoutes':f"{n['routes']} mountain-bike route relation(s) of 150 km or more inside the outline (old circle {o['routes']}){': '+', '.join(n['routeNames']) if n['routeNames'] else ''}; none 0, 1 route 7, 2-3 8, 4-6 9, 7 or more 10.",
     'mtbBikeRental':f"{n['rent']} bike rental business(es) inside the outline (old circle {o['rent']}), OpenStreetMap and Overture Maps{', e.g. '+', '.join(n['rentNames']) if n['rentNames'] else ''}; none 0, 1 -> 2, 2-3 -> 3, 4-6 -> 4, 7-10 -> 6, 11-20 -> 8, 21 or more -> 10.",
     'mtbEBikeRental':f"{n['ebike']} rental business(es) whose name says e-bike or electric inside the outline (old circle {o['ebike']}); none 0, 1 -> 2, 2-3 -> 4, 4-6 -> 6, 7-10 -> 8, 11 or more -> 10.",
     'trailGrades':f"Grades with at least 5 km mapped inside the outline: {', '.join(r['new']['trailGrades']) or 'none'} ({n['km']['green']} km green, {n['km']['intermediate']} intermediate, {n['km']['black']} black, {n['km']['expert']} expert)."}
    for c in ('easyFlowTrails','liftServedParks','bikepackingRoutes','mtbBikeRental','mtbEBikeRental'): decide('cyclingRoad',p,c,r['live'][c],r['old'][c],r['new'][c],'t',notes[c])
    decide('cyclingRoad',p,'trailGrades',r['live']['trailGrades'],r['old']['trailGrades'],r['new']['trailGrades'],'list',notes['trailGrades'])
for p,r in J('kayak_result.json').items():
    o,n=r['oldN'],r['newN']
    decide('kayakingRafting',p,'seaKayaking',r['live'],r['old'],r['new'],'t',f"{n['coastKm']} km of coastline inside the outline (old circle {o['coastKm']} km; Natural Earth 10 m coast) and {n['rent']} kayak or canoe rental point(s) within 3 km of it (old circle {o['rent']}); average of the two tiers{', minus 2 for waves' if r['red'] else ''}{', with the published-list floor of '+str(r['floor']) if r['floor'] else ''}.")
for p,r in J('wine_result.json').items():
    o,n=r['oldN'],r['newN']
    nt={'wineRegion':f"Vineyard land inside the outline {n['vineKm2']} km2 (old circle {o['vineKm2']}), {n['wineries']} listed wineries with a website (old circle {o['wineries']}), notable wine items {', '.join(f'{a} ({b} pages)' for a,b in n['wikiWine']) or 'none'}; the highest tier counts.",
        'beerCulture':f"{n['breweries']} breweries with a website inside the outline (old circle {o['breweries']}); notable: {', '.join(f'{a} ({b} pages)' for a,b in n['wikiBrew']) or 'none'}.",
        'whiskyCulture':f"Whisky distilleries inside the outline: notable {', '.join(f'{a} ({b} pages)' for a,b in n['whiskyWiki']) or 'none'}; {n['whiskyListed']} further listed.",
        'otherSpirits':f"Other distilleries inside the outline: notable {', '.join(f'{a} ({b} pages)' for a,b in n['otherWiki']) or 'none'}; {n['otherListed']} further listed (old circle {o['otherListed']})."}
    for c in ('wineRegion','beerCulture','whiskyCulture','otherSpirits'): decide('wineSpirits',p,c,r['live'][c],r['old'][c],r['new'][c],'t',nt[c])
# Geology: worked by hand from the Wikidata lists (geo_wd.json), same tiers as the stored evidence
GEO=[('p0003','volcanicLandscapes',0,'No volcano with 8 or more pages inside the 13 Amalfi Coast towns; Vesuvius and Mount Somma are outside (they were inside the old 60 km circle).'),
     ('p0003','cavesKarst',6,'20 cave entrances mapped inside the 13 towns (OpenStreetMap), e.g. Grotta del Dragone, Grotta Paradiso; count tier capped at 6. The Blue Grotto (Capri) is outside.'),
     ('p0125','glaciersIce',9,'Best feature Jostedal Glacier (40 pages): base 8; 8 notable glaciers (Folgefonna, Briksdalsbreen, Hardangerjøkulen and others) add 1; total 9. The old circle held only Hardangerjøkulen.'),
     ('p0044','volcanicLandscapes',9,'Best feature Osorno (39 pages): base 8; 10 notable volcanoes (Puyehue-Cordón Caulle, Calbuco, Villarrica and others) add 1; total 9.')]
for p,c,v,nt in GEO:
    live=F['geologyVolcanoes'][p].get(c)
    rec={'label':LABEL[c],'interest':'geologyVolcanoes','pid':p,'col':c,'before':live,'after':v,'how':'recount','old':live,'new':v,'note':nt}
    (holds if p in HOLD_PLACES else changes).append(dict(rec,why='Amalfi Coast scope question') if p in HOLD_PLACES else rec)
geo_kept=[('Bavaria & Munich','Caves and karst',8,'The best cave in the old circle was the Eisriesenwelt (Austria). Inside Bavaria the best notable caves are the Ofnet caves in the Ries, a UNESCO Global Geopark, which keeps base 8.'),
 ('Dalmatian Coast','Volcanoes and volcanic landscapes',0,'Jabuka, a volcanic islet 60 km offshore with 18 pages, is inside Split-Dalmatia county. The formula would give 6, but it is an uninhabited rock that visitors cannot reach, so it stays 0.'),
 ('Scottish Highlands & Isle of Skye','Caves and karst',6,'Smoo Cave (11 pages) is now inside; it alone gives 4, below the 6 from 85 mapped caves, so it stays 6.'),
 ('Dolomites','Glaciers and ice',6,'Eiskar Glacier is outside the outline; Marmolada stays the best, value unchanged.'),
 ('Chamonix & French Alps','Glaciers and ice',10,'Swiss and Italian glaciers drop out, but Mont Blanc and the Mer de Glace stay: still 10.')]
json.dump({'changes':changes,'holds':holds,'kept':kept,'geoKept':geo_kept},open(f'{H}/plan.json','w'),indent=1,ensure_ascii=False)
from collections import Counter
print(len(changes),'changes;',len(holds),'held;',len(kept),'lists kept'); print(Counter(c['interest'] for c in changes)); print(Counter(c['how'] for c in changes))
