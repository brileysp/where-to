"""26 Nov 2026: cross-check of the night cloud data. NASA POWER daily cloud amount (satellite and model, all day, percent), monthly means 2021-2023, at the same point as the Open-Meteo night cloud.
The owner doubted the Bali cloud wording; Open-Meteo night cloud was 71-77 percent in the dry season where NASA says 34-45."""
import json,urllib.request,collections,os,time
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
src=json.load(open(R+'stargazing-night-cloud-nov25.json')); OUT=R+'stargazing-nasa-cloud-nov26.json'
out=json.load(open(OUT)) if os.path.exists(OUT) else {}
for k,p in src.items():
    if k in out: continue
    u=f"https://power.larc.nasa.gov/api/temporal/daily/point?parameters=CLOUD_AMT&community=RE&longitude={p['lng']}&latitude={p['lat']}&start=20210101&end=20231231&format=JSON"
    for a in range(5):
        try: d=json.load(urllib.request.urlopen(u,timeout=120))['properties']['parameter']['CLOUD_AMT']; break
        except Exception as e: time.sleep(4*(a+1)); d=None
    if d is None: continue
    by=collections.defaultdict(list)
    for kk,v in d.items():
        if v>=0: by[int(kk[4:6])].append(v)
    out[k]=[round(sum(by[m])/len(by[m]),1) for m in range(1,13)]
    json.dump(out,open(OUT,'w')); time.sleep(0.3)
print(len(out))
