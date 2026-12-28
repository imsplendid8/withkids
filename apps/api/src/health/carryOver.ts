/**
 * 수집이 실패한 출처는 어제(배포된 사이트)의 결과를 그대로 이어 쓴다.
 * 실패했다고 화면에서 통째로 사라지면 보는 사람은 "없다"고 오해하기 때문이다.
 *
 * - 출처는 실패(ok: false)로 남겨 수집 알림(check-collection)은 계속 울린다.
 * - 이어 쓴 출처에는 carriedFrom(원래 모은 시각)을 적어 화면에 "○일 기준"으로 보여준다.
 * - 너무 오래된 결과(기본 14일)는 이어 쓰지 않는다.
 */
import axios from 'axios';

export const MAX_CARRY_DAYS = 14;

export interface CarrySource {
  ok: boolean;
  found: number;
  /** 이어 쓴 결과를 원래 모은 시각 (ISO) */
  carriedFrom?: string | null;
}

export interface CarryFile<S extends CarrySource, I> {
  generatedAt: string | null;
  sources: S[];
  items: I[];
}

/** 배포된 사이트의 지난 파일. 없거나 못 읽으면 null */
export async function loadPreviousFile<T>(url: string | undefined): Promise<T | null> {
  if (!url) return null;
  try {
    const { data } = await axios.get(url, { timeout: 30000 });
    return data && typeof data === 'object' ? (data as T) : null;
  } catch {
    return null;
  }
}

/**
 * current에서 실패한 출처를 previous의 같은 출처 결과로 채운다.
 * sourceKey: 출처 → 키, itemKey: 항목 → 그 항목의 출처 키
 */
export function carryOverFailed<S extends CarrySource, I>(
  current: CarryFile<S, I>,
  previous: CarryFile<S, I> | null,
  keys: { sourceKey: (s: S) => string; itemKey: (i: I) => string },
  now: Date = new Date(),
  maxDays = MAX_CARRY_DAYS
): { items: I[]; sources: S[]; carried: string[] } {
  if (!previous?.generatedAt || !Array.isArray(previous.items)) {
    return { items: current.items, sources: current.sources, carried: [] };
  }
  const carried: string[] = [];
  const items = [...current.items];
  const sources = current.sources.map((source) => {
    if (source.ok) return source;
    const key = keys.sourceKey(source);
    // 실패했어도 이미 자체 캐시로 채운 출처(놀이의발견)는 건드리지 않는다
    if (current.items.some((item) => keys.itemKey(item) === key)) return source;
    const before = previous.sources?.find((s) => keys.sourceKey(s) === key);
    const from = before?.carriedFrom ?? previous.generatedAt;
    if (!from || now.getTime() - Date.parse(from) > maxDays * 24 * 60 * 60 * 1000) return source;
    const kept = previous.items.filter((item) => keys.itemKey(item) === key);
    if (kept.length === 0) return source;
    items.push(...kept);
    carried.push(key);
    return { ...source, carriedFrom: from };
  });
  return { items, sources, carried };
}
