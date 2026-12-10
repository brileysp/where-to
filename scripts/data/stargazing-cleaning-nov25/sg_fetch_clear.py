"""26 Nov 2026: share of clear and cloudy nights per month for every Stargazing place, from the same Open-Meteo hourly cloud cover (2021-2023, 10 pm to 4 am) as the monthly means.
A night is 22:00-03:59 local time (hours 22,23,0,1,2,3), its cloud cover the average of those hours. clear = under 30 percent, cloudy = over 70 percent."""
import json,urllib.request,time,datetime,collections,os,sys
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
src=json.load(open(R+'stargazing-night-cloud-nov25.json')); OUT=R+'stargazing-night-clear-nov26.json'
out=json.load(open(OUT)) if os.path.exists(OUT) else {}
def get(lat,lng):
    u=f'https://archive-api.open-meteo.com/v1/archive?latitude={lat}&longitude={lng}&start_date=2021-01-01&end_date=2023-12-31&hourly=cloud_cover&timezone=auto'
    for a in range(6):
        try: return json.load(urllib.request.urlopen(u,timeout=90))
        except Exception as e:
            time.sleep(5*(a+1))
    raise RuntimeError('failed')
for k,v in src.items():
    if k in out: continue
    j=get(v['lat'],v['lng']); nights=collections.defaultdict(list)
    for t,c in zip(j['hourly']['time'],j['hourly']['cloud_cover']):
        dt=datetime.datetime.fromisoformat(t); h=dt.hour
        if h>=22: d=dt.date()
        elif h<=3: d=(dt-datetime.timedelta(days=1)).date()
        else: continue
        if c is not None: nights[d].append(c)
    by=collections.defaultdict(list)
    for d,vv in nights.items():
        if len(vv)>=5: by[d.month].append(sum(vv)/len(vv))
    out[k]={'n':[len(by[m]) for m in range(1,13)],'mean':[round(sum(by[m])/len(by[m]),1) for m in range(1,13)],
            'clear':[round(100*sum(x<30 for x in by[m])/len(by[m])) for m in range(1,13)],'cloudy':[round(100*sum(x>70 for x in by[m])/len(by[m])) for m in range(1,13)]}
    json.dump(out,open(OUT,'w')); time.sleep(0.8)
print(len(out),'places')
