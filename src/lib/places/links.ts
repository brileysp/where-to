// 13 Dec 2026, place model stage 1 (answers pm-plan, pm-level, pm-zone; rules T02, T09, T18, T21, T22): adding and removing the links that say which place sits
// inside which. Every change is one transaction with an audit entry, like the other identity edits (edit.ts). The database refuses links that break the rules
// (migration 0066); its message is passed back in plain words. Server only.
import { eq, or, sql } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { placeIdentity, placeLinks } from '@/lib/db/schema';
import { withAdminAudit } from '@/lib/admin/write';
import type { AdminUser } from '@/lib/admin/auth';
import { clearIdentityCache } from './lookup';

export const LINK_KINDS = ['contains', 'zone_member', 'attraction_of', 'day_trip', 'alternative_to'] as const;
export type LinkKind = (typeof LINK_KINDS)[number];
export const LINK_LEVELS = ['zone', 'location', 'attraction'] as const;
export type LinkLevel = (typeof LINK_LEVELS)[number];
export const LINK_ROLES = ['draw', 'base', 'both'] as const;
export type LinkRole = (typeof LINK_ROLES)[number];

/** How each kind reads on the admin page, from the side of the place that holds the other. */
export const KIND_WORDS: Record<LinkKind, string> = {
  contains: 'contains',
  zone_member: 'zone holds',
  attraction_of: 'has the attraction',
  day_trip: 'day trip to',
  alternative_to: 'alternative to',
};

export type LinkInput = { fromKey: string; toKey: string; kind: string; level?: string | null; role?: string | null; note?: string; changesCoverage?: boolean };
export type LinkResult = { ok: true; message: string } | { ok: false; error: string };
export type LinkRow = typeof placeLinks.$inferSelect & { fromLabel: string; toLabel: string; fromSlug: string; toSlug: string };

/** Turns a database refusal into the sentence the trigger wrote, or a plain fallback. */
export function plainLinkError(e: unknown): string {
  const msg = String((e as { cause?: { message?: string } })?.cause?.message ?? (e as Error)?.message ?? e);
  const m = msg.match(/place_links: (.*)|places: (.*)/);
  if (m) return (m[1] ?? m[2]).trim();
  if (/place_links_unique/.test(msg)) return 'That link already exists.';
  if (/place_links_zone_one_destination/.test(msg)) return 'That zone already belongs to another destination (a zone belongs to one destination, rule T21).';
  if (/place_links_level|place_links_role|place_links_kind|place_links_not_self/.test(msg)) return 'That combination is not allowed: a level only on "contains", a role only on a location, and never a place linked to itself.';
  return 'The link could not be saved.';
}

/** Checks the input before the database does, so the common mistakes get a clear message. */
export function validateLink(input: LinkInput): string | null {
  if (!input.fromKey || !input.toKey) return 'Pick both places.';
  if (input.fromKey === input.toKey) return 'A place cannot be linked to itself.';
  if (!(LINK_KINDS as readonly string[]).includes(input.kind)) return 'Pick a kind of link.';
  if (input.kind === 'contains' && !(LINK_LEVELS as readonly string[]).includes(input.level ?? '')) return 'Pick a level: zone, location or attraction.';
  if (input.kind !== 'contains' && input.level) return 'Only "contains" links have a level.';
  if (input.role && !(LINK_ROLES as readonly string[]).includes(input.role)) return 'Pick draw, base or both.';
  if (input.role && input.level !== 'location') return 'Only a location has a role (draw, base or both).';
  return null;
}

/** Every link to or from a place, with labels. */
export async function linksOf(key: string): Promise<LinkRow[]> {
  const rows = await db.select().from(placeLinks).where(or(eq(placeLinks.fromKey, key), eq(placeLinks.toKey, key)));
  if (!rows.length) return [];
  const keys = [...new Set(rows.flatMap((r) => [r.fromKey, r.toKey]))];
  const ids = await db.select({ key: placeIdentity.key, label: placeIdentity.label, slug: placeIdentity.slug }).from(placeIdentity).where(sql`${placeIdentity.key} in ${keys}`);
  const by = new Map(ids.map((i) => [i.key, i]));
  return rows
    .map((r) => ({ ...r, fromLabel: by.get(r.fromKey)?.label ?? r.fromKey, toLabel: by.get(r.toKey)?.label ?? r.toKey, fromSlug: by.get(r.fromKey)?.slug ?? r.fromKey, toSlug: by.get(r.toKey)?.slug ?? r.toKey }))
    .sort((a, b) => a.kind.localeCompare(b.kind) || a.sortOrder - b.sortOrder || a.toLabel.localeCompare(b.toLabel));
}

async function bumpScope(tx: { update: typeof db.update }, key: string): Promise<void> {
  await tx.update(placeIdentity).set({ scopeVersion: sql`${placeIdentity.scopeVersion} + 1`, updatedAt: new Date() }).where(eq(placeIdentity.key, key));
}

/**
 * Adds a link. `changesCoverage` (only for "contains") adds 1 to the destination's scope version, the same choice the scope form offers: recording a spot the
 * destination already covered changes nothing, while adding a new area does, and only a person can tell which.
 */
export async function addLink(admin: AdminUser, input: LinkInput): Promise<LinkResult> {
  const bad = validateLink(input); if (bad) return { ok: false, error: bad };
  const level = input.kind === 'contains' ? (input.level as LinkLevel) : null;
  const role = level === 'location' && input.role ? (input.role as LinkRole) : null;
  const bump = input.kind === 'contains' && !!input.changesCoverage;
  const values = { fromKey: input.fromKey, toKey: input.toKey, kind: input.kind, level, role, note: (input.note ?? '').trim() };
  try {
    await withAdminAudit({ actor: admin, entityType: 'place_link', entityId: `${input.fromKey}>${input.toKey}`, action: 'create', skipPlaceCache: true, before: null, after: { ...values, scopeBumped: bump }, write: async (tx) => {
      await tx.insert(placeLinks).values(values);
      if (bump) await bumpScope(tx, input.fromKey);
    } });
  } catch (e) {
    return { ok: false, error: plainLinkError(e) };
  }
  clearIdentityCache();
  return { ok: true, message: bump ? 'Link added. The destination\'s scope version went up by one.' : 'Link added.' };
}

/** Removes a link; `changesCoverage` as in addLink. */
export async function removeLink(admin: AdminUser, id: string, opts: { changesCoverage?: boolean } = {}): Promise<LinkResult> {
  const [cur] = await db.select().from(placeLinks).where(eq(placeLinks.id, id));
  if (!cur) return { ok: false, error: 'That link is already gone.' };
  const bump = cur.kind === 'contains' && !!opts.changesCoverage;
  await withAdminAudit({ actor: admin, entityType: 'place_link', entityId: `${cur.fromKey}>${cur.toKey}`, action: 'delete', skipPlaceCache: true, before: cur, after: { scopeBumped: bump }, write: async (tx) => {
    await tx.delete(placeLinks).where(eq(placeLinks.id, id));
    if (bump) await bumpScope(tx, cur.fromKey);
  } });
  clearIdentityCache();
  return { ok: true, message: bump ? 'Link removed. The destination\'s scope version went up by one.' : 'Link removed.' };
}

/** Changes a "contains" link's level or role in place. */
export async function updateLink(admin: AdminUser, id: string, input: { level: string; role?: string | null; note?: string }): Promise<LinkResult> {
  const [cur] = await db.select().from(placeLinks).where(eq(placeLinks.id, id));
  if (!cur) return { ok: false, error: 'That link is gone.' };
  const bad = validateLink({ fromKey: cur.fromKey, toKey: cur.toKey, kind: cur.kind, level: cur.kind === 'contains' ? input.level : null, role: input.role || null }); if (bad) return { ok: false, error: bad };
  const after = { level: cur.kind === 'contains' ? input.level : null, role: input.level === 'location' ? input.role || null : null, note: (input.note ?? cur.note).trim() };
  try {
    await withAdminAudit({ actor: admin, entityType: 'place_link', entityId: `${cur.fromKey}>${cur.toKey}`, action: 'update', skipPlaceCache: true, before: { level: cur.level, role: cur.role, note: cur.note }, after, write: async (tx) => {
      await tx.update(placeLinks).set(after).where(eq(placeLinks.id, id));
    } });
  } catch (e) {
    return { ok: false, error: plainLinkError(e) };
  }
  return { ok: true, message: 'Link saved.' };
}
