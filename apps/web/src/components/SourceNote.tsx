import React from 'react';

export interface SourceLink {
  label: string;
  url: string;
}

/** 화면 맨 아래 "출처 · 기준" 한 줄. 데이터를 어디서 언제 가져왔는지 밝힌다 */
export function SourceNote({
  sources,
  updatedAt,
  note,
  dataSources,
}: {
  sources: SourceLink[];
  /** ISO 시각. 없으면 기준 시각을 쓰지 않는다 */
  updatedAt?: string | null;
  note?: string;
  /** 파일의 sources. 오늘 수집에 실패해 지난 결과를 이어 쓴 출처가 있으면 그 날짜를 밝힌다 */
  dataSources?: Array<{ carriedFrom?: string | null }>;
}) {
  const format = (iso: string) =>
    new Date(iso).toLocaleString('ko-KR', {
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  const when = updatedAt ? format(updatedAt) : null;
  const carried = oldestCarriedFrom(dataSources);
  return (
    <p className="mt-10 text-xs leading-5 text-gray-500">
      {sources.length > 0 && '출처 '}
      {sources.map((s, i) => (
        <React.Fragment key={s.url}>
          {i > 0 && ', '}
          <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline">
            {s.label}
          </a>
        </React.Fragment>
      ))}
      {when && <> · {when} 기준</>}
      {note && (
        <>
          {sources.length > 0 && ' · '}
          {note}
        </>
      )}
      {carried && (
        <span className="block mt-1 text-amber-700">
          오늘은 일부 정보를 새로 받지 못해서 {format(carried)}에 받은 정보를 보여 드려요.
        </span>
      )}
    </p>
  );
}

/** 이어 쓴 출처 중 가장 오래된 수집 시각 */
export function oldestCarriedFrom(
  sources: Array<{ carriedFrom?: string | null }> | undefined
): string | null {
  const dates = (sources ?? [])
    .map((s) => s.carriedFrom)
    .filter((d): d is string => Boolean(d) && !Number.isNaN(Date.parse(d as string)));
  return dates.length ? dates.sort()[0] : null;
}

export const SOURCES = {
  seoulReservation: { label: '서울시 공공서비스예약', url: 'https://yeyak.seoul.go.kr' },
  seoulOpenData: { label: '서울 열린데이터광장', url: 'https://data.seoul.go.kr' },
  tourApi: { label: '한국관광공사', url: 'https://api.visitkorea.or.kr' },
  nolbal: { label: '놀이의발견', url: 'https://www.nolbal.com' },
} satisfies Record<string, SourceLink>;
