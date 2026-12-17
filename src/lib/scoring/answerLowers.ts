/**
 * Quiz answers lift, they don't lower (owner, 16 Dec 2026: "let's go back to the 'quiz can help not detract' theme"; agreed to every call in
 * the quiz-lift review, https://claude.ai/artifact/3p9hVKvEv5bStmD9BNFVBQ, and "ok let's try the .5 boost").
 *
 * A matching answer adds up to `answerLiftPoints` (0.5) to the interest, all answers together at most `answerLiftCap` (1.0); a miss costs
 * nothing. The only exception is listed here: the cautious answers where a miss means the trip would not work for you (your body, your skill,
 * safety, rules you won't accept, or something that makes it impossible). Picking one of these keeps today's mark-down for that question.
 * Keys are "interest/question", values the answer positions (0 = first option). Anything not listed only lifts.
 */
export const ANSWER_LOWERS: Readonly<Record<string, readonly number[]>> = {
  'wildlifeViewing/q6': [0], // By road the whole way
  'whaleWatching/q1': [2], // I get queasy
  'indigenousCultures/q2': [0], // A comfortable hotel
  'indigenousCultures/q3': [0], // Near a city
  'cyclingRoad/q1': [0], // Easy, a couple of hours
  'cyclingRoad/q2': [0, 1, 2, 3], // the bike you want can't be rented
  'cyclingRoad/q3': [0], // Dedicated paths and quiet roads only
  'cyclingRoad/q4': [0], // Guided with a support van
  'cyclingRoad/q5': [0], // Beginner on green trails
  'stargazing/q2': [0], // Warm nights only
  'campingBackcountry/q1': [0], // A campground with facilities
  'campingBackcountry/q2': [1, 2], // Rent locally / A guided trip
  'campingBackcountry/q3': [0], // Prefer places with no bears
  'campingBackcountry/q4': [0], // Warm nights only
  'geologyVolcanoes/q2': [0], // Only safe, open sites
  'scenicLandscapes/q1': [0], // From the car or a viewpoint
  'scenicLandscapes/q3': [0], // Roadside and short walks
  'wildflowerBlooms/q2': [0], // From the car or a train
  'auroraChasing/q1': [0], // Mild winter only
  'auroraChasing/q2': [0, 1, 2], // the way you want to chase isn't possible
  'auroraChasing/q3': [0], // 2 to 3 nights
  'skiingSnowboarding/q1': [0], // Beginner
  'surfing/q1': [0, 1], // Never surfed, Learning
  'surfing/q3': [0], // A friendly line-up
  'surfing/q4': [0, 1], // no wetsuit, spring suit only
  'surfing/q5': [0], // Sand-bottom waves
  'mountaineering/q1': [0, 1], // Never climbed, Beginner
  'mountaineering/q2': [0], // Always guided
  'mountaineering/q4': [0], // Rent locally
  'golf/q3': [0], // Walk-on access
  'kayakingRafting/q1': [0], // A gentle float
  'kayakingRafting/q2': [0], // Guided
  'kayakingRafting/q3': [0], // Warm water only
  'kayakingRafting/q4': [0, 1], // Never paddled, A little
  'windSports/q2': [0], // Beginner, need lessons
  'windSports/q4': [0], // Rent locally
  'adventureSports/q1': [0], // Certified operators only
  'adventureSports/q2': [0], // Easy, no fitness needed
  'sailing/q1': [0], // A skipper does it all
  'sailing/q3': [0], // Flat and sheltered
  'sailing/q4': [0], // No experience
  'fishing/q2': [0], // Never fished
  'fishing/q3': [0], // Always guided
  'festivals/q2': [0], // Walk-up
  'festivals/q3': [0], // Dry and mild only
  'religiousSites/q1': [2], // No restrictions please
  'wineSpirits/q1': [0, 1, 2], // the way between tastings doesn't work
  'fineDining/q2': [0], // Walk-in
  'fineDining/q3': [0], // Up to $100
  'sunbathing/q1': [0], // Gentle sun
  'sunbathing/q2': [0], // Dry season only
  'sunbathing/q3': [0], // Calm only
  'spaWellness/q2': [0], // Swimwear only
  'shopping/q1': [2], // Fixed prices please
  'yogaRetreats/q1': [0], // Beginner
  'yogaRetreats/q4': [0], // A weekend
  'hiking/q3': [0], // Stay low
  'hiking/q4': [0], // I decide on the day
  'birding/q2': [0], // No guide
  'birding/q3': [0], // Mostly from the car or the lodge
  'diving/q1': [0, 1, 2, 3], // the certification can't do the dives
  'diving/q2': [0], // Calm water only
  'diving/q3': [0], // Warm water, no wetsuit
  'beachesSwimming/q1': [0, 1], // Bath warm, Warm
  'beachesSwimming/q3': [0, 1], // Flat and still, Gentle small waves
  'streetFood/q2': [0], // Very careful
  'historyArchaeology/q3': [0], // Flat, paved sites
};

export const lowerOnFor = (interestKey: string, questionKey: string): number[] => [...(ANSWER_LOWERS[`${interestKey}/${questionKey}`] ?? [])];

/** Whether these picks only lift: true unless one of them is a cautious answer that may still lower. */
export const picksOnlyLift = (lowerOn: readonly number[] | undefined, picked: readonly number[]): boolean => !picked.some((i) => lowerOn?.includes(i));
