"""27 Nov 2026 (owner, Chilean Lake District): a change word ("begin to increase", "start to clear") is fine in a month that stands alone in Gemini's draft; the only rule is that the same
"begin" text is not shared across several months. A bare comparative ("Clouds are heavier", "Skies are clearer") is worse than either: heavier than what? This module
 1. puts Gemini's own wording back for every month Gemini wrote on its own (RESTORE below, written from a read of all 123 such blurbs), and
 (The bare comparatives in shared blurbs were rewritten by hand, in stargazing-editor-edits-nov27.json: an automatic rewrite made them worse.)"""
import json,re,sys
R='/Users/brendansalant-pearce/Desktop/Claude Code/where-to-app/scripts/data/'
MN=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
d=json.load(open(sys.argv[1])); raw={x['name']:x for x in json.load(open(R+'stargazing-all-results-nov25-gemini-raw-all200.json'))}
cl=json.load(open(R+'stargazing-night-clear-nov26.json'))
RESTORE={ # (place, month): Gemini's wording, kept except for the clauses a rule removes (night length near the equator, figures, jargon)
 ('Andalucía','Jan'):"Skies are often clear, though winter clouds occasionally roll in.",
 ('Azores','Oct'):"Clouds return more frequently, though clear nights still offer excellent stargazing.",
 ('Bangkok','Apr'):"Cloud cover increases, reducing visibility, and the washed-out sky makes the stars hard to spot.",
 ('Dolomites','Apr'):"Cloud cover increases.",
 ('Dubai','Jul'):"Nighttime cloud cover increases significantly, often obscuring the stars.",
 ('Jamaica','Oct'):"Frequent night clouds return, often hiding the stars.",
 ('Lofoten Islands','Sep'):"The sky gets fully dark for a short period each night, but heavy autumn clouds roll in, leaving only occasional gaps for stars.",
 ('Palm Springs & Joshua Tree','Jul'):"Cloud cover increases slightly, though the Milky Way's bright core remains well placed.",
 ('Turks & Caicos','Apr'):"Cloud cover increases moderately.",
 ('Sardinia','Jun'):"Skies clear up considerably, offering mostly clear views of the stars. The Milky Way's bright core is well placed for viewing.",
 ('Argentine Lake District','Mar'):"Cloud cover begins to increase, but clear nights are still common.",
 ('Bhutan','Feb'):"Cloud cover increases slightly, but the skies remain mostly clear for stargazing.",
 ('Chilean Lake District','Mar'):"Clouds begin to increase.",
 ('Chilean Lake District','Oct'):"Skies start to clear.",
 ('Colombian Caribbean','Mar'):"Cloud cover increases to moderate levels.",
 ('Colombian Caribbean','Dec'):"Night clouds begin to clear, leaving moderate cover.",
 ('Cusco & Sacred Valley','Sep'):"Clouds return more often, and regional smoke can sometimes haze the sky, but clear nights still provide good views.",
 ('Ecuadorian Andes','May'):"The heavy rains begin to ease, slightly improving the odds of a clear night.",
 ('Guilin & Yangshuo','Dec'):"December brings a break in the clouds, bringing mostly clear and very dark skies, though the Milky Way's bright core stays below the horizon all night.",
 ('Hokkaido','Sep'):"Skies begin to clear, offering good chances to see the stars.",
 ('Kerala','Dec'):"The monsoon clears out, and the night skies become mostly clear again. The stars are visible from the darker hill stations.",
 ('Komodo & Flores','Apr'):"The wet season ends and skies begin to clear, offering occasional dark nights.",
 ('Komodo & Flores','Sep'):"Cloud cover begins to increase, but nights remain mostly clear for stargazing.",
 ('Kruger & Sabi Sands','Apr'):"Cloud cover decreases significantly, leaving mostly clear skies.",
 ('Kyrgyzstan','Apr'):"Skies begin to clear, offering better visibility.",
 ('Kyrgyzstan','May'):"Cloud cover increases again.",
 ('Maasai Mara & Amboseli','Oct'):"Cloud cover increases, hiding the stars on many nights.",
 ('Madagascar','Apr'):"The rains begin to ease, bringing more clear nights and views of the very dark skies.",
 ('Myanmar','Nov'):"The skies clear up significantly, providing very dark and mostly clear nights for observing the stars.",
 ('Northern Tanzania','Jun'):"Cloud cover begins to break up, revealing very dark skies. The Milky Way's bright core is well placed for viewing.",
 ('Northern Tanzania','Oct'):"Clouds start to return, though clear spells still allow for stargazing.",
 ('Peruvian Amazon','Apr'):"Clouds begin to break up slightly, but mostly overcast skies still obscure the stars.",
 ('Peruvian Amazon','Sep'):"Cloud cover increases again, and seasonal smoke from regional fires often creates haze that dims the stars.",
 ('Prague','Feb'):"Cloud cover begins to break up slightly, offering a few more chances to see the stars.",
 ('Rio de Janeiro','Aug'):"Skies remain mostly clear before the wetter season returns.",
 ('Rio de Janeiro','Sep'):"Cloud cover increases, hiding the fainter stars more often.",
 ('Rwanda','May'):"Cloud cover begins to break as the dry season approaches. The Milky Way's bright core is well placed.",
 ('Rwanda','Sep'):"Clouds begin to return, but many nights remain clear.",
 ('Salar de Uyuni','Nov'):"Cloud cover begins to increase, but the skies remain mostly clear.",
 ('Santorini & Cyclades','May'):"Cloud cover decreases. The skies are dark enough to see many stars.",
 ('Seychelles','Dec'):"Clouds return, frequently blocking the view of the night sky.",
 ('Seychelles','Mar'):"The skies are mostly clear, offering some of the best stargazing conditions of the year.",
 ('Uganda','Oct'):"Cloud cover increases significantly.",
 ('Vancouver & Whistler','May'):"Skies continue to clear, though the hours of full darkness shrink significantly.",
 ('Victoria Falls & Hwange','Feb'):"Cloud cover begins to break up, but many nights remain overcast.",
}
WORSE=r"(heavier|more frequent|more common|higher|increases?|increasing)"
BETTER=r"(lighter|clearer|less frequent|lower|fewer clouds|decreases?)"
def state(c,better):
    if better:
        return "Skies are often clear" if c>=40 else "Skies are fairly clear, with some cloud" if c>=25 else "Some nights are clear, though cloud is still common"
    return "Cloud cover is moderate" if c>=40 else "Cloud is frequent" if c>=25 else "Heavy cloud is common"
CLAUSE=re.compile(r"""^(?P<lead>(?:The |Night )?(?:night )?(?:cloud cover|clouds?|skies|sky|rains?|monsoon clouds|heavy rains|nighttime clouds)\b[^,.;]*?\b(?P<cmp>heavier|lighter|clearer|more frequent|less frequent|more common|higher|lower)\b[^,.;]*)""",re.I)
SPRING=re.compile(r"^(Spring|Summer|Autumn|Winter) brings (?P<c>clearer|heavier) (skies|clouds)",re.I)
n=0; out=[]
for x in d:
    g=x['gemini']
    if not g.get('applicable'): continue
    name=x['name']; ca=cl[x['id']].get('clearAdj') or cl[x['id']]['clear']
    single={tuple(b['months']) for b in raw[name]['gemini']['blurbs'] if len(b['months'])==1}
    for b in g['blurbs']:
        key=(name,MN[b['months'][0]-1])
        if len(b['months'])==1 and key in RESTORE and tuple(b['months']) in single:
            if b['text']!=RESTORE[key]: b['text']=RESTORE[key]; n+=1
            continue
        if len(b['months'])==1 and tuple(b['months']) in single: continue   # a month that stands alone keeps its change words

json.dump(d,open(sys.argv[2],'w'),indent=1,ensure_ascii=False); print(n,'texts changed')
