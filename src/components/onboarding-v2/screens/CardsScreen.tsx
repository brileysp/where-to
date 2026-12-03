import type { DnaCard, SwipeType } from '@/lib/dna/types';
import { TasteCard } from '../TasteCard';

/** The Travel DNA path's five taste cards (spec 4.10). The cards are the app's own experience cards. */
export function CardsScreen({ card, done, index, total, onAnswer, onContinue }: { card: DnaCard | null; done: boolean; index: number; total: number; onAnswer: (t: SwipeType) => void; onContinue: () => void }) {
  const finished = done || !card;
  // After the last card it waits for Continue (owner, 29 Nov 2026: never move people on by themselves; it used to go on after 1.5 s).
  return (
    <>
      <div className="ob2-scr">
        <h2>{done ? 'Five cards in.' : 'Which sounds like your kind of day?'}</h2>
        {finished ? (
          <p className="ob2-sub">That is enough for a first read.</p>
        ) : (
          <div className="ob2-dots" role="img" aria-label={`Card ${index + 1} of ${total}`}>
            {Array.from({ length: total }, (_, k) => (
              <i key={k} className={k <= index ? 'd' : ''} />
            ))}
          </div>
        )}
        {finished ? (
          <div className="ob2-swcard">
            <b>Your first read is ready</b>
          </div>
        ) : (
          <TasteCard card={card} onAnswer={onAnswer} />
        )}
      </div>
      <div className="ob2-foot">
        {finished ? (
          <button type="button" className="ob2-btn" onClick={onContinue}>
            Continue
          </button>
        ) : (
          card && (
            <button type="button" className="ob2-link" onClick={onContinue}>
              Skip the cards
            </button>
          )
        )}
      </div>
    </>
  );
}
