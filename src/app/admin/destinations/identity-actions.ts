'use server';

// 18 Nov 2026 (step 5 of docs/place-naming-plan.md): the forms on the "Names & scope" screens. Each one calls the matching function in src/lib/places/edit.ts and comes back to the screen with a message.
import { redirect } from 'next/navigation';
import { requireAdminUser } from '@/lib/admin/auth';
import { changeLabel, changeSlug, changeScope, confirmScope, type EditResult } from '@/lib/places/edit';

const back = (slug: string, r: EditResult) => redirect(`/admin/destinations/${slug}/identity?${r.ok ? 'saved' : 'error'}=${encodeURIComponent(r.ok ? r.message : r.error)}`);
const str = (f: FormData, k: string) => String(f.get(k) ?? '');

export async function renamePlace(formData: FormData): Promise<void> {
  const admin = await requireAdminUser(); const key = str(formData, 'key');
  const r = await changeLabel(admin, key, str(formData, 'label'), { reason: str(formData, 'reason'), alsoSlug: formData.get('alsoSlug') === 'on' });
  back(r.ok ? r.slug : str(formData, 'slug'), r);
}
export async function changePlaceSlug(formData: FormData): Promise<void> {
  const admin = await requireAdminUser(); const r = await changeSlug(admin, str(formData, 'key'), str(formData, 'newSlug'));
  back(r.ok ? r.slug : str(formData, 'slug'), r);
}
export async function savePlaceScope(formData: FormData): Promise<void> {
  const admin = await requireAdminUser();
  const r = await changeScope(admin, str(formData, 'key'), { level: str(formData, 'level'), anchorsText: str(formData, 'anchors'), note: str(formData, 'note'), changesCoverage: formData.get('changesCoverage') === 'on', confirm: str(formData, 'intent') === 'confirm' });
  back(str(formData, 'slug'), r);
}
/** The one-click Confirm on the list: confirms the scope as it stands and returns to the list. */
export async function confirmPlaceScope(formData: FormData): Promise<void> {
  const admin = await requireAdminUser(); const r = await confirmScope(admin, str(formData, 'key'));
  redirect(`/admin/destinations/identity?${str(formData, 'status') ? `status=${encodeURIComponent(str(formData, 'status'))}&` : ''}${r.ok ? 'saved' : 'error'}=${encodeURIComponent(r.ok ? r.message : r.error)}`);
}

// 13 Dec 2026, place model stage 1: the Links panel on a place's Names & scope page (see src/lib/places/links.ts).
const linkBack = (slug: string, r: { ok: true; message: string } | { ok: false; error: string }) =>
  redirect(`/admin/destinations/${slug}/identity?${r.ok ? 'saved' : 'error'}=${encodeURIComponent(r.ok ? r.message : r.error)}#links`);

/** Adds a link from this place to another, found by name, address or key; with "new place" ticked, creates the other place first (off the results list). */
export async function addPlaceLink(formData: FormData): Promise<void> {
  const admin = await requireAdminUser();
  const { addLink } = await import('@/lib/places/links');
  const { resolvePlaceKeyLoose } = await import('@/lib/places/link-target');
  const slug = str(formData, 'slug'); const fromKey = str(formData, 'key'); const other = str(formData, 'other').trim();
  let toKey = other ? await resolvePlaceKeyLoose(other) : null;
  if (!toKey && formData.get('createNew') === 'on' && other) {
    const { insertNewPlace } = await import('@/lib/admin/create-place');
    const r = await insertNewPlace(admin, { name: other, region: str(formData, 'region') || 'To be set', climate: str(formData, 'climate') || 'temperate' });
    if ('error' in r) return linkBack(slug, { ok: false, error: r.error });
    toKey = r.key;
  }
  if (!toKey) return linkBack(slug, { ok: false, error: `No place called "${other}". Tick "create it as a new place" to add it.` });
  const r = await addLink(admin, { fromKey, toKey, kind: str(formData, 'kind'), level: str(formData, 'level') || null, role: str(formData, 'role') || null, note: str(formData, 'note'), changesCoverage: formData.get('changesCoverage') === 'on' });
  linkBack(slug, r);
}

export async function removePlaceLink(formData: FormData): Promise<void> {
  const admin = await requireAdminUser();
  const { removeLink } = await import('@/lib/places/links');
  linkBack(str(formData, 'slug'), await removeLink(admin, str(formData, 'id'), { changesCoverage: formData.get('changesCoverage') === 'on' }));
}

export async function updatePlaceLink(formData: FormData): Promise<void> {
  const admin = await requireAdminUser();
  const { updateLink } = await import('@/lib/places/links');
  linkBack(str(formData, 'slug'), await updateLink(admin, str(formData, 'id'), { level: str(formData, 'level'), role: str(formData, 'role') || null }));
}
