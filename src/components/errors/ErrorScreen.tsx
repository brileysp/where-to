import type { ReactNode } from 'react';

/** The plain, friendly screen behind the app's error and not-found pages (whole-app review, 12 Dec 2026). Inline styles, so it still looks right when the app's own styles failed to load. */
export function ErrorScreen({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <main style={{ minHeight: '70vh', display: 'grid', placeItems: 'center', padding: 24, fontFamily: 'system-ui, sans-serif', textAlign: 'center' }}>
      <div style={{ maxWidth: 360 }}>
        <div style={{ fontSize: 40 }} aria-hidden="true">🧭</div>
        <h1 style={{ fontSize: 22, margin: '8px 0' }}>{title}</h1>
        <p style={{ color: '#666', lineHeight: 1.5, margin: '0 0 20px' }}>{text}</p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>{children}</div>
      </div>
    </main>
  );
}

export const errorButton = { padding: '10px 18px', borderRadius: 999, border: '1px solid #c96a3c', background: '#c96a3c', color: '#fff', fontSize: 15, cursor: 'pointer', textDecoration: 'none' } as const;
export const errorLink = { ...errorButton, background: 'transparent', color: '#c96a3c' } as const;
