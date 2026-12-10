# Turns counts.json + hand_lifts.json into the draft values and evidence lines for the blank cells only.
import json,os,sys
H=os.path.dirname(os.path.abspath(__file__)); REPO=os.environ['REPO_ROOT']
C=json.load(open(f'{H}/counts.json')); HL=json.load(open(f'{H}/hand_lifts.json')); SS=json.load(open(f'{H}/second_sources.json')); D=json.load(open(f'{H}/live.json'))
F=D['facts']; NAME={p['id']:p['name'] for p in D['places']}; WT=json.load(open(f'{H}/whole_full.json'))
COLS=['easyFlowTrails','liftServedParks','bikepackingRoutes','mtbBikeRental','mtbEBikeRental']
def tkm(k): return 0 if k<=0 else 2 if k<20 else 4 if k<50 else 6 if k<150 else 8 if k<=400 else 10
def tlift(n): return 0 if n==0 else 4 if n==1 else 6 if n<=3 else 8 if n<=6 else 9 if n<=10 else 10
def troute(n): return 0 if n==0 else 7 if n==1 else 8 if n<=3 else 9 if n<=6 else 10
def trent(n): return 0 if n==0 else 2 if n==1 else 3 if n<=3 else 4 if n<=6 else 6 if n<=10 else 8 if n<=20 else 10
def tebike(n): return 0 if n==0 else 2 if n==1 else 4 if n<=3 else 6 if n<=6 else 8 if n<=10 else 10
def area(k,how):
    if how.startswith('whole'): return "inside the place's whole outline (OpenStreetMap: "+'; '.join(p.split(' (OSM')[0] for p in WT[k]['parts'])[:160]+")"
    if how=='outline': return "inside the place's region outline (the official areas that make up the region)"
    if how=='park outline': return "inside the place's park outline with its gateway towns"
    if how=='circle round each city': return "inside a 35 km circle round each of the two cities (no single official area)"
    return "inside a "+how.replace('circle (','35 km circle (')
draft={}; ev={}
for k,r in C.items():
    blank=[c for c in COLS if F[k].get(c) in (None,'')]
    if not blank: continue
    tot=sum(r['km'].values()); A=area(k,r['how']); v={}; e={}
    # Map errors found by reading the names: a footbridge tagged as a lift (Taiwan, 福天吊橋 = Futian suspension bridge) is not a lift.
    NOT_LIFTS={'福天吊橋'}
    if set(r['bikeLiftNames'])&NOT_LIFTS: r=dict(r,bikeLifts=r['bikeLifts']-len(set(r['bikeLiftNames'])&NOT_LIFTS),bikeLiftNames=[x for x in r['bikeLiftNames'] if x not in NOT_LIFTS],note='The only bike-tagged lift on the map, 福天吊橋, is the Futian suspension bridge, mapped as a lift by mistake, so it is not counted.')
    thin=f"Left blank: only {round(tot)} km of graded trail is mapped {A}, too little to say the trails are missing (OpenStreetMap coverage is thin here)."
    if 'easyFlowTrails' in blank:
        if tot>=20: v['easyFlowTrails']=tkm(r['km']['green']); e['easyFlowTrails']=f"{round(r['km']['green'])} km of easy (green) trail mapped {A} gives {v['easyFlowTrails']} (none 0, under 20 km 2, 20-50 4, 50-150 6, 150-400 8, over 400 10), out of {round(tot)} km of graded trail. Source: OpenStreetMap mtb:scale 0-1 (mtb:scale:imba 0-1 where mtb:scale is missing), QLever planet export of 10 Dec 2026. Note: grades are tagged unevenly between countries."
        else: e['easyFlowTrails']=thin
    if 'bikepackingRoutes' in blank:
        names=', '.join(r['routeNames'])
        if tot>=20 or r['routes']>0:
            v['bikepackingRoutes']=troute(r['routes']); e['bikepackingRoutes']=f"{r['routes']} mountain-bike route relation(s) of 150 km or more centred {A}{' ('+names+')' if names else ''} gives {v['bikepackingRoutes']} (none 0, 1 route 7, 2-3 8, 4-6 9, 7 or more 10; presence-led, owner 28 Oct 2026). Source: OpenStreetMap route=mtb relations, QLever export of 10 Dec 2026. The map misses many routes, so a low figure does not mean none exist."
        else: e['bikepackingRoutes']=thin
    if 'liftServedParks' in blank:
        h=HL.get(k)
        if h:
            n=h['lifts']+r['bikeLifts']; v['liftServedParks']=tlift(n)
            if n==0: e['liftServedParks']=f"No gondolas, chairlifts or cable cars carry bikes: {h['quote']}. Source ({h['confidence']} confidence): {h['url']}. Gives 0."
            else: e['liftServedParks']=f"{n} lift(s) open to bikes ({r['bikeLifts']} tagged on the map, {h['lifts']} confirmed by hand: {h['names']}). {h['quote']}. Source ({h['confidence']} confidence): {h['url']}. Gives {v['liftServedParks']} (none 0, 1 lift 4, 2-3 6, 4-6 8, 7-10 9, 11 or more 10; presence-led, owner 28 Oct 2026)."
        elif r['bikeLifts']>0:
            v['liftServedParks']=tlift(r['bikeLifts']); e['liftServedParks']=f"{r['bikeLifts']} lift(s) open to bikes ({r['bikeLifts']} tagged on the map; {', '.join(r['bikeLiftNames']) or 'unnamed'}) {A}. Gives {v['liftServedParks']} (none 0, 1 lift 4, 2-3 6, 4-6 8, 7-10 9, 11 or more 10; presence-led, owner 28 Oct 2026). Source: OpenStreetMap aerialway with bicycle=yes or aerialway:bicycle=yes/summer."
        elif r['bigLifts']==0:
            v['liftServedParks']=0; e['liftServedParks']=f"No gondolas, chairlifts or cable cars are mapped {A} (lifts are mapped thoroughly in OpenStreetMap), so there is no lift-served bike park. Gives 0."
        else:
            e['liftServedParks']='Left blank: '+(r.get('note','')+' ' if r.get('note') else '')+f"{r['bigLifts']} gondola, chairlift or cable-car lifts are mapped {A} ({', '.join(r['bigLiftNames'][:4]) or 'unnamed'}) but none is tagged for bikes and no bike park was confirmed on a resort or operator page, so 0 would be a guess."
    # Owner answer mtb-citylifts (10 Dec 2026): a city transit cable car with no trails at the top is not a lift-served bike park.
    CITY_TRANSIT={'p0096','p0118'}
    if k in CITY_TRANSIT and v.get('liftServedParks'):
        v['liftServedParks']=0; e['liftServedParks']=f"No gondolas, chairlifts or cable cars carry bikes to trails {A}: the only bike-tagged lift ({', '.join(r['bikeLiftNames'])}) is a city transit cable car with no trails at the top. Gives 0 (owner, answer mtb-citylifts, 10 Dec 2026). Source (high confidence): https://www.openstreetmap.org (aerialway tagged bicycle=yes)."
    # Countries where a "bike rental" listing almost always means a motorbike or scooter, and many "e-bike" listings are sales shops (read on
    # 10 Dec 2026: Rajasthan's listings are "Royal Bike Rentals", "Ridobiko", "Jaisalmer Bike Rent Wala"; Vietnam's e-bike hits are mostly shops).
    MOTO={'p0141','p0017','p0011','p0087','p0150','p0091','p0113','p0116','p0173','p0195','p0019','p0131'}
    if k in MOTO:
        for c in ('mtbBikeRental','mtbEBikeRental'):
            if c in blank: e[c]=f"Left blank: here a bike rental listing almost always means a motorbike or scooter, and many e-bike listings are shops that sell them, so names cannot pick out bicycle rentals ({r['rent']} listings matched by name {A}, e.g. {', '.join(r['rentNames'][:2])})."
        blank_r=[c for c in ('mtbBikeRental','mtbEBikeRental') if c in blank]; blank=[c for c in blank if c not in blank_r]
    rn=', '.join(r['rentNames']); src="OpenStreetMap bike shops that rent, plus Overture Maps (release 2026-11-18) bike rental and bike shop businesses whose names say rent, hire or e-bike; bike-share docking stations removed"
    if 'mtbBikeRental' in blank:
        if r['rent']>0 or r['bikeBizAll']>=5:
            v['mtbBikeRental']=trent(r['rent']); e['mtbBikeRental']=f"{r['rent']} bike rental business(es) found {A} ({src}){', e.g. '+rn if rn else ''}"+(f"; {r['bikeBizAll']} bike shops and rentals are mapped, so the map is not empty here" if r['rent']==0 else '')+f". Gives {v['mtbBikeRental']} (none 0, 1 -> 2, 2-3 -> 3, 4-6 -> 4, 7-10 -> 6, 11-20 -> 8, 21 or more -> 10)."
        else: e['mtbBikeRental']=f"Left blank: no rental found {A} and only {r['bikeBizAll']} bike shops or rentals of any kind are mapped (fewer than 5), so the data may simply be missing."
    if 'mtbEBikeRental' in blank:
        en=', '.join(r['ebNames'])
        if r['rent']>0 or r['bikeBizAll']>=5:
            v['mtbEBikeRental']=tebike(r['ebike']); e['mtbEBikeRental']=f"{r['ebike']} rental business(es) whose name or listing says e-bike, electric or pedelec{' ('+en+')' if en else ''}, out of {r['rent']} rental businesses found {A}. Gives {v['mtbEBikeRental']} (none 0, 1 -> 2, 2-3 -> 4, 4-6 -> 6, 7-10 -> 8, 11 or more -> 10). Shops that rent e-bikes without saying so in their name are not seen, so this can undercount."
        else: e['mtbEBikeRental']=f"Left blank: no rental found {A} and only {r['bikeBizAll']} bike shops or rentals of any kind are mapped (fewer than 5), so the data may simply be missing."
    # Second sources (deeper pass, 10 Dec 2026): where the map is too thin, a published fact from an official park, trail-centre or route page fills
    # the cell. Only cells still blank after the map count; one quoted fact and a confidence tag each.
    for c,s2 in SS.get(k,{}).items():
        if c not in blank or c in v: continue
        if c=='easyFlowTrails':
            v[c]=tkm(s2['km']); e[c]=f"{s2['km']} km of easy trail {A}: {s2['detail']}. Gives {v[c]} (none 0, under 20 km 2, 20-50 4, 50-150 6, 150-400 8, over 400 10). Source ({s2['conf']} confidence): {s2['url']}. Used because only {round(tot)} km of graded trail is mapped in OpenStreetMap here."
        elif c=='bikepackingRoutes':
            n=s2['n']+r['routes']; v[c]=troute(n); e[c]=f"{n} mountain-bike route(s) of 150 km or more ride {A}: {s2['names']}. Gives {v[c]} (none 0, 1 route 7, 2-3 8, 4-6 9, 7 or more 10; presence-led, owner 28 Oct 2026). Source ({s2['conf']} confidence): {s2['url']} (bikepacking.com route list, read 10 Dec 2026; OpenStreetMap has {r['routes']} here). One curated list, so a low count does not mean no other routes exist."
        elif c=='mtbBikeRental':
            n=s2['n']; v[c]=trent(n)
            e[c]=(f"0 bike rental businesses exist {A}, confirmed by a search: {s2['names']}. Gives 0 (owner, answer mtb-zero, 10 Dec 2026: no rental at all is 0, not blank)." if s2.get('none') else f"{n} bike rental business(es) found {A} by a search of operator and travel pages: {s2['names']}. Gives {v[c]} (none 0, 1 -> 2, 2-3 -> 3, 4-6 -> 4, 7-10 -> 6, 11-20 -> 8, 21 or more -> 10).")+f" Source ({s2['conf']} confidence): {s2['url']}. Used because the map shows only {r['bikeBizAll']} bike shops or rentals here."
            if 'mtbEBikeRental' in blank and 'mtbEBikeRental' not in v:
                if s2['eb'] is None: e['mtbEBikeRental']=f"Left blank: {s2['ebwhy']}; rentals were counted {A}."
                else:
                    v['mtbEBikeRental']=tebike(s2['eb']); e['mtbEBikeRental']=f"{s2['eb']} rental business(es) found {A} that rent e-bikes{' ('+s2['ebn']+')' if s2.get('ebn') else ''}, out of {n} bike rentals found by the same search. Gives {v['mtbEBikeRental']} (none 0, 1 -> 2, 2-3 -> 4, 4-6 -> 6, 7-10 -> 8, 11 or more -> 10). Source ({s2['conf']} confidence): {s2['url']}. Shops that rent e-bikes without saying so are not seen, so this can undercount."
    assert set(blank)<=set(e),(k,blank,e.keys())
    draft[k]=v; ev[k]={'place':NAME[k],'area':r['how'],**v,'evidence':e,'counts':{'kmByGrade':r['km'],'mappedLifts':r['bigLifts'],'bikeTaggedLifts':r['bikeLifts'],'routes150km':r['routes'],'rentals':r['rent'],'eBikeRentals':r['ebike'],'bikeBusinessesAll':r['bikeBizAll'],**({'secondSource':sorted([c for c in SS[k] if c in v]+(['mtbEBikeRental'] if 'mtbBikeRental' in SS[k] and 'mtbEBikeRental' in v else []))} if k in SS else {})}}
json.dump(draft,open(f'{REPO}/scripts/data/cycling-mtb-blanks-draft-dec10.json','w'),indent=1,ensure_ascii=False)
json.dump(ev,open(f'{REPO}/docs/evidence/cycling-mtb-blanks-evidence-dec10.json','w'),indent=1,ensure_ascii=False)
rows=[k for k in F if 'cyclingRoad' not in (next(p for p in D['places'] if p['id']==k)['na'] or [])]
for c in COLS:
    have=sum(1 for k in rows if F[k].get(c) not in (None,'') or c in draft.get(k,{}))
    print(f"{c}: {have}/{len(rows)} = {have/len(rows):.1%}  (+{sum(1 for k in draft if c in draft[k])})")
