import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiStar } from 'react-icons/fi';
import { useAuthStore } from '@/store/authStore';
import { apiClient } from '@/lib/api';
import { loginUrl } from '@/lib/returnTo';
import { GUIDE_PLACES, loadMyPlaces } from '@/lib/placeGuide';
import { summarizeHistory, type History } from '@/lib/history';
import { MainLayout } from '@/components/layouts/MainLayout';

/** 우리 아이 기록: 다녀온 체험(기록한 예약)과 "가 봤어요" 장소 */
export default function HistoryPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuthStore();
  const [history, setHistory] = useState<History | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push(loginUrl(router.asPath));
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    Promise.all([apiClient.getBookings(), apiClient.getUserReviews(1000)])
      .then(([bookings, reviews]) =>
        setHistory(
          summarizeHistory(
            Array.isArray(bookings) ? bookings : [],
            Array.isArray(reviews) ? reviews : [],
            loadMyPlaces(),
            GUIDE_PLACES
          )
        )
      )
      .catch(() => setError(true));
  }, [isAuthenticated]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">불러오는 중...</div>
      </div>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">우리 아이 기록</h1>
          <p className="text-sm text-gray-600 mt-1">
            예약에 기록한 체험과 ‘가 봤어요’ 표시한 곳을 모아 봤어요.
          </p>
        </div>

        {error ? (
          <p className="text-sm text-gray-600">
            기록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.
          </p>
        ) : !history ? (
          <p className="text-sm text-gray-500">불러오는 중...</p>
        ) : (
          <>
            <section className="grid grid-cols-3 gap-3">
              <Stat label={`${history.year}년 다녀온 체험`} value={`${history.thisYear}번`} />
              <Stat label="가 본 곳" value={`${history.visitedPlaces.length}곳`} />
              <Stat label="남긴 후기" value={`${history.reviewCount}개`} />
            </section>

            <section className="bg-white rounded-lg shadow p-5">
              <h2 className="text-base font-bold text-gray-900">다녀온 체험</h2>
              {history.years.length === 0 ? (
                <p className="text-sm text-gray-600 mt-2">
                  아직 기록이 없어요. 프로그램 화면에서 ‘신청했으면 내 예약에 기록’을 눌러 두면
                  다녀온 뒤 여기에 모여요.
                </p>
              ) : (
                <div className="mt-3 space-y-5">
                  {history.years.map((y) => (
                    <div key={y.year} className="space-y-3">
                      <p className="text-sm font-semibold text-gray-500">{y.year}년</p>
                      {y.months.map((m) => (
                        <div key={m.month}>
                          <p className="text-xs font-medium text-gray-400 mb-1">{m.month}월</p>
                          <ul className="divide-y divide-gray-100">
                            {m.items.map((item) => (
                              <li key={item.bookingId}>
                                <Link
                                  href={`/bookings/${item.bookingId}`}
                                  className="flex items-center gap-3 py-2.5"
                                >
                                  <span className="text-sm text-gray-500 w-10 shrink-0">
                                    {Number(item.date.slice(8, 10))}일
                                  </span>
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-sm font-medium text-gray-900 truncate">
                                      {item.name}
                                    </span>
                                    {item.place && (
                                      <span className="block text-xs text-gray-500 truncate">
                                        {item.place}
                                      </span>
                                    )}
                                  </span>
                                  {item.rating !== null ? (
                                    <span className="inline-flex items-center gap-0.5 text-xs text-amber-600 shrink-0">
                                      <FiStar className="fill-amber-400 text-amber-400" size={12} />
                                      {item.rating}
                                    </span>
                                  ) : (
                                    <span className="text-xs text-blue-600 shrink-0">
                                      후기 쓰기
                                    </span>
                                  )}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-white rounded-lg shadow p-5">
              <div className="flex items-baseline justify-between">
                <h2 className="text-base font-bold text-gray-900">가 본 곳</h2>
                <Link href="/places" className="text-sm text-blue-600">
                  가볼 만한 곳
                </Link>
              </div>
              {history.visitedPlaces.length === 0 ? (
                <p className="text-sm text-gray-600 mt-2">
                  ‘가볼 만한 곳’에서 다녀온 곳에 ‘가 봤어요’를 눌러 두면 여기에 모여요.
                </p>
              ) : (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {history.visitedPlaces.map((p) => {
                    const again = history.revisitPlaces.some((r) => r.id === p.id);
                    return (
                      <li
                        key={p.id}
                        className={`text-sm px-3 py-1.5 rounded-full ${
                          again ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {p.name}
                        {again && ' · 또 갈래요'}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </MainLayout>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-lg shadow p-3 sm:p-4">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-xl font-bold text-gray-900 mt-1">{value}</p>
    </div>
  );
}
