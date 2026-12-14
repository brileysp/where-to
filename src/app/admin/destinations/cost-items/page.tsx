import { listDestinationsForAdmin } from '@/lib/db/queries/admin-destinations';
import { continentOf } from '@/lib/scoring/continents';
import { CostItemsGrid, type CostDestination } from '@/components/admin/CostItemsGrid';
import { loadPlaceLocations } from '@/lib/places/locations-server';

export default async function AdminCostItemsPage() {
  await loadPlaceLocations();
  const rows = await listDestinationsForAdmin();

  const destinations: CostDestination[] = rows.map((d) => ({
    id: d.id,
    name: d.name,
    emoji: d.emoji,
    region: d.region,
    continent: continentOf(d),
    items: d.costItems.map((c) => ({ ...c, emoji: c.emoji ?? null })),
    updatedAt: d.updatedAt.toISOString(),
  }));

  return <CostItemsGrid initialDestinations={destinations} />;
}
