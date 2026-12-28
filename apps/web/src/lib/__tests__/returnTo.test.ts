import { loginUrl, safeNext } from '../returnTo';

describe('returnTo', () => {
  it('지금 화면을 next로 넘기고, 홈이면 붙이지 않는다', () => {
    expect(loginUrl('/experiences/S1/')).toBe('/login?next=%2Fexperiences%2FS1%2F');
    expect(loginUrl('/dashboard')).toBe('/login');
  });

  it('사이트 밖 주소나 로그인 화면은 받지 않는다', () => {
    expect(safeNext('/places?tab=tours')).toBe('/places?tab=tours');
    expect(safeNext('//evil.com')).toBeNull();
    expect(safeNext('https://evil.com')).toBeNull();
    expect(safeNext('/\\evil.com')).toBeNull();
    expect(safeNext('/login?next=/x')).toBeNull();
    expect(safeNext(['/a'])).toBeNull();
  });
});
