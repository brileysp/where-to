import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

// The request guard (src/proxy.ts): decides only whether a session exists, with getClaims (whole-app review, answer app-perf, 12 Dec 2026).
const auth = { getClaims: vi.fn(), getUser: vi.fn(), signInAnonymously: vi.fn() };
vi.mock('@supabase/ssr', () => ({ createServerClient: () => ({ auth }) }));

describe('request guard', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    delete process.env.SITE_PASSCODE;
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://x.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'anon';
  });
  const run = async (method = 'GET') => (await import('@/proxy')).proxy(new NextRequest('https://site.test/onboarding-v2', { method }));

  it('checks the session with getClaims, never the per-request getUser call', async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: 'u1' } }, error: null });
    await run();
    expect(auth.getClaims).toHaveBeenCalledOnce();
    expect(auth.getUser).not.toHaveBeenCalled();
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });
  it('gives a visitor with no session an anonymous account', async () => {
    auth.getClaims.mockResolvedValue({ data: null, error: null });
    await run();
    expect(auth.signInAnonymously).toHaveBeenCalledOnce();
  });
  it('never creates an account for a HEAD request (link previews, uptime checks)', async () => {
    auth.getClaims.mockResolvedValue({ data: null, error: null });
    await run('HEAD');
    expect(auth.signInAnonymously).not.toHaveBeenCalled();
  });
});
