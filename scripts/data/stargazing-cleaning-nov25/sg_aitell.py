"""Skeptical AI-tell pass (27 Nov 2026), stage 9. Input sg-stage8.json, output sg-stage9.json.
The owner asked for a read as a skeptical human looking for signs of AI writing. Gemini's blurbs and the engine's stock sentences carried
brochure verbs (provide, offer, reveal), 'look up', 'window of full darkness', 'a clear night is a bonus', 'hit and miss', 'patchy', 'gets in the way',
and a few sentences repeated 10 to 17 times across places. Every distinct sentence below was rewritten by hand: same facts, plainer words.
Sentences with several rewrites rotate by place so a reader scanning many places does not meet the same line again and again."""
import json,re,sys,hashlib
d=json.load(open(sys.argv[1]))
HERS=('Chiapas','Chiang Mai & Northern Thailand')  # rewritten by the owner herself: her wording is never changed
def h(s,n): return int(hashlib.md5(s.encode()).hexdigest(),16)%n
EX={
"Stargazing is good whenever the sky is clear, though cloud is a regular visitor.":"Stargazing is good whenever the sky is clear, though cloud is frequent.",
"Skies are good, though cloud spoils some nights.":"Skies are good, though cloud covers some nights.",
"Nights at high elevation are very cold, and some mountain passes and remote roads are closed by snow.":"Nights at high elevation are very cold, and some mountain passes and back roads are closed by snow.",
"The sky gets fully dark, providing excellent conditions for stargazing when the frequent clouds break.":"The sky gets fully dark, and stargazing is excellent when the frequent clouds break.",
"Cloud cover is moderate, allowing for good stargazing when the weather is clear.":"Cloud cover is moderate, and stargazing is good when the sky is clear.",
"Cloud cover is moderate, and the high mountain roads are fully open, allowing easy travel to the darkest sites.":"Cloud cover is moderate, and the high mountain roads are fully open, so the darkest sites are easy to reach.",
"Clouds are common, but clear nights provide excellent conditions for stargazing.":"Clouds are common, but clear nights are excellent for stargazing.",
"Long nights provide ample time for stargazing, but heavy cloud often obscures the view.":None,
"Long nights provide plenty of time for stargazing, but heavy cloud often obscures the view.":"The nights are long, but heavy cloud often hides the view.",
"Mostly clear skies and cool nights provide excellent stargazing conditions.":"Mostly clear skies and cool nights make for excellent stargazing.",
"Summer offers the clearest skies of the year, with very little cloud cover.":"Summer has the clearest skies of the year, with very little cloud.",
"The sky is mostly clear, providing excellent conditions for viewing the stars.":"The sky is mostly clear and the stars show well.",
"Autumn offers the clearest skies of the year.":"Autumn has the clearest skies of the year.",
"Breaks in the clouds provide good opportunities to see a wide array of stars.":"Breaks in the cloud give good chances to see many stars.",
"Breaks in the weather still reveal plenty of stars.":"Breaks in the weather still show plenty of stars.",
"Brief breaks in the heavy cloud cover offer glimpses of a very dark sky.":"Brief breaks in the heavy cloud show a very dark sky.",
"Clear nights still offer a sky full of stars.":"Clear nights still show a sky full of stars.",
"Cloud comes and goes, but clear nights offer good stargazing.":"Cloud comes and goes, but clear nights are good for stargazing.",
"Cloud cover begins to break up, revealing very dark skies.":"Cloud cover begins to break up, and the skies are very dark.",
"Cloud cover increases again, making clear nights less reliable.":"Cloud cover increases again, so clear nights are less reliable.",
"Cloud cover increases significantly, and seasonal smoke peaks, making it harder to get a clear view of the stars and the Milky Way.":"Cloud cover increases significantly and seasonal smoke peaks, so a clear view of the stars and the Milky Way is harder to get.",
"Cloud cover is at its lowest, providing clearer and very dark skies for observing the stars from the islands or the water.":"Cloud cover is at its lowest, so the skies are clearer and very dark over the islands and the water.",
"Cloud cover is frequent, but clear nights offer dark skies.":"Cloud cover is frequent, but clear nights have dark skies.",
"Cloud cover is frequent, but clear nights provide dark skies.":"Cloud cover is frequent, but clear nights have dark skies.",
"Cloud cover is moderate, making it easier to spot the stars.":"Cloud cover is moderate, so the stars are easier to spot.",
"Cloud cover is moderate, with plenty of darkness for stargazing.":"Cloud cover is moderate and the sky is dark for stargazing.",
"Cloud cover often obscures the sky, but the darker areas offer good views of the winter constellations on clear nights.":"Cloud often hides the sky, but the darker areas give good views of the winter constellations on clear nights.",
"Cloud cover remains a factor, but clear nights still offer very dark skies away from the towns.":"Cloud remains a factor, but clear nights still have very dark skies away from the towns.",
"Cloud cover remains a factor, but clear nights still provide very dark skies away from the towns.":"Cloud remains a factor, but clear nights still have very dark skies away from the towns.",
"Cloud cover remains relatively low, offering decent chances for clear nights outside the urban glow.":"Cloud cover stays fairly low, with fair chances of a clear night outside the urban glow.",
"Cloud dominates, so any clear night is a bonus, and the window of full darkness is very brief.":"Cloud covers most nights, and full darkness before dawn is very brief.",
"Cloud interrupts the view on many nights, and the window of full darkness before dawn is brief.":"Cloud interrupts the view on many nights, and full darkness before dawn is brief.",
"Cloud is frequent, but clear nights still offer good views.":"Cloud is frequent, but clear nights still give good views.",
"Cloud is frequent, but clear spells still offer good views of the stars.":"Cloud is frequent, but clear spells still give good views of the stars.",
"Cloud is frequent, but the skies still offer good viewing when clear.":"Cloud is frequent, but the skies are still good when clear.",
"Clouds are common, but clear nights provide excellent conditions for stargazing, and the bright core of the Milky Way is well placed in the night sky.":"Clouds are common, but clear nights are excellent for stargazing, and the Milky Way's bright core is well placed.",
"Clouds are frequent and high mountain passes often close due to snow, limiting access to the darkest remote areas.":"Clouds are frequent and the high mountain passes are often closed by snow, which limits access to the darkest areas.",
"Clouds are frequent, but the sky gets fully dark for part of the night, and clear nights offer a good view of the stars.":"Clouds are frequent, but the sky gets fully dark for part of the night, and clear nights give a good view of the stars.",
"Clouds are heavier as the wet season nears, though many nights still offer clear views.":"Clouds are heavier as the wet season nears, though many nights are still clear.",
"Clouds are heavier as the wet season nears, though some nights still offer clear views.":"Clouds are heavier as the wet season nears, though some nights are still clear.",
"Clouds are moderate, but the window of full darkness is brief.":"Clouds are moderate, but full darkness is brief.",
"Clouds begin to break as the rains ease, revealing a very dark sky on clearer nights.":"Clouds begin to break as the rains ease, and clearer nights have a very dark sky.",
"Clouds begin to break as the wet season ends, providing occasional clear nights for stargazing.":"Clouds begin to break as the wet season ends, giving occasional clear nights for stargazing.",
"Clouds often hide the sky, but clear nights offer excellent views.":"Clouds often hide the sky, but clear nights give excellent views.",
"Clouds return more frequently, though clear nights still offer excellent stargazing.":"Clouds return more frequently, though clear nights are still excellent for stargazing.",
"Clouds return more often, and regional smoke can sometimes haze the sky, but clear nights still provide good views.":"Clouds return more often, and regional smoke can sometimes haze the sky, but clear nights still give good views.",
"Conditions are good for stargazing in the remote parts of the islands.":"Conditions are good for stargazing in the quieter parts of the islands.",
"Dark skies offer good viewing when the weather is clear.":"Dark skies give good viewing when the weather is clear.",
"Dense cloud cover dominates the nights, making it difficult to see the stars.":"Dense cloud covers the nights, so the stars are hard to see.",
"Fall provides some of the clearest skies of the year, with very low cloud cover.":"Fall has some of the clearest skies of the year, with very little cloud.",
"Heavy cloud cover remains the primary obstacle, often obscuring the sky, but clear nights reveal a very dark sky.":"Heavy cloud remains the main obstacle and often hides the sky, but clear nights have a very dark sky.",
"Heavy clouds often block the view, but clear nights reveal a very dark sky.":"Heavy clouds often block the view, but clear nights have a very dark sky.",
"Heavy monsoon clouds cover the sky most nights, making it difficult to see the stars.":"Heavy monsoon clouds cover the sky most nights, so the stars are hard to see.",
"Late summer offers the clearest skies of the year.":"Late summer has the clearest skies of the year.",
"Long nights make the stars stand out sharply when the weather cooperates, but heavy cloud frequently hides the sky.":"Long nights make the stars stand out sharply when it is clear, but heavy cloud frequently hides the sky.",
"Long nights provide the best chances to see the stars, though heavy cloud cover often hides the sky.":"Long nights give the best chances to see the stars, though heavy cloud often hides the sky.",
"Long winter nights provide ample time for stargazing, though heavy cloud cover frequently blocks the view.":"The long winter nights give plenty of time for stargazing, though heavy cloud frequently blocks the view.",
"Long, dark nights and the fewest clouds of the year make this the best time to look up.":"Long, dark nights and the fewest clouds of the year make this the best time for stargazing.",
"Long, dark nights make this the best stargazing of the year, and clear spells reveal a very dark sky.":"Long, dark nights make this the best stargazing of the year, and clear spells have a very dark sky.",
"March offers a good balance of long, fully dark nights and relatively clear skies.":"March balances long, fully dark nights with relatively clear skies.",
"Mostly clear nights make this the best time to look up, and the bright core of the Milky Way is well placed over the very dark, transparent skies of the Madonie and Nebrodi parks.":"Mostly clear nights make this the best time for stargazing, and the Milky Way's bright core is well placed over the very dark, transparent skies of the Madonie and Nebrodi parks.",
"Mostly clear skies make this the best time to look up from the coast and jungle.":"Mostly clear skies make this the best time for stargazing from the coast and jungle.",
"Mostly clear skies make this the best time to look up, and the bright core of the Milky Way is well placed after dark.":"Mostly clear skies make this the best time for stargazing, and the Milky Way's bright core is well placed after dark.",
"Mostly clear skies make this the best time to look up.":"Mostly clear skies make this the best time for stargazing.",
"Mostly clear skies provide excellent stargazing, and the Milky Way's bright core is well placed for viewing.":"Mostly clear skies make for excellent stargazing, and the Milky Way's bright core is well placed.",
"Mostly clear skies provide excellent stargazing.":"Mostly clear skies make for excellent stargazing.",
"Mostly clear skies provide the best conditions of the year for stargazing, and the Milky Way's bright core is well placed for viewing.":"Mostly clear skies make this the best stargazing of the year, and the Milky Way's bright core is well placed.",
"Mountain roads to remote sites are generally open.":"The mountain roads to the darker sites are generally open.",
"Night skies are fairly clear, and the dark skies of the inland parks offer excellent stargazing conditions.":"Night skies are fairly clear, and the dark skies of the inland parks are excellent for stargazing.",
"Nights are cold and often cloudy, but clear breaks reveal a very dark sky.":"Nights are cold and often cloudy, but clear breaks show a very dark sky.",
"Nights are long and fully dark, allowing for good stargazing on clear nights.":"Nights are long and fully dark, which suits stargazing on clear nights.",
"Nights are long and very dark, providing ample time to look for stars.":"Nights are long and very dark, with plenty of time to look for stars.",
"On clear nights, the cold mountain air provides crisp views.":"On clear nights, the cold mountain air gives crisp views.",
"Skies are clear enough to reveal more stars.":"Skies are clear enough to show more stars.",
"Skies are fairly clear, making this a strong time to look up.":"Skies are fairly clear, which makes this a good time for stargazing.",
"Skies are fairly clear, making this the best time to look up.":"Skies are fairly clear, which makes this the best time for stargazing.",
"Skies are fairly clear, providing good conditions for stargazing.":"Skies are fairly clear, and conditions are good for stargazing.",
"Skies are fairly clear, providing good opportunities to see the stars.":"Skies are fairly clear, with good chances to see the stars.",
"Skies are moderately clear, revealing very dark nights.":"Skies are moderately clear and the nights are very dark.",
"Skies are mostly clear, providing good stargazing.":"Skies are mostly clear and stargazing is good.",
"Skies are mostly clear, providing some of the best stargazing of the year.":"Skies are mostly clear, and this is some of the best stargazing of the year.",
"Skies are often clear, and the lengthening nights make this one of the best times to look up.":"Skies are often clear, and the lengthening nights make this one of the best times for stargazing.",
"Skies are often clear, providing good viewing conditions.":"Skies are often clear, and viewing is good.",
"Skies are often clearer this month, providing good conditions for stargazing along the coast.":"Skies are often clearer this month, and stargazing along the coast is good.",
"Skies are partly clear, giving stargazers a chance to see the constellations on clear nights.":"Skies are partly clear, so there is a chance to see the constellations on clear nights.",
"Skies stay very clear, with little night cloud, and the dark desert skies provide excellent viewing.":"Skies stay very clear, with little night cloud, and the dark desert skies are excellent for viewing.",
"Slightly clearer skies offer some of the best viewing conditions of the year.":"Slightly clearer skies make this some of the best viewing of the year.",
"Spring and early summer offer very clear skies and excellent stargazing conditions.":"Spring and early summer have very clear skies and excellent stargazing.",
"Spring and early summer provide mostly clear skies and excellent stargazing conditions.":"Spring and early summer have mostly clear skies and excellent stargazing.",
"Stargazers can still catch clear skies on many nights, though passing tropical showers are common.":"Clear skies still come on many nights, though passing tropical showers are common.",
"Stargazing is decent, but heavy smoke and haze often drift in from the surrounding regions, washing out the fainter stars.":"Stargazing is fair, but heavy smoke and haze often drift in from the surrounding regions and wash out the fainter stars.",
"Summer offers mostly clear skies, making this the best time to drive out of the city.":"Summer has mostly clear skies, which makes it the best time to drive out of the city.",
"Summer offers the clearest skies of the year, though not every night is clear.":"Summer has the clearest skies of the year, though not every night is clear.",
"Summer provides clear skies, with very little cloud cover.":"Summer has clear skies, with very little cloud.",
"The Milky Way is well placed, but the window of full darkness is brief.":"The Milky Way is well placed, but full darkness is brief.",
"The bright core of the Milky Way is well placed after dark, and breaks in the weather still reveal plenty of stars, though cloud gets in the way on some nights.":"The Milky Way's bright core is well placed after dark, and breaks in the weather still show plenty of stars, though cloud covers the sky on some nights.",
"The clearest skies of the year make this the best time to look up.":"The clearest skies of the year make this the best time for stargazing.",
"The clearest skies of the year, with low cloud cover making it the best time to look for stars, though the bright core of the Milky Way is below the horizon all night.":"These are the clearest skies of the year, with little cloud, so it is the best time to look for stars, though the Milky Way's bright core is below the horizon all night.",
"The clearest skies of the year, with low cloud cover making it the best time to look for stars.":"These are the clearest skies of the year, with little cloud, so it is the best time to look for stars.",
"The crisp, cold air can provide sharp views of the winter constellations when the sky is clear.":"The crisp, cold air gives sharp views of the winter constellations when the sky is clear.",
"The dark rural areas provide good conditions for stargazing.":"The dark rural areas are good for stargazing.",
"The dark skies still offer excellent views of winter constellations.":"The dark skies still give excellent views of winter constellations.",
"The desert skies are mostly clear, providing good views of the stars.":"The desert skies are mostly clear and the stars show well.",
"The dry season brings mostly clear skies and very dark nights, making this the best time to look up, though the bright core of the Milky Way is below the horizon all night.":"The dry season brings mostly clear skies and very dark nights, making this the best time for stargazing, though the Milky Way's bright core is below the horizon all night.",
"The nights are brief, and moderate cloud cover limits the viewing window.":"The nights are brief, and moderate cloud limits the viewing time.",
"The nights are mostly clear, making it the best time to head to remote areas for dark skies, though the Milky Way's bright core stays below the horizon all night.":"The nights are mostly clear, which makes it the best time to head out for dark skies, though the Milky Way's bright core stays below the horizon all night.",
"The nights are mostly clear, making it the best time to head to remote areas for dark skies.":"The nights are mostly clear, which makes it the best time to head out for dark skies.",
"The nights are noticeably shorter, reducing the window of fully dark skies to a few hours before dawn.":"The nights are noticeably shorter, so fully dark skies last only a few hours before dawn.",
"The nights are shorter, but the skies are relatively clear when the weather cooperates.":"The nights are shorter, but the skies are relatively clear on good nights.",
"The nights are very short, leaving only a brief window of full darkness before dawn.":"The nights are very short, with only a brief spell of full darkness before dawn.",
"The shorter nights limit the viewing window.":"The shorter nights limit the viewing time.",
"The skies are mostly clear, providing good conditions for stargazing.":"The skies are mostly clear and conditions are good for stargazing.",
"The skies are mostly clear, providing the best stargazing conditions of the year, though some early agricultural haze can appear.":"The skies are mostly clear, which makes this the best stargazing of the year, though some early agricultural haze can appear.",
"The skies are very dark and mostly clear, providing excellent conditions for viewing the stars, though the Milky Way's bright core is not up at night.":"The skies are very dark and mostly clear, which is excellent for viewing the stars, though the Milky Way's bright core is not up at night.",
"The skies clear up significantly, providing very dark and mostly clear nights for observing the stars.":"The skies clear up significantly, and the nights are very dark and mostly clear.",
"The sky gets fully dark for a few hours each night, and clear nights offer good stargazing, though heavy clouds often block the view.":"The sky gets fully dark for a few hours each night, and clear nights are good for stargazing, though heavy clouds often block the view.",
"The sky gets fully dark, but persistent cloud cover remains a major hurdle for stargazers.":"The sky gets fully dark, but persistent cloud remains a major obstacle.",
"The sky stays very dark around the clock, and clear spells reveal a brilliant canopy of stars.":"The sky stays very dark around the clock, and clear spells show a sky full of stars.",
"The wet season ends and night skies begin to clear, revealing a very dark sky outside the city.":"The wet season ends and night skies begin to clear, and the sky outside the city is very dark.",
"The window of full darkness is very brief in May.":"Full darkness is very brief in May.",
"The window of full darkness is very brief, and clouds are common.":"Full darkness is very brief, and clouds are common.",
"The window of fully dark skies shrinks to just a few hours.":"Fully dark skies shrink to just a few hours.",
"Thick clouds cover the sky almost every night, making it difficult to see the stars.":"Thick clouds cover the sky almost every night, so the stars are hard to see.",
"This is the cloudiest time of the year, and heavy snow keeps many high-altitude roads closed, making it difficult to reach remote stargazing sites.":"This is the cloudiest time of the year, and heavy snow keeps many high-altitude roads closed, so the stargazing sites are hard to reach.",
"Very clear skies make this the best time to look up.":"Very clear skies make this the best time for stargazing.",
"Very dark, mostly clear skies offer the best stargazing conditions.":"Very dark, mostly clear skies make for the best stargazing.",
# long-night family (several wordings), all say: nights are long and dark but heavy cloud hides the stars
"Long nights provide plenty of darkness, but heavy cloud cover often hides the stars.":"The nights are long and dark, but heavy cloud often hides the stars.",
"Long nights offer plenty of darkness, but heavy cloud cover often hides the stars.":"The nights are long and dark, but heavy cloud often hides the stars.",
"Long nights provide ample darkness, but heavy cloud often obscures the stars.":"The nights are long and dark, but heavy cloud often hides the stars.",
"Long nights provide plenty of darkness, but heavy cloud cover frequently hides the stars.":"The nights are long and dark, but heavy cloud frequently hides the stars.",
"Long nights offer plenty of darkness, but heavy clouds frequently block the stars.":"The nights are long and dark, but heavy clouds frequently block the stars.",
"Long nights provide ample darkness, though heavy clouds often block the view.":"The nights are long and dark, though heavy clouds often block the view.",
"Long nights provide plenty of darkness, but heavy clouds frequently hide the sky.":"The nights are long and dark, but heavy clouds frequently hide the sky.",
"Long nights provide plenty of darkness, though heavy clouds often block the view.":"The nights are long and dark, though heavy clouds often block the view.",
"Long nights provide plenty of darkness, though heavy clouds often hide the stars.":"The nights are long and dark, though heavy clouds often hide the stars.",
"Long nights provide ample time for stargazing, but heavy cloud often obscures the view.":"The nights are long, but heavy cloud often hides the view.",
}
EX={k:v for k,v in EX.items() if v}
# stock sentences that repeat across many places: three or four wordings each, chosen by place
ROT={
"Cloud dominates, so any clear night is a bonus.":["Cloud covers most nights, so a clear one is worth waiting for.","Cloud is the norm, so allow a few tries for a clear night.","Clear nights are the exception here."],
"Cloud covers most nights, so a clear night is a bonus.":["Most nights are cloudy, so a clear one is worth waiting for.","Cloud is the norm, so allow a few tries for a clear night.","Cloud covers the sky on most nights, and clear spells are short."],
"Cloud blocks the stars on most nights, so a clear night is a bonus.":["Cloud hides the stars on most nights, so a clear one is worth waiting for.","Most nights are cloudy, so allow a few tries for a clear one.","The stars are hidden by cloud on most nights."],
"Cloud interrupts the view on many nights.":["Many nights are cloudy.","Cloud covers the sky on many nights.","Cloud cuts the view short on many nights."],
"Skies are at their best, with some cloud.":["These are the best skies of the year, though some nights are cloudy.","The skies are at their best, though some nights are cloudy.","Skies are at their best, with some cloud."],
"Twilight lingers all night and the faintest stars are lost, but most stars still show.":["Twilight lingers all night and the faintest stars are lost, but most stars still show.","Twilight lasts all night, so the faintest stars are lost, though most still show.","The sky stays in twilight all night, so the faintest stars are lost, but most still show."],
"The bright core of the Milky Way is well placed in the night sky.":["The bright core of the Milky Way is well placed during the night.","The Milky Way's bright core is well placed after dark.","The Milky Way's bright core is up and well placed."],
"Cloud is common, and results are patchy.":["Cloud is common, so results vary from night to night.","Cloud is common, so results are uneven."],
"Cloud is common, so stargazing is hit and miss.":["Cloud is common, so stargazing depends on the night.","Cloud is common, so results vary from night to night."],
"Cloud on many nights makes for patchy results.":["Cloud on many nights makes results uneven.","Cloud on many nights means results vary."],
"Cloud on many nights makes stargazing hit and miss.":["With cloud on many nights, stargazing depends on the night.","Cloud on many nights means results vary."],
"Many nights are lost to cloud, so results are patchy.":["Many nights are lost to cloud, so results are uneven.","Many nights are lost to cloud, so results vary."],
"Results are patchy, with cloud on many nights.":["Results are uneven, with cloud on many nights.","Results vary, with cloud on many nights."],
"Stargazing is hit and miss, with cloud on many nights.":["Stargazing varies from night to night, with cloud on many nights.","Results vary, with cloud on many nights."],
"Stargazing is hit and miss, with cloud on many nights and shorter nights cutting into the time available.":["Stargazing varies from night to night, with cloud on many nights and shorter nights cutting into the time available."],
"Stargazing is at its best, though cloud still gets in the way on some nights.":["This is the best stargazing of the year, though cloud still covers some nights.","Stargazing is at its best, though some nights are still cloudy."],
"Stargazing is at its best.":["This is the best stargazing of the year.","Stargazing is at its best."],
"Cloud gets in the way on most nights.":["Cloud covers the sky on most nights.","Most nights are cloudy."],
"These are the better skies of the year, though cloud still gets in the way.":["These are the better skies of the year, though cloud still covers some nights.","The skies are better now, though some nights are still cloudy."],
"Skies are at their best, with some cloud, and the Milky Way's bright core is well placed.":["These are the best skies of the year, though some nights are cloudy, and the Milky Way's bright core is well placed."],
"Skies are at their best, with some cloud, and the bright core of the Milky Way is well placed after dark.":["These are the best skies of the year, though some nights are cloudy, and the Milky Way's bright core is well placed after dark."],
}
MAN={
"The skies are very dark for a good portion of the night and the stars shine brightly.":"The skies are very dark for a good part of the night and the stars show clearly.",
"Heavy clouds often block the view, so clear nights are highly prized.":"Heavy clouds often block the view, so clear nights are worth waiting for.",
"Skies are at their clearest, the best conditions of the year for stargazing.":"Skies are at their clearest, with the best stargazing of the year.",
"Monsoon rain and thick cloud cover still dominate the nights.":"Monsoon rain and thick cloud still cover the nights.",
"Skies clear up considerably, offering mostly clear views of the stars.":"Skies clear up considerably and the stars are mostly in view.",
"Skies are at their clearest, offering the best conditions of the year for stargazing.":"Skies are at their clearest, with the best stargazing of the year.",
"Heavy night clouds dominate, often blocking the sky entirely.":"Heavy night clouds cover the sky, often blocking it entirely.",
"Heavy night cloud cover dominates the wet season, severely limiting stargazing opportunities.":"Heavy night cloud is the rule through the wet season, severely limiting stargazing.",
"Heavy night cloud cover dominates the wet season.":"Heavy night cloud is the rule through the wet season.",
"Heavy cloud cover dominates the nights during the wet season.":"Heavy cloud covers most nights during the wet season.",
"Heavy cloud dominates the nights in the wet season.":"Heavy cloud covers most nights in the wet season.",
"These are among the best conditions for stargazing.":"This is among the best stargazing of the year.",
"These are the best conditions for stargazing, and the Milky Way's bright core is well placed.":"This is the best stargazing of the year, and the Milky Way's bright core is well placed.",
"These are the best conditions for viewing the stars, with clearer skies, and the Milky Way's bright core is well placed.":"This is the best viewing of the year, with clearer skies, and the Milky Way's bright core is well placed.",
"These are the clearest skies and the best conditions for stargazing, though temperatures are very cold, and the bright core of the Milky Way is well placed after dark.":"These are the clearest skies and the best stargazing, though temperatures are very cold, and the Milky Way's bright core is well placed after dark.",
"These are the clearest skies and the best conditions for stargazing, though temperatures are very cold.":"These are the clearest skies and the best stargazing, though temperatures are very cold.",
"Viewing conditions are generally favorable, though not every night is clear.":"Viewing is generally good, though not every night is clear.",
}
RX=[(r"\b(among )?the best conditions of the year",r"\1the best skies of the year"),
    (r"\bsome of the best conditions of the year","some of the best skies of the year"),
    (r"\bbest conditions of the year","best skies of the year"),
    (r"\b([Cc])loud (still )?gets in the way on (many|most|some) nights",lambda m:"%sloud %scovers the sky on %s nights"%(m.group(1),m.group(2) or '',m.group(3))),
    (r"\bcloud cover dominates the (night sky|sky|nights)",r"cloud covers the \1"),
    (r"\bgets in the way\b","covers some nights"),
    (r"\bis at its best\b","is best"),
    (r"\bin the night sky\b","after dark"),
    (r",\s+(offering|giving)\s+",", with "),
    (r"\bdominates the (night sky|sky|nights)",r"covers the \1"),
    (r"\bdominate the (night sky|sky|nights)",r"cover the \1"),
    (r"\bthe best stargazing conditions of the year","the best stargazing of the year"),
    (r"\bthe best conditions of the year for stargazing","the best stargazing of the year"),
    (r"\b(excellent|good|best|the best) stargazing conditions",r"\1 stargazing"),
    (r"\b(excellent|good|the best|best) conditions for stargazing",r"\1 stargazing"),
    (r"\b(excellent|good|the best|best) conditions for viewing the stars",r"\1 viewing of the stars"),
    (r"\bgood conditions for viewing the stars",r"good viewing of the stars"),
    (r"\bsee countless stars","see many stars")]
n=0
for x in d:
    g=x['gemini']
    if not g.get('applicable') or x['name'] in HERS: continue
    for b in g['blurbs']:
        out=[]
        for s in re.split(r'(?<=[.!?])\s+',b['text']):
            t=s
            if s in EX: t=EX[s]
            elif s in ROT: v=ROT[s]; t=v[h(x['name']+s,len(v))]
            elif s in MAN: t=MAN[s]
            for pat,rep in RX: t=re.sub(pat,rep,t)
            if t!=s: n+=1
            out.append(t)
        b['text']=' '.join(out)
SUBS=[(r"\bHeavy cloud cover\b","Heavy cloud"),(r"\bFrequent cloud cover\b","Frequent cloud"),(r"\bCloud cover is\b","Cloud is"),(r"\bfrequently\b","often"),(r"\boften\b","frequently"),
      (r"\bhides\b","blocks"),(r"\bblocks\b","hides"),(r"\bobscures?\b",lambda m:"hides" if m.group(0).endswith('s') else "hide"),(r"\bClouds are frequent\b","Cloud is frequent"),(r"^Skies are","The skies are"),(r"^The skies are","Skies are")]
dn=0
for x in d:
    g=x['gemini']
    if not g.get('applicable') or x['name'] in HERS: continue
    seen=set()
    for b in g['blurbs']:
        t=b['text']
        if t in seen:
            for pat,rep in SUBS:
                u=re.sub(pat,rep,t,count=1)
                if u!=t and u not in seen: t=u; break
            b['text']=t; dn+=1
        seen.add(t)
print(dn,'repeated blurbs reworded')
json.dump(d,open(sys.argv[2],'w'),indent=1,ensure_ascii=False); print(n,'sentences rewritten')
