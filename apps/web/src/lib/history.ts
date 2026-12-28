/**
 * 우리 아이 체험 기록: 기록해 둔 예약(다녀온 날짜가 지난 것), 후기, "가 봤어요" 표시한 장소를 모은다.
 * 서버 없이 이 브라우저(로그인하면 계정)에 있는 정보만 쓴다.
 */
import type { GuidePlace, MyPlaces } from './placeGuide';

export interface HistoryBooking {
  id: string;
  experienceId: string;
  experienceDate: string;
  status: string;
  experience: { programName: string; institution?: { institutionName: string } };
}

export interface HistoryReview {
  bookingId: string;
  rating: number;
}

export interface HistoryItem {
  bookingId: string;
  experienceId: string;
  name: string;
  place: string | null;
  /** YYYY-MM-DD */
  date: string;
  rating: number | null;
}

export interface History {
  year: number;
  /** 올해 다녀온 체험 수 */
  thisYear: number;
  /** 지금까지 다녀온 체험 수 */
  total: number;
  reviewCount: number;
  visitedPlaces: GuidePlace[];
  revisitPlaces: GuidePlace[];
  /** 연도 → 월(1~12, 최근 달 먼저) → 그 달 체험 (최근 먼저) */
  years: Array<{ year: number; months: Array<{ month: number; items: HistoryItem[] }> }>;
}

const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function summarizeHistory(
  bookings: HistoryBooking[],
  reviews: HistoryReview[],
  myPlaces: MyPlaces,
  places: GuidePlace[],
  today: Date = new Date()
): History {
  const todayYmd = ymd(today);
  const ratingByBooking = new Map(reviews.map((r) => [r.bookingId, r.rating]));
  const done: HistoryItem[] = bookings
    .filter((b) => b.status !== 'CANCELLED' && b.experienceDate && b.experienceDate <= todayYmd)
    .map((b) => ({
      bookingId: b.id,
      experienceId: b.experienceId,
      name: b.experience.programName,
      place: b.experience.institution?.institutionName ?? null,
      date: b.experienceDate,
      rating: ratingByBooking.get(b.id) ?? null,
    }))
    .sort((a, b) => b.date.localeCompare(a.date));

  const years: History['years'] = [];
  for (const item of done) {
    const year = Number(item.date.slice(0, 4));
    const month = Number(item.date.slice(5, 7));
    let y = years.find((g) => g.year === year);
    if (!y) years.push((y = { year, months: [] }));
    let m = y.months.find((g) => g.month === month);
    if (!m) y.months.push((m = { month, items: [] }));
    m.items.push(item);
  }

  const all = [...places, ...myPlaces.custom];
  const byId = new Map(all.map((p) => [p.id, p]));
  const marked = (key: 'visited' | 'revisit') =>
    Object.entries(myPlaces.marks)
      .filter(([, mark]) => mark[key])
      .map(([id]) => byId.get(id))
      .filter((p): p is GuidePlace => Boolean(p))
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'));

  return {
    year: today.getFullYear(),
    thisYear: done.filter((i) => i.date.startsWith(String(today.getFullYear()))).length,
    total: done.length,
    reviewCount: done.filter((i) => i.rating !== null).length,
    visitedPlaces: marked('visited'),
    revisitPlaces: marked('revisit'),
    years,
  };
}
