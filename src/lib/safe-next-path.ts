/**
 * Where the passcode page sends a visitor afterwards: only a path on this site, never another website, so the page can't be used to
 * bounce people to a lookalike site. Browsers read a backslash as a slash ("/\example.com" leaves the site), so backslashes and
 * spaces are refused, and the result must stay on this site once the browser has resolved it.
 */
export function safeNextPath(raw: unknown): string {
  const value = typeof raw === 'string' ? raw : '';
  if (!value.startsWith('/') || value.startsWith('//') || /[\\\s]/.test(value)) return '/';
  try {
    return new URL(value, 'http://x').origin === 'http://x' ? value : '/';
  } catch {
    return '/';
  }
}
