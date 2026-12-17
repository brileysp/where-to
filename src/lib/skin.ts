// The look in use (see skin-script.ts for the switch itself).
import { useSyncExternalStore } from 'react';
import type { DpFlag } from './skin-script';

export type Skin = 'normal' | 'departures';

function read(): Skin {
  return document.documentElement.getAttribute('data-skin') === 'departures' ? 'departures' : 'normal';
}

function subscribe(onChange: () => void): () => void {
  const mo = new MutationObserver(onChange);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-skin', 'data-dp-emoji', 'data-dp-passport', 'data-dp-paper'] });
  return () => mo.disconnect();
}

/** The look in use. The server always renders the normal look; the browser switches right after loading. */
export function useSkin(): Skin {
  return useSyncExternalStore(subscribe, read, () => 'normal');
}

/** Whether a trial variant of the Departures look is switched on (see DP_FLAGS in skin-script.ts). Off on the server. */
export function useDpFlag(flag: DpFlag): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.getAttribute('data-skin') === 'departures' && document.documentElement.hasAttribute(`data-dp-${flag}`),
    () => false,
  );
}
