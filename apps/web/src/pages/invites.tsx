import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { FiCopy, FiPlus, FiShare2, FiTrash2 } from 'react-icons/fi';
import { useAuthStore } from '@/store/authStore';
import { MainLayout } from '@/components/layouts/MainLayout';
import { loginUrl } from '@/lib/returnTo';
import { BASE_PATH } from '@/lib/staticMode';
import {
  createInvite,
  deleteInvite,
  inviteLink,
  listInvites,
  listMembers,
  removeMember,
  type Invite,
  type Member,
} from '@/lib/cloud';

const formatDate = (d: Date | null) =>
  d ? `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.` : '';

/** 운영자: 초대 링크 만들기와 들어온 사람 관리 */
export default function InvitesPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading, cloudRole } = useAuthStore();
  const [invites, setInvites] = useState<Invite[] | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [fresh, setFresh] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push(loginUrl(router.asPath));
  }, [isAuthenticated, isLoading, router]);

  const load = useCallback(async () => {
    try {
      const [i, m] = await Promise.all([listInvites(), listMembers()]);
      setInvites(i);
      setMembers(m);
    } catch {
      setMessage('목록을 불러오지 못했어요. Firebase 보안 규칙을 새로 게시했는지 확인해 주세요.');
      setInvites([]);
    }
  }, []);

  useEffect(() => {
    if (cloudRole === 'owner') load();
  }, [cloudRole, load]);

  const linkOf = (code: string) => inviteLink(code, window.location.origin, BASE_PATH);

  const share = async (code: string) => {
    const url = linkOf(code);
    const text = 'WITHKIDS에 초대해요. 아래 링크로 들어와 구글로 로그인해 주세요.';
    try {
      if (navigator.share) {
        await navigator.share({ title: 'WITHKIDS 초대', text, url });
        return;
      }
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setMessage('초대 링크를 복사했어요. 카톡 대화창에 붙여 넣어 주세요.');
    } catch (error) {
      if ((error as { name?: string }).name === 'AbortError') return;
      setMessage('복사하지 못했어요. 아래 링크를 길게 눌러 복사해 주세요.');
    }
  };

  const make = async () => {
    setBusy(true);
    setMessage('');
    try {
      const code = await createInvite();
      setFresh(code);
      await load();
    } catch {
      setMessage('초대 링크를 만들지 못했어요. 잠시 뒤 다시 해 주세요.');
    } finally {
      setBusy(false);
    }
  };

  const cancel = async (code: string) => {
    if (!window.confirm('이 초대 링크를 지울까요? 지우면 이 링크로는 들어올 수 없어요.')) return;
    await deleteInvite(code).catch(() => setMessage('지우지 못했어요.'));
    if (fresh === code) setFresh(null);
    await load();
  };

  const kick = async (member: Member) => {
    if (
      !window.confirm(
        `${member.name} 님이 더 이상 쓰지 못하게 할까요? 다시 쓰게 하려면 새 초대 링크를 보내야 해요.`
      )
    )
      return;
    await removeMember(member.uid).catch(() => setMessage('내보내지 못했어요.'));
    await load();
  };

  if (isLoading || !isAuthenticated) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg text-gray-600">불러오는 중...</div>
      </div>
    );
  }

  if (cloudRole !== 'owner') {
    return (
      <MainLayout>
        <p className="max-w-2xl mx-auto text-sm text-gray-600">
          초대 관리는 운영자만 볼 수 있어요.
        </p>
      </MainLayout>
    );
  }

  const nameOf = (uid: string | null) => members.find((m) => m.uid === uid)?.name;
  const unused = (invites ?? []).filter((i) => !i.usedBy);
  const used = (invites ?? []).filter((i) => i.usedBy);

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-gray-900">초대 관리</h1>
          <p className="text-sm text-gray-600 mt-1">
            초대 링크를 받은 사람만 로그인해서 쓸 수 있어요. 링크 하나는 한 사람만 쓸 수 있어요.
          </p>
        </div>

        <button
          type="button"
          onClick={make}
          disabled={busy}
          className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-blue-600 text-white font-semibold disabled:opacity-50"
        >
          <FiPlus /> {busy ? '만드는 중…' : '초대 링크 만들기'}
        </button>

        {message && <p className="text-sm text-amber-700">{message}</p>}

        {fresh && (
          <section className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
            <p className="text-sm font-semibold text-blue-900">새 초대 링크가 생겼어요</p>
            <input
              readOnly
              value={linkOf(fresh)}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full text-sm px-3 py-2 rounded border border-blue-200 bg-white"
            />
            <button
              type="button"
              onClick={() => share(fresh)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white border border-blue-300 text-blue-700 font-medium"
            >
              <FiShare2 /> 보내기
            </button>
          </section>
        )}

        <section className="bg-white rounded-lg shadow p-5">
          <h2 className="text-base font-bold text-gray-900">아직 안 쓴 초대 ({unused.length})</h2>
          {invites === null ? (
            <p className="text-sm text-gray-500 mt-2">불러오는 중...</p>
          ) : unused.length === 0 ? (
            <p className="text-sm text-gray-600 mt-2">없어요.</p>
          ) : (
            <ul className="mt-2 divide-y divide-gray-100">
              {unused.map((i) => (
                <li key={i.code} className="flex items-center gap-2 py-2.5">
                  <span className="flex-1 text-sm text-gray-700">
                    {formatDate(i.createdAt)} 만든 링크
                  </span>
                  <button
                    type="button"
                    onClick={() => share(i.code)}
                    aria-label="초대 링크 보내기"
                    className="p-2 text-blue-600"
                  >
                    <FiCopy />
                  </button>
                  <button
                    type="button"
                    onClick={() => cancel(i.code)}
                    aria-label="초대 링크 지우기"
                    className="p-2 text-gray-400"
                  >
                    <FiTrash2 />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="bg-white rounded-lg shadow p-5">
          <h2 className="text-base font-bold text-gray-900">들어온 사람 ({members.length})</h2>
          {members.length === 0 ? (
            <p className="text-sm text-gray-600 mt-2">아직 없어요.</p>
          ) : (
            <ul className="mt-2 divide-y divide-gray-100">
              {members.map((m) => (
                <li key={m.uid} className="flex items-center gap-2 py-2.5">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-medium text-gray-900 truncate">
                      {m.name}
                    </span>
                    <span className="block text-xs text-gray-500">
                      {formatDate(m.joinedAt)} 들어옴
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => kick(m)}
                    className="text-xs text-gray-500 px-2 py-1 rounded border border-gray-200"
                  >
                    내보내기
                  </button>
                </li>
              ))}
            </ul>
          )}
          {used.some((i) => !nameOf(i.usedBy)) && (
            <p className="text-xs text-gray-400 mt-3">
              쓰인 초대 중 {used.filter((i) => !nameOf(i.usedBy)).length}개는 내보냈거나 탈퇴한 사람
              거예요.
            </p>
          )}
        </section>
      </div>
    </MainLayout>
  );
}
