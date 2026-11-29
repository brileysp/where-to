import { requireAdminUser } from '@/lib/admin/auth';
import { TAXONOMY_RULES, type TaxonomyStatus } from '@/lib/places/taxonomy-rules';

const SECTIONS: Array<{ status: TaxonomyStatus; title: string; blurb: string; color: string; bg: string }> = [
  { status: 'decided', title: 'Decided', blurb: 'Agreed. New place work follows these.', color: '#2f7d46', bg: '#e2f1e6' },
  { status: 'direction', title: 'Direction', blurb: 'Agreed in shape; not built or not fully specified yet.', color: '#1f5f99', bg: '#e1ecf7' },
  { status: 'open', title: 'Open questions', blurb: 'Still being decided.', color: '#a06a00', bg: '#f8eed9' },
];

export default async function PlaceTaxonomyPage() {
  await requireAdminUser();
  return (
    <main style={{ maxWidth: 900, margin: '30px auto', padding: '0 16px', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 22, marginBottom: 6 }}>Place rules</h1>
      <p style={{ color: '#555', fontSize: 14, maxWidth: 760 }}>
        Decisions and rules for how places are structured: destinations, the places inside them, types, flags and roles.
        To change a rule, edit <code>src/lib/places/taxonomy-rules.ts</code>; this page reads that file.
      </p>
      <p style={{ fontSize: 14, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        {SECTIONS.map((s) => (
          <a key={s.status} href={`#${s.status}`}>
            {s.title} ({TAXONOMY_RULES.filter((r) => r.status === s.status).length})
          </a>
        ))}
      </p>
      {SECTIONS.map((s) => {
        const rules = TAXONOMY_RULES.filter((r) => r.status === s.status);
        if (rules.length === 0) return null;
        return (
          <section key={s.status} id={s.status} style={{ marginTop: 28 }}>
            <h2 style={{ fontSize: 17, marginBottom: 2 }}>{s.title}</h2>
            <p style={{ color: '#666', fontSize: 13, marginTop: 0 }}>{s.blurb}</p>
            {rules.map((r) => (
              <article key={r.id} id={r.id} style={{ borderTop: '1px solid #e5e5e5', padding: '12px 0' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <span style={{ fontFamily: 'var(--font-plex-mono), monospace', fontSize: 12, color: s.color, background: s.bg, padding: '1px 6px', borderRadius: 4 }}>{r.id}</span>
                  <h3 style={{ fontSize: 15, margin: 0 }}>{r.title}</h3>
                  <span style={{ color: '#999', fontSize: 12, marginLeft: 'auto' }}>{r.date}</span>
                </div>
                <p style={{ fontSize: 14, margin: '6px 0 0', maxWidth: 760 }}>{r.rule}</p>
                {r.why && <p style={{ fontSize: 13, color: '#555', margin: '4px 0 0', maxWidth: 760 }}><strong>Why:</strong> {r.why}</p>}
                {r.examples && r.examples.length > 0 && (
                  <ul style={{ fontSize: 13, color: '#444', margin: '6px 0 0', paddingLeft: 18 }}>
                    {r.examples.map((e) => <li key={e}>{e}</li>)}
                  </ul>
                )}
              </article>
            ))}
          </section>
        );
      })}
    </main>
  );
}
