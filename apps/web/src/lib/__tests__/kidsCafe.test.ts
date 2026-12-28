import { isSeoulKidsCafe, thisWeekRange } from '../localApi';
import { oldestCarriedFrom } from '../../components/SourceNote';

describe('isSeoulKidsCafe', () => {
  it('이름이나 기관에 서울형 키즈카페가 있으면', () => {
    expect(
      isSeoulKidsCafe({ programName: '서울형 키즈카페 도봉구 쌍문2동점', institutionName: 'x' })
    ).toBe(true);
    expect(
      isSeoulKidsCafe({ programName: '10월 운영 안내', institutionName: '서울형키즈카페 강서구' })
    ).toBe(true);
    expect(
      isSeoulKidsCafe({ programName: '어린이 목공 교실', institutionName: '서울시립과학관' })
    ).toBe(false);
  });
});

describe('thisWeekRange', () => {
  it('오늘부터 이번 주 일요일까지, 일요일이면 오늘 하루', () => {
    expect(thisWeekRange(new Date(2026, 11, 21))).toEqual(['2026-12-21', '2026-12-27']); // 월
    expect(thisWeekRange(new Date(2026, 11, 26))).toEqual(['2026-12-26', '2026-12-27']); // 토
    expect(thisWeekRange(new Date(2026, 11, 27))).toEqual(['2026-12-27', '2026-12-27']); // 일
  });
});

describe('oldestCarriedFrom', () => {
  it('이어 쓴 출처 중 가장 오래된 시각, 없으면 null', () => {
    expect(
      oldestCarriedFrom([
        { carriedFrom: '2026-12-27T00:00:00Z' },
        {},
        { carriedFrom: '2026-12-25T00:00:00Z' },
      ])
    ).toBe('2026-12-25T00:00:00Z');
    expect(oldestCarriedFrom([{ carriedFrom: null }])).toBeNull();
    expect(oldestCarriedFrom(undefined)).toBeNull();
  });
});
