import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { FiChevronRight, FiUserPlus } from 'react-icons/fi';
import { apiClient } from '@/lib/api';
import { getChildren } from '@/lib/children';
import { bookingStateLabel } from '@/lib/programInfo';
import { STATIC_MODE } from '@/lib/staticMode';

interface WeekProgram {
  id: string;
  programName: string;
  institution: { institutionName: string };
  area?: string | null;
  bookingOpenAt: string | null;
  bookingCloseAt: string | null;
  status: string;
  statusLabel?: string | null;
  serviceEndDate?: string | null;
}

type State =
  | { kind: 'loading' }
  | { kind: 'no-children' }
  | { kind: 'error' }
  | {
      kind: 'ready';
      programs: WeekProgram[];
      total: number;
      childCount: number;
      /** 프로그램 화면에서 고른 동네(구). 그 동네에 없으면 null */
      area: string | null;
    };

/** 프로그램 화면에서 고른 지역 (experiences.tsx와 같은 키) */
const AREA_KEY = 'withdkis.area';

function savedArea(): string {
  try {
    return localStorage.getItem(AREA_KEY) ?? '';
  } catch {
    return '';
  }
}

/**
 * 홈 첫 카드: 이번 주(오늘~일요일)에 우리 아이가 모두 갈 수 있고 아직 접수가 끝나지 않은 프로그램.
 * 아이 생일을 아직 안 넣었으면 넣는 곳으로 안내한다.
 */
export function ThisWeekCard() {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!STATIC_MODE) return;
    const children = getChildren();
    if (children.length === 0) {
      setState({ kind: 'no-children' });
      return;
    }
    let cancelled = false;
    const search = (area: string): Promise<{ data: WeekProgram[]; total: number }> =>
      apiClient.searchExperiences({
        eligibility: 'kids',
        booking: 'available',
        useDate: 'week',
        excludeKidsCafe: true,
        sort: 'closing',
        limit: 4,
        area,
      });
    (async () => {
      // 고른 동네가 있으면 그 동네부터, 없으면 전체
      const area = savedArea();
      let result = area ? await search(area) : null;
      const inArea = Boolean(result && result.total > 0);
      if (!inArea) result = await search('');
      if (cancelled || !result) return;
      setState({
        kind: 'ready',
        programs: result.data ?? [],
        total: result.total ?? 0,
        childCount: children.length,
        area: inArea ? area : null,
      });
    })().catch(() => !cancelled && setState({ kind: 'error' }));
    return () => {
      cancelled = true;
    };
  }, []);

  // 서버 모드에는 아이 생일 정보가 없다
  if (!STATIC_MODE) return null;

  if (state.kind === 'no-children') {
    return (
      <section className="bg-white rounded-lg shadow p-5">
        <div className="flex items-start gap-3">
          <div className="bg-blue-50 text-blue-600 p-2.5 rounded-lg shrink-0">
            <FiUserPlus size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-gray-900">아이 생일부터 알려 주세요</h2>
            <p className="text-sm text-gray-600 mt-1">
              생일을 넣으면 나이·학년 조건을 따져서 이번 주에 우리 아이가 갈 수 있는 곳만 골라
              드려요.
            </p>
            <Link
              href="/profile#children"
              className="inline-flex items-center gap-1 mt-3 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
            >
              아이 생일 넣기
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-white rounded-lg shadow p-5">
      <div className="flex items-baseline justify-between gap-2 mb-3">
        <h2 className="text-base font-bold text-gray-900">이번 주 우리 아이가 갈 수 있는 곳</h2>
        <Link href="/experiences" className="text-sm text-blue-600 shrink-0">
          전체 보기
        </Link>
      </div>

      {state.kind === 'loading' ? (
        <p className="text-sm text-gray-500 py-4">고르는 중이에요...</p>
      ) : state.kind === 'error' ? (
        <p className="text-sm text-gray-600 py-4">
          프로그램을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.
        </p>
      ) : state.programs.length === 0 ? (
        <p className="text-sm text-gray-600 py-2">
          이번 주에는 {state.childCount > 1 ? '아이 모두' : '우리 아이가'} 갈 수 있는 프로그램이
          아직 없어요.{' '}
          <Link href="/places" className="text-blue-600">
            가볼 만한 곳
          </Link>
          도 둘러보세요.
        </p>
      ) : (
        <>
          <ul className="divide-y divide-gray-100">
            {state.programs.map((program) => (
              <li key={program.id}>
                <Link
                  href={`/experiences/${encodeURIComponent(program.id)}`}
                  className="flex items-center gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900 truncate">{program.programName}</p>
                    <p className="text-xs text-gray-500 truncate mt-0.5">
                      {[program.institution.institutionName, program.area]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className="text-xs font-medium text-blue-700 bg-blue-50 px-2 py-1 rounded shrink-0">
                    {bookingStateLabel(program)}
                  </span>
                  <FiChevronRight className="text-gray-400 shrink-0" />
                </Link>
              </li>
            ))}
          </ul>
          <p className="text-xs text-gray-400 mt-2">
            {state.area && `${state.area} · `}
            {state.childCount > 1 ? '아이 모두' : '나이 조건이 맞는'} 프로그램 {state.total}개 ·
            마감이 가까운 순
          </p>
        </>
      )}
    </section>
  );
}
