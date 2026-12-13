import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

// 13 Dec 2026 (owner's yes to fix 2, Supabase egress over quota): Vercel builds only main. Every other branch push is skipped, so pushing work branches no longer
// starts a build. Vercel runs ignoreCommand before building: exit 0 skips the build, exit 1 builds.
describe('Vercel builds only main', () => {
  const cmd = JSON.parse(readFileSync(path.resolve(__dirname, '../../vercel.json'), 'utf8')).ignoreCommand as string;
  const exitFor = (ref: string) => { try { execFileSync('sh', ['-c', cmd], { env: { ...process.env, VERCEL_GIT_COMMIT_REF: ref } }); return 0; } catch (e) { return (e as { status: number }).status; } };
  it('builds main', () => expect(exitFor('main')).toBe(1));
  it('skips work branches', () => { expect(exitFor('place-model')).toBe(0); expect(exitFor('egress-fixes')).toBe(0); });
});
