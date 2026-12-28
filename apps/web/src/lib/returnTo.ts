/**
 * 로그인이 필요한 화면에 바로 들어온 경우(예: 카톡으로 받은 프로그램 링크),
 * 로그인한 뒤 그 화면으로 돌려보낸다.
 */

/** /login?next=<지금 주소> */
export function loginUrl(currentPath: string): string {
  const next = safeNext(currentPath);
  return next && next !== '/dashboard' ? `/login?next=${encodeURIComponent(next)}` : '/login';
}

/** 우리 사이트 안의 주소만 받는다 (//evil.com, https://… , /login 은 버림) */
export function safeNext(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  if (!value.startsWith('/') || value.startsWith('//') || value.includes('\\')) return null;
  if (/^\/login(\/|\?|$)/.test(value)) return null;
  return value;
}
