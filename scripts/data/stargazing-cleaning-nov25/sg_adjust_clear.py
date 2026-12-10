"""26 Nov 2026: where Open-Meteo night cloud and NASA POWER cloud disagree by more than 15 points in a month, use the middle of the two and turn it into a share of clear nights
with the curve measured on all 2,400 place-months (median share of clear nights for each 10-point band of average cloud). Elsewhere the measured share stays.
Adds clearAdj and disputed (months, 1-12) to each place in stargazing-night-clear-nov26.json."""
import json
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
era=json.load(open(R+'stargazing-night-clear-nov26.json')); nasa=json.load(open(R+'stargazing-nasa-cloud-nov26.json'))
PTS=[(5,92),(15,80),(25,69),(35,54),(45,43),(55,32),(65,22),(75,13),(85,6),(95,1)]
def f(m):
    if m<=PTS[0][0]: return PTS[0][1]
    if m>=PTS[-1][0]: return PTS[-1][1]
    for (a,b),(c,d) in zip(PTS,PTS[1:]):
        if a<=m<=c: return b+(d-b)*(m-a)/(c-a)
n=0
for k,v in era.items():
    adj=[];dis=[]
    for m in range(12):
        e=v['mean'][m]; s=nasa[k][m]
        if abs(e-s)>15: adj.append(round(f((e+s)/2))); dis.append(m+1); n+=1
        else: adj.append(v['clear'][m])
    v['clearAdj']=adj; v['disputed']=dis; v['nasa']=nasa[k]
json.dump(era,open(R+'stargazing-night-clear-nov26.json','w'))
print(n,'place-months adjusted of',len(era)*12)
