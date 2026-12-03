import { readFileSync, writeFileSync } from 'node:fs';
import { and, eq } from 'drizzle-orm';
import { db } from '../src/lib/db/client';
import { adminAuditLog, interestChips } from '../src/lib/db/schema';

/**
 * Sets every chip's role from the classification the owner reviewed on 3 Dec 2026 (artifact KYSFAgHCiZsWQWwS1ShXoo):
 * D = defines the activity, B = adds points. Matches chips by interest and label. Writes a backup of the old roles and one audit row
 * per changed chip. Dry run unless --apply.
 */
const APPLY = process.argv.includes('--apply');
type Row = { interest: string; key: string; chip: string; role: 'D' | 'B' };
const want: Row[] = JSON.parse(readFileSync('data/chip-roles/chip-roles-3dec2026.json', 'utf8'));

async function main() {
  const rows = await db.select().from(interestChips);
  const norm = (s: string) => s.trim().toLowerCase();
  const changes: Array<{ row: (typeof rows)[number]; role: 'bonus' | 'defines' }> = [];
  const unmatched: string[] = [];
  for (const w of want) {
    const r = rows.find((x) => x.interestKey === w.key && norm(x.label) === norm(w.chip));
    if (!r) { unmatched.push(`${w.key}: ${w.chip}`); continue; }
    const role = w.role === 'D' ? 'defines' : 'bonus';
    if (r.role !== role) changes.push({ row: r, role });
  }
  const notInList = rows.filter((r) => !want.some((w) => w.key === r.interestKey && norm(w.chip) === norm(r.label))).map((r) => `${r.interestKey}: ${r.label}`);
  console.log(`${want.length} in the list, ${rows.length} chips in the database, ${changes.length} to change.`);
  if (unmatched.length) console.log('Not found in the database:', unmatched);
  if (notInList.length) console.log('Chips not in the list (left as they are):', notInList);
  if (!APPLY) { console.log('Dry run. Pass --apply to write.'); return; }
  writeFileSync(`data/chip-roles/backup-before-apply-${Date.now()}.json`, JSON.stringify(rows.map((r) => ({ interestKey: r.interestKey, chipKey: r.chipKey, role: r.role })), null, 1));
  for (const { row, role } of changes) {
    await db.transaction(async (tx) => {
      await tx.update(interestChips).set({ role, updatedBy: 'script:apply-chip-roles', updatedAt: new Date() }).where(and(eq(interestChips.interestKey, row.interestKey), eq(interestChips.chipKey, row.chipKey)));
      await tx.insert(adminAuditLog).values({ actorId: '00000000-0000-0000-0000-000000000000', entityType: 'interest_chip', entityId: `${row.interestKey}:${row.chipKey}`, action: 'update', beforeValue: { role: row.role }, afterValue: { role } });
    });
  }
  console.log(`Applied ${changes.length}.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
