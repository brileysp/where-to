import { requireAdminUser } from '@/lib/admin/auth';
import { NOT_LEVELS, TAXONOMY_LEVELS, TAXONOMY_RULES, type TaxonomyStatus } from '@/lib/places/taxonomy-rules';
import '@/components/admin/interest-page/interest-page.css';

const SECTIONS: Array<{ status: TaxonomyStatus; title: string; blurb: string; chip: 'good' | 'info' | 'warn' }> = [
  { status: 'decided', title: 'Decided', blurb: 'Agreed. New place work follows these.', chip: 'good' },
  { status: 'direction', title: 'Direction', blurb: 'Agreed in shape; not built or not fully specified yet.', chip: 'info' },
  { status: 'open', title: 'Open questions', blurb: 'Still being decided.', chip: 'warn' },
];

const WORKING_FILES: Array<{ label: string; href: string; note: string }> = [
  { label: 'Places sheet', href: 'https://claude.ai/artifact/Pbs3wSWwsCAHFKspjCBm15', note: 'Places and Links tabs (flat rows plus links), the A–Z redo, and the original sub-places list' },
  { label: 'Sub-place picker', href: 'https://claude.ai/artifact/FFq8fT3Gr3xmyrwqzmSmvR', note: 'map concept for 8 sample destinations' },
  { label: 'Place structure doc', href: 'https://claude.ai/artifact/AdcUdgoSW7R9Bjfm1Lke9C', note: 'five regions and three directions' },
];

const list = { margin: 0, paddingLeft: 16 } as const;
const link = { color: 'var(--accent)' } as const;
const jump = { textDecoration: 'none' } as const;

export default async function PlaceTaxonomyPage() {
  await requireAdminUser();
  return (
    <div className="ip-wrap">
      <div className="ip-head">
        <div>
          <h1 className="ip-title">Place rules</h1>
          <p className="ip-def">
            How places are structured: the four levels a place can show at, then the decisions on types, flags and roles.
            To change a rule, edit <span className="ip-mono">src/lib/places/taxonomy-rules.ts</span>; this page reads that file.
          </p>
        </div>
      </div>

      <div className="ip-toolbar">
        <a className="btn" style={jump} href="#levels">Levels <span className="ip-mono ip-faint">{TAXONOMY_LEVELS.length}</span></a>
        {SECTIONS.map((s) => (
          <a key={s.status} className="btn" style={jump} href={`#${s.status}`}>
            {s.title} <span className="ip-mono ip-faint">{TAXONOMY_RULES.filter((r) => r.status === s.status).length}</span>
          </a>
        ))}
        <a className="btn" style={jump} href="#working-files">Working files</a>
      </div>

      <section id="levels" className="ip-section">
        <div>
          <h2 style={{ fontSize: 16, margin: 0 }}>Levels</h2>
          <p className="ip-def">
            Every row is a <strong>place</strong>. A place shows in the app at one of four levels, top to bottom.
            Zooming in follows links down (destination → zone → location → attraction); zooming out follows them up.
            A place can be linked under more than one parent, and its level is a setting that can change without restructuring.
          </p>
        </div>
        <div className="ip-table-wrap">
          <table className="ip-table">
            <thead>
              <tr>{['Level', 'Scored', 'What it is', 'Rules', 'Examples'].map((h) => <th key={h}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {TAXONOMY_LEVELS.map((l) => (
                <tr key={l.name}>
                  <td className="nw">
                    <strong>{l.name}</strong>
                    {l.replaces && <div className="ip-faint" style={{ fontSize: 11.5 }}>was: {l.replaces}</div>}
                  </td>
                  <td className="nw"><span className={`ip-chip ${l.scored === 'Yes' ? 'good' : 'dim'}`}>{l.scored}</span></td>
                  <td style={{ minWidth: 180 }}>{l.definition}</td>
                  <td style={{ minWidth: 220 }}><ul style={list}>{l.rules.map((r) => <li key={r}>{r}</li>)}</ul></td>
                  <td style={{ minWidth: 200 }} className="ip-muted"><ul style={list}>{l.examples.map((e) => <li key={e}>{e}</li>)}</ul></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ip-card">
          <h4>Not levels</h4>
          <ul style={{ ...list, fontSize: 12.5 }}>
            {NOT_LEVELS.map((n) => <li key={n.term}><strong>{n.term}:</strong> <span className="ip-muted">{n.meaning}</span></li>)}
          </ul>
        </div>
      </section>

      <section id="working-files" className="ip-card">
        <h3>Working files</h3>
        <p className="ip-muted" style={{ fontSize: 12.5 }}>
          Scratch tools for place decisions. They live on claude.ai and need a sign-in. Final decisions belong in the database, not these files.
        </p>
        <ul style={{ ...list, fontSize: 13 }}>
          {WORKING_FILES.map((f) => (
            <li key={f.href}>
              <a href={f.href} target="_blank" rel="noreferrer" style={link}>{f.label}</a>
              <span className="ip-muted" style={{ fontSize: 12.5 }}> — {f.note}</span>
            </li>
          ))}
        </ul>
      </section>

      {SECTIONS.map((s) => {
        const rules = TAXONOMY_RULES.filter((r) => r.status === s.status);
        if (rules.length === 0) return null;
        return (
          <section key={s.status} id={s.status} className="ip-section">
            <div>
              <h2 style={{ fontSize: 16, margin: 0 }}>{s.title} <span className="ip-mono ip-faint" style={{ fontSize: 13 }}>{rules.length}</span></h2>
              <p className="ip-def">{s.blurb}</p>
            </div>
            {rules.map((r) => (
              <article key={r.id} id={r.id} className="ip-card">
                <div style={{ display: 'flex', gap: 10, alignItems: 'baseline', flexWrap: 'wrap' }}>
                  <span className={`ip-chip ip-mono ${s.chip}`}>{r.id}</span>
                  <h3 style={{ margin: 0 }}>{r.title}</h3>
                  <span className="ip-faint ip-mono" style={{ fontSize: 11.5, marginLeft: 'auto' }}>{r.date}</span>
                </div>
                <p style={{ margin: '8px 0 0', maxWidth: '80ch', fontSize: 13 }}>{r.rule}</p>
                {r.why && <p className="ip-muted" style={{ margin: '6px 0 0', maxWidth: '80ch', fontSize: 12.5 }}><strong>Why:</strong> {r.why}</p>}
                {r.examples && r.examples.length > 0 && (
                  <ul className="ip-muted" style={{ ...list, margin: '6px 0 0', fontSize: 12.5 }}>
                    {r.examples.map((e) => <li key={e}>{e}</li>)}
                  </ul>
                )}
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}
