import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { FiEdit2, FiSave, FiX } from 'react-icons/fi';
import { useAuthStore } from '@/store/authStore';
import { apiClient } from '@/lib/api';
import { CLOUD_ENABLED } from '@/lib/cloud';
import { STATIC_MODE } from '@/lib/staticMode';
import { MainLayout } from '@/components/layouts/MainLayout';
import { DataBackupCard } from '@/components/DataBackupCard';
import { ChildrenCard } from '@/components/ChildrenCard';
import { loginUrl } from '@/lib/returnTo';

/**
 * 내 정보: 부르는 이름, 로그인 계정, 우리 아이(생일), 백업.
 * /profile#children 으로 들어오면 우리 아이 칸으로 바로 내려간다.
 */
export default function ProfilePage() {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push(loginUrl(router.asPath));
  }, [isAuthenticated, isLoading, router]);

  // 화면이 그려진 뒤 #children 위치로
  useEffect(() => {
    if (isLoading || !isAuthenticated) return;
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView({ block: 'start' });
  }, [isLoading, isAuthenticated]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">불러오는 중...</div>
      </div>
    );
  }

  const email = user?.email?.trim();

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">내 정보</h1>
          <p className="text-sm text-gray-600 mt-1">
            아이 생일을 넣어 두면 갈 수 있는 프로그램만 골라 볼 수 있어요.
          </p>
        </div>

        <NameCard />

        <section className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900">저장 위치</h2>
          {CLOUD_ENABLED && email ? (
            <p className="text-sm text-gray-600 mt-1">
              <span className="font-medium text-gray-900">{email}</span> 구글 계정으로 로그인했어요.
              예약·찜·아이 정보가 이 계정에 저장돼서 다른 기기에서도 똑같이 보여요.
            </p>
          ) : (
            <p className="text-sm text-gray-600 mt-1">
              로그인하지 않아서 이 기기(브라우저)에만 저장돼요. 기기를 바꾸기 전에 아래 백업으로
              파일을 받아 두세요.
            </p>
          )}
          <p className="text-sm mt-3">
            <Link href="/settings" className="text-blue-600">
              로그아웃·탈퇴는 더보기 → 설정에서 할 수 있어요
            </Link>
          </p>
        </section>

        <div id="children" className="scroll-mt-20">
          <ChildrenCard />
        </div>

        {STATIC_MODE && <DataBackupCard />}
      </div>
    </MainLayout>
  );
}

/** 홈 인사말에 쓰는 이름 */
function NameCard() {
  const { user, setUser } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setName(user?.profileName || '');
  }, [user?.profileName]);

  const save = async () => {
    const trimmed = name.trim();
    try {
      setIsSaving(true);
      setMessage(null);
      const childrenAges = user?.childrenAges ?? [];
      await apiClient.updateProfile(trimmed, childrenAges);
      if (user) setUser({ ...user, profileName: trimmed, childrenAges });
      setIsEditing(false);
      setMessage({ type: 'success', text: '저장했어요.' });
    } catch (error) {
      console.error('이름 저장 실패:', error);
      setMessage({ type: 'error', text: '저장하지 못했어요. 다시 해 주세요.' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold text-gray-900">부르는 이름</h2>
      <p className="text-sm text-gray-600 mt-1">홈 화면 인사에 써요.</p>

      {isEditing ? (
        <div className="mt-3 space-y-3">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 서윤이네"
            aria-label="부르는 이름"
            maxLength={20}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <div className="flex gap-2">
            <button
              onClick={save}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              <FiSave size={16} />
              {isSaving ? '저장 중...' : '저장'}
            </button>
            <button
              onClick={() => {
                setName(user?.profileName || '');
                setIsEditing(false);
              }}
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              <FiX size={16} />
              취소
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-lg text-gray-900">
            {user?.profileName || <span className="text-gray-400">아직 없어요 (보호자님)</span>}
          </p>
          <button
            onClick={() => {
              setIsEditing(true);
              setMessage(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            <FiEdit2 size={14} />
            바꾸기
          </button>
        </div>
      )}

      {message && (
        <p
          className={`text-sm mt-2 ${message.type === 'success' ? 'text-green-700' : 'text-red-600'}`}
        >
          {message.text}
        </p>
      )}
    </section>
  );
}
