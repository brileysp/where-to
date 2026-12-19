'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { OnboardingChip } from '@/lib/db/queries/onboarding-chips';
import { barPoints, barTotal, deeperItems, firstUnansweredGate, gateItems, gatePercent, newItems, qid, toUnlock, type LiveItem, type LiveStep, type Skipped } from '@/lib/onboarding/live-questions';
import type { MatchSetups } from '@/lib/onboarding/live-types';
import { orderedByLevel, type Levels } from '@/lib/onboarding/levels';
import type { InterestAnswers } from '@/lib/onboarding/profile';

/**
 * The state machine behind the live questions (the approved mockup). What the traveler picked and answered lives in the flow (so it is saved
 * with the profile); this hook keeps only what is on screen: which step, which question, whether the box is open, and the unlock sequence.
 */

export interface LiveFlowArgs {
  setups: MatchSetups;
  levels: Levels;
  subs: Record<string, string[]>;
  qa: InterestAnswers;
  chips: Record<string, OnboardingChip[]>;
  returning: boolean;
  /** Places the traveler marked Visited or Saved. */
  marks: number;
  onAnswer: (interest: string, questionKey: string, picks: number[]) => void;
  onTick: (interest: string, chip: string) => void;
  onAddInterest: (interest: string) => void;
  onRemoveInterest: (interest: string) => void;
  /** A line about what this answer did to the list, worked out before it is stored. Null = nothing worth saying. */
  describeMove: (interest: string, questionKey: string, picks: number[]) => string | null;
}

/**
 * What the Travel DNA meter shows before any question is answered: everything picked on the way in counts as 50 of it. The meter carries on from page to
 * page (owner, 30 Nov 2026): the intro 0 to 5, after the interests 5 to 20, before the dates 20 to 35, and the last globe moment 35 to 50.
 */
export const DNA_START_PERCENT = 50;
/** The Travel DNA when "You" is done; the hand-off screen shows it, then counts up to DNA_HANDOFF_PERCENT. */
export const DNA_PREFERENCES_PERCENT = 35;
/**
 * What the hand-off screen counts up to, and where the Travel DNA stays through the trip questions; the last board before the list plays the
 * meter from here to DNA_START_PERCENT (owner, 18 Dec 2026: "spin up to 40% before the icon travels to the corner. that means the next time
 * we show DNA % it needs to start from 40% and tick up from there", P117).
 */
export const DNA_HANDOFF_PERCENT = 40;

/** The meter runs from DNA_START_PERCENT to 100 over the questions, chips and extras the bar counts. */
const onMeter = (share: number): number => DNA_START_PERCENT + ((100 - DNA_START_PERCENT) * share);

export type TeaserState = 'off' | 'on' | 'done';
export type FillState = 'none' | 'hold' | 'run';

export function useLiveFlow(a: LiveFlowArgs) {
  const { setups, levels, subs, qa } = a;
  // What the traveler had when the screen opened: these fix the first batch and the bar's total, so adding interests later never moves them.
  const [initial] = useState(() => {
    const all = Object.keys(levels);
    const ordered = orderedByLevel(levels);
    // The interests starred as top; a traveler who starred none (or whose interests came from their photos) is asked about their first five.
    const starred = ordered.filter((k) => levels[k] === 'top');
    const top = starred.length ? starred : ordered.filter((k) => setups[k]).slice(0, 5);
    return { all, keys: all.filter((k) => setups[k]), top, gate: gateItems(top, setups, subs) };
  });
  const gate = initial.gate;
  const applies = gate.length > 0;

  const [skipped, setSkipped] = useState<Record<string, boolean>>({});
  const startPos = useMemo(() => firstUnansweredGate(gate, qa, {}), []); // eslint-disable-line react-hooks/exhaustive-deps
  const anyTicked = initial.all.some((k) => (subs[k] ?? []).length > 0);
  const alreadyOpen = applies && (a.returning || startPos >= gate.length);
  const [step, setStep] = useState<LiveStep>(alreadyOpen ? (anyTicked ? 'interests' : 'chips') : 'q1');
  const [j, setJ] = useState(alreadyOpen ? 0 : startPos);
  const [deeper, setDeeper] = useState<LiveItem[]>([]);
  const [nq, setNq] = useState<LiveItem[]>([]);
  const [chipsDone, setChipsDone] = useState(alreadyOpen && anyTicked);
  const [added, setAdded] = useState<string[]>([]);
  const [newChipped, setNewChipped] = useState<string[]>([]);
  const [open, setOpenState] = useState(applies && !alreadyOpen);
  const [unlocked, setUnlocked] = useState(alreadyOpen);
  const [pulse, setPulse] = useState(false);
  const [listShown, setListShown] = useState(alreadyOpen);
  const [fill] = useState<FillState>('none'); // the old two-stage fill is gone (2 Dec 2026); kept so callers still read 'none'
  const [teaser, setTeaser] = useState<TeaserState>('off');
  // The pop-up keeps its words while it fades out.
  const [pop, setPopState] = useState({ text: '', on: false });
  const setPop = (text: string | null) => setPopState((p) => (text === null ? { ...p, on: false } : { text, on: true }));
  // A counter rides along so the same line twice in a row is still shown twice.
  const [msg, setMsgState] = useState({ text: '', n: 0 });
  const setMsg = (text: string) => setMsgState((m) => ({ text, n: m.n + 1 }));
  const [dir, setDir] = useState<1 | -1 | 0>(0);
  const busy = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const later = useCallback((fn: () => void, ms: number) => { timers.current.push(setTimeout(fn, ms)); }, []);
  useEffect(() => () => { timers.current.forEach(clearTimeout); }, []);

  const item: LiveItem | null = step === 'q1' ? gate[j] ?? null : step === 'q3' ? deeper[j] ?? null : step === 'newq' ? nq[j] ?? null : null;
  const total = step === 'q1' ? gate.length : step === 'q3' ? deeper.length : nq.length;
  const newOnes = added.filter((k) => !newChipped.includes(k));

  const bar = { keys: initial.keys, added, setups, qa, ticked: subs, chipsDone, marks: a.marks, newChipped };
  const points = barPoints(bar);
  const barSize = barTotal(bar);
  // The Travel DNA figure: every answer (and every other point on the bar: a chip, an interest added, a stamp or save) adds one whole point,
  // so each answer visibly ticks it up 1% (owner, 18 Dec 2026: "Quiz: each answer should give 1%. Feels like right now it's 1% every 2
  // questions or so", P137). It was the bar's share spread over 50 points, about half a point an answer with ~100 on the bar. It never reads
  // less than that share, so a finished bar still reaches 100, and never more than 100.
  const percent = Math.min(100, Math.max(Math.round(onMeter(points / barSize)), DNA_START_PERCENT + points));
  const fillPct = onMeter(points / barSize);
  const gatePct = onMeter(gatePercent(gate.length, bar) / 100);
  const remaining = toUnlock(gate.length, j);
  const moreToDo = step !== 'interests' || !unlocked || newOnes.length > 0;

  const skippedMap: Skipped = skipped;
  const deeperNow = useCallback(() => deeperItems(initial.all, setups, subs, qa, skippedMap, gate), [initial.all, setups, subs, qa, skippedMap, gate]);

  function unlockSequence() {
    if (busy.current) return;
    busy.current = true;
    setUnlocked(true);
    later(() => { setPulse(true); setOpenState(false); }, 700); // 1 the box folds into the DNA button
    later(() => { setStep('chips'); setDir(0); setMsg(''); setPop('Full list unlocked'); }, 1350); // 2 a message that goes away
    later(() => setPop(null), 4950); // The Departures strip plays its own 3.6 s, ending just as this fires (P124, P135).
    // 3 The blurred cards fade to a blank list (see BlurredPreview), then the real list's cards rise in one smooth run (owner, 2 Dec 2026: the
    // un-blurred preview followed by a different list was confusing; the first readable cards must be the final list).
    later(() => setListShown(true), 650);
    later(() => { setTeaser('on'); busy.current = false; }, 700); // 4 the tips start with the list; the first one waits 2 seconds (PingTips)
  }

  function advance() {
    const nextJ = j + 1;
    if (step === 'q1' && nextJ >= gate.length) { setJ(nextJ); unlockSequence(); return; }
    setDir(1);
    setJ(nextJ);
    if (step === 'q3' && nextJ >= deeper.length) setStep('interests');
    if (step === 'newq' && nextJ >= nq.length) { setStep('interests'); setMsg('Your new interests are part of your DNA.'); }
  }

  function answer(it: LiveItem, picks: number[]) {
    const line = a.describeMove(it.interest, it.q.key, picks);
    a.onAnswer(it.interest, it.q.key, picks);
    // No message while the list is still blurred (the cards moving say it), and never a filler line like "The order held" (owner, 2 Dec 2026).
    setMsg(step === 'q1' ? '' : line ?? '');
    advance();
  }
  function skip(it: LiveItem) {
    setSkipped((s) => ({ ...s, [qid(it.interest, it.q.key)]: true }));
    advance();
  }
  function back() {
    if (j > 0) { setDir(-1); setJ(j - 1); setMsg(''); }
  }

  function toggleBox() {
    setPulse(false);
    if (!open && step === 'q1' && !item) { setStep('chips'); setDir(0); }
    setOpenState((o) => !o);
  }

  function finishChips() {
    setChipsDone(true);
    const items = deeperNow();
    setDeeper(items);
    setJ(0);
    setDir(1);
    setStep(items.length ? 'q3' : 'interests');
    setMsg('Your chips are applied to the list.');
  }
  function toNewChips() { setDir(1); setStep('newchips'); }
  function backToChips() { setDir(-1); setStep('chips'); }
  function finishNewChips() {
    const items = newItems(newOnes, setups, subs, qa, skippedMap);
    setNewChipped((c) => [...c, ...newOnes.filter((k) => !c.includes(k))]);
    setNq(items);
    setJ(0);
    setDir(1);
    setStep(items.length ? 'newq' : 'interests');
    setMsg(items.length ? `${items.length} new question${items.length > 1 ? 's' : ''} unlocked.` : 'Saved.');
  }
  function addInterest(k: string) { setAdded((x) => (x.includes(k) ? x : [...x, k])); a.onAddInterest(k); setMsg(''); }
  function removeInterest(k: string) { setAdded((x) => x.filter((y) => y !== k)); a.onRemoveInterest(k); setMsg(''); }

  return {
    applies, gate, initial, step, item, j, total, open, unlocked, pulse, listShown, fill, teaser, pop, msg, dir, added, newOnes,
    percent, points, barSize, fillPct, gatePct, remaining, moreToDo,
    answer, skip, back, toggleBox, finishChips, toNewChips, backToChips, finishNewChips, addInterest, removeInterest,
    closeTeaser: () => setTeaser('done'),
    /** Marking a place Visited or Saved shows the teaser has done its job. */
    setOpen: setOpenState,
  };
}

export type LiveFlow = ReturnType<typeof useLiveFlow>;
