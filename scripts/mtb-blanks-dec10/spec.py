import json,os,re
R=os.environ['REPO_ROOT']; H=os.path.dirname(os.path.abspath(__file__))
E=json.load(open(f'{R}/docs/evidence/cycling-mtb-blanks-evidence-dec10.json')); D=json.load(open(f'{H}/live.json')); F=D['facts']
NA={p['id'] for p in D['places'] if 'cyclingRoad' in (p['na'] or [])}
COLS=['easyFlowTrails','liftServedParks','bikepackingRoutes','mtbBikeRental','mtbEBikeRental']
LAB={'easyFlowTrails':'Easy flow trails','liftServedParks':'Lift-served bike parks','bikepackingRoutes':'Bikepacking routes','mtbBikeRental':'Mountain bike rental','mtbEBikeRental':'E-bike rental'}
AREA={'whole outline':'Whole outline','outline':'Region outline','park outline':'Park outline + gateway towns','circle (city)':'35 km round the city','circle round each city':'35 km round each city'}
def area(a): return AREA.get(a, '35 km circle (no official area)' if 'circle' in a else a)
rows=[k for k in F if k not in NA]
def cov(c,with_draft):
    return sum(1 for k in rows if F[k].get(c) not in (None,'') or (with_draft and c in E.get(k,{}) and c in COLS and E[k].get(c) is not None))
covrows=[]
for c in COLS:
    a,b=cov(c,False),cov(c,True); covrows.append([LAB[c],f'{a} of {len(rows)} ({a/len(rows):.0%})',f'+{b-a}',f'{b} of {len(rows)} ({b/len(rows):.1%})','**Passes**' if b/len(rows)>=0.7 else f'Still short by {int(-(-0.7*len(rows)//1))-b}'])
def cell(k,c):
    e=E[k]
    if c not in e['evidence']: return f'kept {F[k].get(c)}'
    return str(e[c]) if c in e else 'blank'
order=sorted(E, key=lambda k:E[k]['place'])
allrows=[[E[k]['place'],area(E[k]['area'])]+[cell(k,c) for c in COLS] for k in order]
evrows=[[E[k]['place'],LAB[c],(str(E[k][c]) if c in E[k] else 'blank'),E[k]['evidence'][c]] for k in order for c in COLS if c in E[k]['evidence']]
P={E[k]['place']:k for k in E}
def v(name,c): k=P[name]; return E[k].get(c,'blank')
filled=sum(1 for k in E for c in COLS if c in E[k] and c in E[k]['evidence']); left=sum(1 for k in E for c in E[k]['evidence'] if c not in E[k])
out=[
 ['Amsterdam, Rome (easy flow 8); London, Venice, Chicago, Copenhagen (6)','Easy flow trails','City park, canal and towpath tracks that mappers grade as easy (grade 0-1). They are real easy riding, not purpose-built flow trails. Venice has no flow trails in the usual sense.','Kept: the same rule already gave Paris, Berlin, Barcelona and Prague 10 on 28 Oct, so changing only these would make cities inconsistent. Decision below.'],
 ['London 4, New York City 4','Lift-served bike parks','The only lift tagged for bikes is a city transit cable car (London Cable Car, Roosevelt Island Tramway). It carries bikes but serves no trails.','Recommend 0 instead (decision below). Either way the cell is filled.'],
 ['Ecuadorian Andes 4','Lift-served bike parks','Quito\'s TelefériQo is tagged for bikes on the map, and a downhill trail from its top station ("Teleferico DH") is listed on Trailforks, but I found no operator page saying bikes ride it.','Kept as the map says; medium confidence.'],
 ['Taiwan','Lift-served bike parks','The one "lift" tagged for bikes, 福天吊橋, is the Futian suspension bridge, mapped as a lift by mistake.','Not counted, so the cell stays blank (6 sightseeing gondolas, none known to carry bikes).'],
 ['Upper Peninsula 4','Lift-served bike parks','Marquette Mountain runs a chairlift bike park (10 trails) in normal years, but the resort says it is closed for summer 2026 while a new chairlift is built.','Kept at 4 (one lift) because the park exists and reopens with the new lift; flagged here.'],
 ['Bend & Crater Lake 6','Lift-served bike parks','Two lifts (Pine Marten and Little Pine) at Mt. Bachelor Bike Park, from a June 2025 Bend Bulletin report, not the resort\'s own page.','Kept; medium confidence.'],
 ['Rajasthan & the Golden Triangle, Phuket & Krabi, Bangkok, Assam & Northeast India','Rental and e-bike rental','A "bike rental" listing there almost always means a motorbike or scooter (Rajasthan: "Royal Bike Rentals", "Ridobiko", "Jaisalmer Bike Rent Wala"), and many "e-bike" listings are shops that sell them. Rajasthan would have scored 10.','Left blank. Bali, Vietnam, Kerala, Nepal, Sri Lanka and Myanmar already had rental values from 28 Oct, counted the same way; I did not touch them (decision below).'],
 ['Amsterdam, London, New York City, Rome, Venice, Copenhagen: rental 10','Rental','Cities have dozens of rental shops (Amsterdam 118, New York 70). These are city bikes and e-bikes, not mountain bikes.','Kept: the column counts bike rental of any kind, as on 28 Oct.'],
 ['All 19 bikepacking values are 0','Bikepacking routes','No mountain-bike route of 150 km or more is mapped in any of these places. The map misses many routes.','Kept: a 0 here means none mapped, as the column note says.'],
 ['Easy flow trails and bikepacking stay blank for 49 places','Both trail columns','Under 20 km of graded trail is mapped there (for example Bhutan, Fiji, Ghana: 0 km), too little to say the trails are missing.','Left blank, so these two columns reach 129 of 197 (65.5%), still under the 70% line.'],
]
spec={'title':'Mountain Bike Columns','lead':'The five Cycling columns that came from Mountain Biking were blank for 130 places, and a blank passes every question. These are the researched values for those blank cells only, from map data and resort pages, with no Gemini and no cost (answer bug7-mtb-research). Nothing is saved yet.',
'boxes':[f'**What changes.** {filled} blank cells get a value and {left} stay blank with a reason. Cells that already had a value are not touched ("kept" in the tables).',
 '**How each place was measured.** Inside its own boundary: the whole outline for a country, island or state (58 places), the region outline (17), the park outline with its gateway towns (19), 35 km round a city (29), or a 35 km circle where there is no official area (7: Colombian Andes, Ecuadorian Andes, Colombian Caribbean, Great Barrier Reef, Northern Tanzania, Tbilisi & the Caucasus, Marrakech & Atlas).',
 '**Lift-served bike parks** were checked by hand on resort pages where lifts are mapped but none is tagged for bikes. Seven bike parks were confirmed (Mt. Bachelor, Mount Washington on Vancouver Island, Hlíðarfjall in Iceland, Ski Wentworth in Nova Scotia, Marquette Mountain, Ober Mountain in the Smokies, Huilo Huilo in the Chilean Lake District) and Palm Springs\'s tram bans bikes. The other 60 places with lifts stay blank (59 where no page said either way, plus Taiwan, whose only bike-tagged "lift" is a bridge).'],
'sections':[
 {'id':'cov','name':'Filled line','sub':'70% of places need a value','blocks':[{'type':'table','heading':'Places with a value, before and after','head':['Column','Now','Added','After saving','70% line'],'rows':covrows},
   {'type':'text','text':'Known truth C14 (no question checks a column that is mostly blank) fails today on all five. After saving, the two rental columns pass, lift-served bike parks is one place short (137 of 197; 138 is 70%), and the two trail columns stay at 65.5%. C14 also lists four columns in other interests that are not part of this job.'}]},
 {'id':'out','name':'Outliers first','sub':'cells that look wrong or surprising','blocks':[{'type':'table','head':['Place','Column','What stands out','What I did'],'rows':out}]},
 {'id':'diff','name':'What differs from 28 Oct','blocks':[{'type':'list','items':[
   'Rental 0 is given only where at least 5 bike shops or rentals of any kind are mapped but none rents; with fewer, the cell stays blank. The 28 Oct build left blank where "little else was mapped" without a number.',
   'Motorbike and scooter rentals, and shops that sell e-bikes, are removed from the rental counts by name (for example "scooter", "moped", "bike on rent", "showroom", "sales"). This takes 1 to 18 listings off 36 places. In 12 places where "bike rental" means a motorbike, rental stays blank (4 of them had blank cells here).',
   'A lift-served 0 now also comes from an operator page that says bikes are not carried (Palm Springs Aerial Tramway), not only from no lifts being mapped.',
   'Map data is from 10 Dec 2026 and Overture Maps release 2026-11-18, newer than the 28 Oct build.']}]},
 {'id':'mtb','name':'Decisions','decisions':[
   {'id':'mtb-save','title':'Save these values to the live app?','body':f'Writes the {filled} researched cells and adds each place\'s evidence lines to its Mountain biking evidence. Only cells still blank at the time are written.','rec':'My recommendation: yes.'},
   {'id':'mtb-citylifts','title':'Set London and New York City lift-served bike parks to 0 instead of 4?','body':'Their only bike-carrying lifts are city transit cable cars with no trails at the top. Neither city has a lift-served bike park.','rec':'My recommendation: yes, 0.'},
   {'id':'mtb-motorbike','title':'Leave rental blank where "bike rental" means a motorbike, and recheck the old values there?','body':'Blank here for Rajasthan & the Golden Triangle, Phuket & Krabi, Bangkok and Assam & Northeast India. Bali, Vietnam, Kerala, Nepal, Sri Lanka, Myanmar and Pakistan already have rental values from 28 Oct that counted motorbike shops the same way; those would be redone as a separate job.','rec':'My recommendation: yes to both.'},
   {'id':'mtb-zero','title':'Give rental 0 only where at least 5 bike shops or rentals are mapped?','body':'Below that, the map is too empty to say no rental exists, so the cell stays blank.','rec':'My recommendation: yes.'},
   {'id':'mtb-citytrails','title':'Keep city easy-flow values that come from park and canal paths?','body':'Amsterdam and Rome get 8, Venice 6. The same rule gave Paris and Berlin 10 on 28 Oct. Changing it for cities would be its own job across all of them.','rec':'My recommendation: keep for now, and fix all cities together later.'},
   {'id':'mtb-short','title':'Accept that the two trail columns stay under the 70% line?','body':'49 places have under 20 km of graded trail mapped, so filling them would mean guessing. The trails question and the self-supported answer still check these columns.','rec':'My recommendation: yes, leave them blank rather than guess.'}]},
 {'id':'all','name':'Every place','sub':f'{len(E)} places','blocks':[{'type':'table','head':['Place','Area counted']+[LAB[c] for c in COLS],'rows':allrows}]},
 {'id':'ev','name':'Every evidence line','sub':f'{len(evrows)} lines','blocks':[{'type':'table','head':['Place','Column','Value','Evidence'],'rows':evrows}]},
],'footer':'Values are 0 to 10. "blank" means left blank with the reason in its evidence line; "kept" means the cell already had that value and is not changed.'}
json.dump(spec,open(f'{H}/spec.json','w'),ensure_ascii=False,indent=1)
print(filled,left,covrows)
