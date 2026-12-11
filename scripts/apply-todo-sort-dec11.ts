// 11 Dec 2026: applies the owner's answers on the to-do sort page (scripts/data/todo-sort-dec11.json) to the To do list. Each changed item
// gets a line citing her answer (standard H12). Review reminders for interests with no text are paused (src/lib/todos/paused-review.ts);
// the rest are handed to Claude. Dry run unless --apply.
import { readFileSync } from 'fs'; import { join } from 'path';
for (const line of readFileSync(join(__dirname, '..', '.env.local'), 'utf8').split('\n')) { const t = line.trim(); if (!t || t.startsWith('#')) continue; const i = t.indexOf('='); if (i === -1) continue; let v = t.slice(i + 1).trim(); if (/^["'].*["']$/.test(v)) v = v.slice(1, -1); if (process.env[t.slice(0, i).trim()] === undefined) process.env[t.slice(0, i).trim()] = v; }
const apply = process.argv.includes('--apply');
const plan = JSON.parse(readFileSync(join(__dirname, 'data', 'todo-sort-dec11.json'), 'utf8'));
(async () => {
  const { db } = await import('../src/lib/db/client'); const { interestTodos, places } = await import('../src/lib/db/schema'); const { eq } = await import('drizzle-orm');
  const { withAdminAudit } = await import('../src/lib/admin/write'); const { CLAUDE_ACTOR } = await import('../src/lib/admin/auth');
  const { PAUSED_REVIEW_MARK } = await import('../src/lib/todos/paused-review');
  const open = (await db.select().from(interestTodos).where(eq(interestTodos.status, 'needs_you')));
  const find = (p: string) => { const m = open.filter((t) => t.id.startsWith(p)); if (m.length !== 1) throw new Error(`to-do ${p}: ${m.length} open matches`); return m[0]; };
  const cite = (a: string, label: string, dflt?: boolean) => `\n\n11 Dec 2026, to-do sort page (${plan.page}), answer '${a}': ${label}${dflt ? '' : ' (owner\'s tap)'}.`;
  const changes: Array<{ t: typeof open[number]; set: Record<string, unknown>; why: string }> = [];
  for (const it of plan.items) for (const p of it.todo) {
    const t = find(p); const set: Record<string, unknown> = { status: it.status, detail: t.detail + cite(it.answer, it.label, it.default), updatedAt: new Date() };
    if (it.status === 'done') set.doneAt = new Date();
    changes.push({ t, set, why: `${it.status.padEnd(16)} ${t.interestKey} | ${t.title}` });
  }
  // review reminders: count written texts for each interest from the live places
  const rows = await db.select({ ov: places.sliderOverview }).from(places);
  const hasText = (k: string) => rows.some((r) => ((r.ov as Record<string, string>)[k] ?? '').trim());
  for (const t of open.filter((t) => /^(Monthly|Quarterly|Annually) review:/.test(t.title))) {
    if (hasText(t.interestKey)) changes.push({ t, set: { status: 'ready_for_claude', detail: t.detail + cite('rem-live', 'Claude runs these reviews when due; the owner sees only what changed', true), updatedAt: new Date() }, why: `ready_for_claude ${t.interestKey} | ${t.title} (due ${t.dueOn})` });
    else changes.push({ t, set: { status: 'waiting', dueOn: null, source: `${t.source} ${PAUSED_REVIEW_MARK}`, detail: t.detail + cite('rem-empty', 'paused until the interest is written; finish-interest reopens it', true), updatedAt: new Date() }, why: `waiting (paused)  ${t.interestKey} | ${t.title}` });
  }
  const seen = new Set<string>(); for (const c of changes) { if (seen.has(c.t.id)) throw new Error(`twice: ${c.t.title}`); seen.add(c.t.id); }
  for (const c of changes) console.log((apply ? '' : 'would set ') + c.why);
  const untouched = open.filter((t) => !seen.has(t.id)); console.log(`\n${changes.length} changed; still "needs you": ${untouched.length}`); for (const t of untouched) console.log('  -', t.interestKey, '|', t.title);
  const [dup] = await db.select({ id: interestTodos.id }).from(interestTodos).where(eq(interestTodos.title, plan.newTodo.title));
  console.log(dup ? 'new walk-through item already there' : `${apply ? 'adding' : 'would add'}: ${plan.newTodo.title}`);
  if (!apply) process.exit(0);
  for (const c of changes) await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: c.t.id, action: 'update', before: c.t, after: { ...c.t, ...c.set }, write: (tx) => tx.update(interestTodos).set(c.set).where(eq(interestTodos.id, c.t.id)).returning() });
  if (!dup) { const v = { ...plan.newTodo, status: 'needs_you' as const, source: 'To-do sort, 11 Dec 2026' }; await withAdminAudit({ actor: CLAUDE_ACTOR, skipPlaceCache: true, entityType: 'interest_todo', entityId: '_site:new', action: 'create', before: null, after: v, write: (tx) => tx.insert(interestTodos).values(v).returning() }); }
  console.log('saved'); process.exit(0);
})().catch((e) => { console.log('ERR', e.cause?.message ?? e.message); process.exit(1); });
