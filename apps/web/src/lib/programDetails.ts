import { BASE_PATH } from './staticMode';

/**
 * 프로그램 상세 설명은 programs.json에 넣지 않고 data/program-details/<번호>.json 묶음으로 나눠 둔다.
 * 목록은 가볍게 받고, 상세 화면을 열 때 그 프로그램이 든 묶음 하나만 받는다.
 *
 * 묶음 번호 계산은 apps/api/src/crawler/program-details.ts와 똑같아야 한다.
 */
export function detailBucket(id: string, buckets: number): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % buckets;
}

const bucketCache = new Map<number, Promise<Record<string, string>>>();

function loadBucket(index: number): Promise<Record<string, string>> {
  let cached = bucketCache.get(index);
  if (!cached) {
    cached = fetch(`${BASE_PATH}/data/program-details/${index}.json`, { cache: 'no-cache' })
      .then((response) => (response.ok ? response.json() : {}))
      .catch(() => {
        bucketCache.delete(index); // 네트워크 문제는 다음에 다시 시도
        return {};
      });
    bucketCache.set(index, cached);
  }
  return cached;
}

/** 프로그램 설명. 묶음 파일이 없거나 못 받으면 null */
export async function loadProgramDescription(id: string, buckets: number): Promise<string | null> {
  if (!buckets) return null;
  const bucket = await loadBucket(detailBucket(id, buckets));
  return bucket[id] ?? null;
}

export function resetProgramDetailsCacheForTest() {
  bucketCache.clear();
}
