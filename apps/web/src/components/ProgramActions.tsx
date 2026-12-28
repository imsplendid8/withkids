import React, { useEffect, useState } from 'react';
import { FiBell, FiShare2 } from 'react-icons/fi';
import {
  bookingReminder,
  downloadIcs,
  googleCalendarUrl,
  type CalendarProgram,
} from '@/lib/calendar';

/** 프로그램 상세의 "캘린더에 알림 넣기"와 "공유하기" */
export function ProgramActions({ program }: { program: CalendarProgram }) {
  const [reminder, setReminder] = useState<ReturnType<typeof bookingReminder>>(null);
  const [message, setMessage] = useState<string | null>(null);
  /** 복사도 안 될 때 직접 복사할 수 있게 보여 줄 링크 */
  const [manualUrl, setManualUrl] = useState<string | null>(null);

  // 지금 시각에 따라 달라지므로 화면이 뜬 뒤에 계산한다
  useEffect(() => setReminder(bookingReminder(program)), [program]);

  const when = reminder
    ? new Date(reminder.at).toLocaleString('ko-KR', {
        month: 'long',
        day: 'numeric',
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  const share = async () => {
    const url = window.location.href;
    const title = program.programName;
    const text = [program.institution?.institutionName, '아이랑 같이 가 볼까요?']
      .filter(Boolean)
      .join(' · ');
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url });
        return;
      }
      await navigator.clipboard.writeText(`${title}\n${url}`);
      setMessage('링크를 복사했어요. 카톡 대화창에 붙여 넣어 주세요.');
    } catch (error) {
      // 공유 창을 그냥 닫은 경우는 조용히 넘어간다
      if ((error as Error)?.name === 'AbortError') return;
      setMessage('아래 링크를 길게 눌러 복사해 주세요.');
      setManualUrl(url);
    }
  };

  return (
    <div className="space-y-3 pt-2 border-t border-gray-200">
      {reminder && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-900 flex items-center gap-1.5">
            <FiBell className="text-blue-600" size={16} />
            {reminder.kind === 'open' ? '접수 시작' : '접수 마감'} {when}
          </p>
          <p className="text-xs text-gray-500">
            {reminder.kind === 'open'
              ? '캘린더에 넣으면 시작 10분 전에 알림이 울려요.'
              : '캘린더에 넣으면 마감 하루 전에 알림이 울려요.'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => downloadIcs(reminder, program.id)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-800 hover:bg-gray-50"
            >
              휴대폰 캘린더
            </button>
            <a
              href={googleCalendarUrl(reminder)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-800 hover:bg-gray-50 text-center"
            >
              구글 캘린더
            </a>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={share}
        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm border border-gray-300 rounded-lg text-gray-800 hover:bg-gray-50"
      >
        <FiShare2 size={16} />
        공유하기
      </button>
      {message && <p className="text-xs text-gray-600">{message}</p>}
      {manualUrl && (
        <input
          readOnly
          value={manualUrl}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="공유 링크"
          className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg bg-gray-50"
        />
      )}
    </div>
  );
}
