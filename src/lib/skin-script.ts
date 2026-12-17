// Look switch ("skin"). P90 (owner, 17 Dec 2026): "make the newer 'departures' version of the app the real version (save the classic view so
// we can revert if needed)". So Departures is the default; the classic look is kept whole and comes back with ?skin=classic (or the older
// ?skin=normal), ?skin=departures switches back. The choice is kept in this browser (localStorage) until changed. To revert for everyone,
// set DEFAULT_SKIN to 'normal'. The attribute lands on <html> before the page paints, so there is no flash.
export const SKIN_KEY = 'wt_skin';

/** The look a browser gets until it picks one. 'normal' is the classic look. */
export const DEFAULT_SKIN: 'departures' | 'normal' = 'departures';

/** Trial variants on by default with the Departures look (the place emoji on the ticket: on in every link the owner used). */
const DEFAULT_ON: readonly string[] = ['emoji'];

/** Trial variants of the Departures look, each kept in this browser until changed: ?emoji=1 shows the place emoji on the
 *  ticket (on by default); ?passport=1 shows the stamps page as a passport (alternate idea); ?paper=1 adds the stamps page's textured
 *  paper to other screens (mockup). =0 turns each off. Each sets <html data-dp-NAME>. */
export const DP_FLAGS = ['emoji', 'passport', 'paper'] as const;
export type DpFlag = (typeof DP_FLAGS)[number];

/** Runs before the page paints (see layout.tsx): reads ?skin=, remembers it, and marks <html data-skin="departures">. */
export const SKIN_SCRIPT = `(function(){try{var k=${JSON.stringify(SKIN_KEY)};var p=new URLSearchParams(location.search);var q=p.get('skin');
if(q==='classic'){q='normal'}
if(q==='departures'||q==='normal'){localStorage.setItem(k,q)}
if((localStorage.getItem(k)||${JSON.stringify(DEFAULT_SKIN)})==='departures'){document.documentElement.setAttribute('data-skin','departures')}
var on=${JSON.stringify(DEFAULT_ON)};
${JSON.stringify(DP_FLAGS)}.forEach(function(f){var v=p.get(f);if(v==='1'||v==='0'){localStorage.setItem(k+'_'+f,v)}
if((localStorage.getItem(k+'_'+f)||(on.indexOf(f)>=0?'1':'0'))==='1'){document.documentElement.setAttribute('data-dp-'+f,'')}})}catch(e){}})();`;
