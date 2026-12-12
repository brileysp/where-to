/**
 * Going to a similar place (owner, 12 Dec 2026, from the phone mockups): the tapped card lifts out of the open sheet and grows into
 * the new place's sheet, while the old sheet visibly drops away underneath (the detail-sheet-drop class). The new place then mounts
 * exactly where the grown card is and the card fades off it, so one sheet takes the other's place instead of piling on top.
 *
 * The flying card is a plain copy of the tapped card's markup, added next to the sheet (same stacking and theme scope) and removed
 * when it lands. It never holds the new place's content; the real sheet appears under it.
 */
export const RISE_MS = 620;
const FADE_MS = 160;

export function riseFromCard(card: HTMLElement, sheet: HTMLElement): { land: () => void; cancel: () => void } {
  const host = sheet.parentElement ?? document.body;
  const from = card.getBoundingClientRect();
  const to = sheet.getBoundingClientRect();
  const sheetStyle = getComputedStyle(sheet);
  const cardStyle = getComputedStyle(card);

  const fly = document.createElement('div');
  fly.className = 'sim-fly';
  fly.setAttribute('aria-hidden', 'true');
  Object.assign(fly.style, {
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    borderRadius: cardStyle.borderRadius,
  });
  const ghost = card.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('id');
  Object.assign(ghost.style, { position: 'absolute', left: '0', top: '0', width: `${from.width}px`, margin: '0', border: '0', boxShadow: 'none' });
  fly.appendChild(ghost);
  host.appendChild(fly);
  card.style.visibility = 'hidden';

  fly.animate(
    [
      { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, borderRadius: cardStyle.borderRadius },
      { left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, borderRadius: sheetStyle.borderRadius },
    ],
    { duration: RISE_MS, easing: 'cubic-bezier(0.3, 0.7, 0.2, 1)', fill: 'forwards' },
  );
  ghost.animate([{ opacity: 1 }, { opacity: 0 }], { duration: RISE_MS * 0.22, delay: RISE_MS * 0.05, fill: 'forwards' });

  let done = false;
  const remove = () => {
    if (done) return;
    done = true;
    fly.remove();
  };
  // A backstop so the card can never be left on screen.
  const backstop = setTimeout(remove, RISE_MS + 1500);

  return {
    land() {
      // Wait two frames so the new sheet has painted under the card, then fade the card off it.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const fade = fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: 'forwards' });
        fade.onfinish = () => { clearTimeout(backstop); remove(); };
      }));
    },
    cancel() {
      clearTimeout(backstop);
      card.style.visibility = '';
      remove();
    },
  };
}
