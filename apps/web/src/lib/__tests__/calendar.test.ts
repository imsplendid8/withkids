import { bookingReminder, googleCalendarUrl, toIcs } from '../calendar';

const program = {
  id: 'S1',
  programName: '어린이 목공, 나무 놀이',
  institution: { institutionName: '서울시립과학관' },
  bookingOpenAt: '2026-12-30T01:00:00.000Z',
  bookingCloseAt: '2027-01-04T08:00:00.000Z',
  bookingUrl: 'https://yeyak.seoul.go.kr/x?id=1',
};

describe('bookingReminder', () => {
  it('접수 전이면 접수 시작(10분 전), 접수 중이면 마감(하루 전), 끝났으면 null', () => {
    const before = bookingReminder(program, new Date('2026-12-28T00:00:00Z'));
    expect(before).toMatchObject({
      kind: 'open',
      title: '[접수 시작] 어린이 목공, 나무 놀이',
      at: '2026-12-30T01:00:00.000Z',
      alarmMinutes: 10,
    });
    expect(bookingReminder(program, new Date('2027-01-01T00:00:00Z'))).toMatchObject({
      kind: 'close',
      alarmMinutes: 1440,
    });
    expect(bookingReminder(program, new Date('2027-01-05T00:00:00Z'))).toBeNull();
    expect(bookingReminder({ id: 'x', programName: 'x' })).toBeNull();
  });
});

describe('toIcs / googleCalendarUrl', () => {
  const reminder = bookingReminder(program, new Date('2026-12-28T00:00:00Z'))!;

  it('알림이 들어간 iCalendar 일정을 만든다', () => {
    const ics = toIcs(reminder, program.id, new Date('2026-12-28T00:00:00Z'));
    expect(ics).toContain('DTSTART:20261230T010000Z');
    expect(ics).toContain('DTEND:20261230T013000Z');
    expect(ics).toContain('TRIGGER:-PT10M');
    expect(ics).toContain('UID:S1-open@withkids');
    // 쉼표는 이스케이프
    expect(ics.replace(/\r\n /g, '')).toContain('SUMMARY:[접수 시작] 어린이 목공\\, 나무 놀이');
    // 줄은 75바이트를 넘지 않는다
    for (const line of ics.split('\r\n')) {
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
    }
  });

  it('구글 캘린더 추가 링크', () => {
    const url = new URL(googleCalendarUrl(reminder));
    expect(url.hostname).toBe('calendar.google.com');
    expect(url.searchParams.get('dates')).toBe('20261230T010000Z/20261230T013000Z');
    expect(url.searchParams.get('text')).toBe('[접수 시작] 어린이 목공, 나무 놀이');
  });
});
