import { requireAdminUser } from '@/lib/admin/auth';
import { NOT_LEVELS, TAXONOMY_LEVELS, TAXONOMY_RULES, type TaxonomyStatus } from '@/lib/places/taxonomy-rules';

const SECTIONS: Array<{ status: TaxonomyStatus; title: string; blurb: string; color: string; bg: string }> = [
  { status: 'decided', title: 'Decided', blurb: 'Agreed. New place work follows these.', color: '#2f7d46', bg: '#e2f1e6' },
  { status: 'direction', title: 'Direction', blurb: 'Agreed in shape; not built or not fully specified yet.', color: '#1f5f99', bg: '#e1ecf7' },
  { status: 'open', title: 'Open questions', blurb: 'Still being decided.', color: '#a06a00', bg: '#f8eed9' },
];

const WORKING_FILES: Array<{ label: string; href: string; note: string }> = [
  { label: 'Places sheet', href: 'https://claude.ai/artifact/Pbs3wSWwsCAHFKspjCBm15', note: 'Places and Links tabs (flat rows plus links), the A–Z redo, and the original sub-places list' },
  { label: 'Sub-place picker', href: 'https://claude.ai/artifact/FFq8fT3Gr3xmyrwqzmSmvR', note: 'map concept for 8 sample destinations' },
  { label: 'Place structure doc', href: 'https://claude.ai/artifact/AdcUdgoSW7R9Bjfm1Lke9C', note: 'five regions and three directions' },
];

export default async function PlaceTaxonomyPage() {
  await requireAdminUser();
  return (
    <main style={{ maxWidth: 900, margin: '30px auto', padding: '0 16px', fontFamily: 'system-ui, sans-serif' }}>
      <h1 style={{ fontSize: 22, marginBottom: 6 }}>Place rules</h1>
      <p style={{ color: '#555', fontSize: 14, maxWidth: 760 }}>
        How places are structured: the four levels a place can show at, then the decisions on types, flags and roles.
        To change a rule, edit <code>src/lib/places/taxonomy-rules.ts</code>; this page reads that file.
      </p>
      <p style={{ fontSize: 14, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
        <a href="#levels">Levels ({TAXONOMY_LEVELS.length})</a>
        {SECTIONS.map((s) => (
          <a key={s.status} href={`#${s.status}`}>
            {s.title} ({TAXONOMY_RULES.filter((r) => r.status === s.status).length})
          </a>
        ))}
      </p>
      <section id="levels" style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 17, marginBottom: 2 }}>Levels</h2>
        <p style={{ color: '#555', fontSize: 14, marginTop: 0, maxWidth: 760 }}>
          Every row is a <strong>place</strong>. A place shows in the app at one of four levels, top to bottom.
          Zooming in follows links down (destination → zone → location → attraction); zooming out follows them up.
          A place can be linked under more than one parent, and its level is a setting that can change without restructuring.
        </p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ borderCollapse: 'collapse', fontSize: 13, width: '100%' }}>
            <thead>
              <tr style={{ background: '#f3f3f3', textAlign: 'left' }}>
                {['Level', 'Scored', 'What it is', 'Rules', 'Examples'].map((h) => (
                  <th key={h} style={{ padding: '6px 8px', borderBottom: '1px solid #ddd', verticalAlign: 'top' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TAXONOMY_LEVELS.map((l) => (
                <tr key={l.name} style={{ borderBottom: '1px solid #e5e5e5', verticalAlign: 'top' }}>
                  <td style={{ padding: '8px', whiteSpace: 'nowrap' }}>
                    <strong>{l.name}</strong>
                    {l.replaces && <div style={{ color: '#999', fontSize: 12 }}>was: {l.replaces}</div>}
                  </td>
                  <td style={{ padding: '8px' }}>{l.scored}</td>
                  <td style={{ padding: '8px', minWidth: 180 }}>{l.definition}</td>
                  <td style={{ padding: '8px', minWidth: 200 }}>
                    <ul style={{ margin: 0, paddingLeft: 16 }}>{l.rules.map((r) => <li key={r}>{r}</li>)}</ul>
                  </td>
                  <td style={{ padding: '8px', minWidth: 200, color: '#444' }}>
                    <ul style={{ margin: 0, paddingLeft: 16 }}>{l.examples.map((e) => <li key={e}>{e}</li>)}</ul>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 style={{ fontSize: 14, margin: '14px 0 4px' }}>Not levels</h3>
        <ul style={{ fontSize: 13, margin: 0, paddingLeft: 18, color: '#444' }}>
          {NOT_LEVELS.map((n) => <li key={n.term}><strong>{n.term}:</strong> {n.meaning}</li>)}
        </ul>
      </section>
      <section id="working-files" style={{ marginTop: 20, padding: '10px 14px', background: '#f6f6f6', borderRadius: 6 }}>
        <h2 style={{ fontSize: 15, margin: '0 0 4px' }}>Working files</h2>
        <p style={{ color: '#666', fontSize: 13, margin: '0 0 6px' }}>
          Scratch tools for place decisions. They live on claude.ai and need a sign-in. Final decisions belong in the database, not these files.
        </p>
        <ul style={{ fontSize: 14, margin: 0, paddingLeft: 18 }}>
          {WORKING_FILES.map((f) => (
            <li key={f.href}>
              <a href={f.href} target="_blank" rel="noreferrer">{f.label}</a>
              <span style={{ color: '#666', fontSize: 13 }}> — {f.note}</span>
            </li>
          ))}
        </ul>
      </section>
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
