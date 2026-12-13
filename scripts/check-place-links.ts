// 13 Dec 2026: the place model checks (src/lib/places/link-checks.ts). Run after any place or link change, next to scripts/check-place-identity.ts.
// Usage: npx tsx --env-file=.env.local scripts/check-place-links.ts
import { placeLinkProblems } from '@/lib/places/link-checks';

placeLinkProblems().then((p) => {
  if (!p.length) { console.log('Place links: all checks pass.'); process.exit(0); }
  for (const x of p) console.log(`${x.check}: ${x.place} ${x.detail}`);
  console.log(`${p.length} problem(s).`);
  process.exit(1);
}, (e) => { console.error(e); process.exit(1); });
