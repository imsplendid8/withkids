/**
 * 접수 시작·마감 시각을 휴대폰 캘린더에 넣는다.
 * 서버 없이 알림을 주는 가장 확실한 방법: 캘린더 앱이 제때 울려 준다.
 * - 아이폰·대부분의 캘린더: .ics 파일
 * - 안드로이드(구글 캘린더): 구글 캘린더 일정 추가 링크
 */

export interface CalendarProgram {
  id: string;
  programName: string;
  institution?: { institutionName: string };
  bookingOpenAt?: string | null;
  bookingCloseAt?: string | null;
  bookingUrl?: string | null;
  programUrl?: string | null;
}

export interface BookingReminder {
  kind: 'open' | 'close';
  /** 일정 제목 */
  title: string;
  /** ISO 시각 */
  at: string;
  /** 몇 분 전에 알릴지 */
  alarmMinutes: number;
  url: string | null;
  details: string;
}

/**
 * 아직 접수 전이면 "접수 시작"(10분 전 알림), 접수 중이면 "접수 마감"(하루 전 알림).
 * 접수가 끝났거나 시각을 모르면 null.
 */
export function bookingReminder(
  program: CalendarProgram,
  now: Date = new Date()
): BookingReminder | null {
  const open = program.bookingOpenAt ? Date.parse(program.bookingOpenAt) : NaN;
  const close = program.bookingCloseAt ? Date.parse(program.bookingCloseAt) : NaN;
  const url = program.bookingUrl || program.programUrl || null;
  const place = program.institution?.institutionName;
  const details = [place, url ? `신청: ${url}` : null, 'WITHKIDS에서 추가한 일정']
    .filter(Boolean)
    .join('\n');
  if (Number.isFinite(open) && open > now.getTime()) {
    return {
      kind: 'open',
      title: `[접수 시작] ${program.programName}`,
      at: new Date(open).toISOString(),
      alarmMinutes: 10,
      url,
      details,
    };
  }
  if (Number.isFinite(close) && close > now.getTime()) {
    return {
      kind: 'close',
      title: `[접수 마감] ${program.programName}`,
      at: new Date(close).toISOString(),
      alarmMinutes: 24 * 60,
      url,
      details,
    };
  }
  return null;
}

/** 20261228T010000Z */
function utcStamp(iso: string): string {
  return iso.replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

/** iCalendar 글자 이스케이프 (\ ; , 줄바꿈) */
function icsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/** 한 줄 75바이트 넘으면 접는다 (RFC 5545). 한글은 글자 단위로 자른다 */
function fold(line: string): string {
  const out: string[] = [];
  let current = '';
  let bytes = 0;
  for (const ch of line) {
    const code = ch.codePointAt(0) ?? 0;
    const size = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
    if (bytes + size > 73) {
      out.push(current);
      current = ' ';
      bytes = 1;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join('\r\n');
}

export function toIcs(
  reminder: BookingReminder,
  programId: string,
  now: Date = new Date()
): string {
  const start = utcStamp(reminder.at);
  // 30분짜리 일정 (캘린더에서 잘 보이게)
  const end = utcStamp(new Date(Date.parse(reminder.at) + 30 * 60 * 1000).toISOString());
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WITHKIDS//KO',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${programId}-${reminder.kind}@withkids`,
    `DTSTAMP:${utcStamp(now.toISOString())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${icsText(reminder.title)}`,
    `DESCRIPTION:${icsText(reminder.details)}`,
    ...(reminder.url ? [`URL:${reminder.url}`] : []),
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(reminder.title)}`,
    `TRIGGER:-PT${reminder.alarmMinutes}M`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.map(fold).join('\r\n') + '\r\n';
}

export function googleCalendarUrl(reminder: BookingReminder): string {
  const start = utcStamp(reminder.at);
  const end = utcStamp(new Date(Date.parse(reminder.at) + 30 * 60 * 1000).toISOString());
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: reminder.title,
    dates: `${start}/${end}`,
    details: reminder.details,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

/** .ics 파일을 내려받게 한다 (아이폰은 바로 캘린더 추가 화면이 뜬다) */
export function downloadIcs(reminder: BookingReminder, programId: string): void {
  const blob = new Blob([toIcs(reminder, programId)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `withkids-${reminder.kind === 'open' ? 'booking-open' : 'booking-close'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
