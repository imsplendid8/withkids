import { summarizeHistory, type HistoryBooking } from '../history';
import type { GuidePlace } from '../placeGuide';

const booking = (id: string, date: string, status = 'CONFIRMED'): HistoryBooking => ({
  id,
  experienceId: `e-${id}`,
  experienceDate: date,
  status,
  experience: { programName: `체험 ${id}`, institution: { institutionName: '과학관' } },
});

const place = (id: string, name: string) => ({ id, name }) as GuidePlace;

describe('summarizeHistory', () => {
  const today = new Date(2026, 11, 28);

  it('날짜가 지난 예약만, 취소는 빼고, 연·월별로 최근 것부터 모은다', () => {
    const h = summarizeHistory(
      [
        booking('a', '2026-12-20'),
        booking('b', '2026-12-05'),
        booking('c', '2026-03-01'),
        booking('d', '2025-11-11'),
        booking('e', '2026-12-30'), // 아직 안 감
        booking('f', '2026-10-01', 'CANCELLED'),
      ],
      [{ bookingId: 'b', rating: 5 }],
      { version: 2, marks: {}, custom: [] },
      [],
      today
    );
    expect(h.thisYear).toBe(3);
    expect(h.total).toBe(4);
    expect(h.reviewCount).toBe(1);
    expect(h.years.map((y) => [y.year, y.months.map((m) => m.month)])).toEqual([
      [2026, [12, 3]],
      [2025, [11]],
    ]);
    expect(h.years[0].months[0].items.map((i) => [i.bookingId, i.rating])).toEqual([
      ['a', null],
      ['b', 5],
    ]);
  });

  it('가 봤어요·또 갈래요 표시한 장소 (직접 추가한 곳 포함)', () => {
    const h = summarizeHistory(
      [],
      [],
      {
        version: 2,
        marks: { p1: { visited: true, revisit: true }, p2: { want: true }, c1: { visited: true } },
        custom: [place('c1', '우리 동네 놀이터')],
      },
      [place('p1', '국립과천과학관'), place('p2', '서울숲')],
      today
    );
    expect(h.visitedPlaces.map((p) => p.name)).toEqual(['국립과천과학관', '우리 동네 놀이터']);
    expect(h.revisitPlaces.map((p) => p.name)).toEqual(['국립과천과학관']);
  });
});
