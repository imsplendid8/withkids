/**
 * programs.json에서 긴 설명(description)을 떼어 내 묶음 파일로 나눈다.
 * 목록 화면은 가벼운 programs.json만 받고, 상세 화면에서 필요한 묶음 하나만 받는다.
 *
 * 묶음 번호 계산(detailBucket)은 apps/web/src/lib/programDetails.ts와 똑같아야 한다.
 */
import type { ProgramsFile } from './static-export';

export const DETAIL_BUCKETS = 16;

/** 프로그램 id → 묶음 번호 (0..buckets-1). 간단한 FNV-1a 해시 */
export function detailBucket(id: string, buckets = DETAIL_BUCKETS): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % buckets;
}

/** 안내문에 늘 나오는 말 (검색에 도움이 안 된다) */
const STOPWORDS = new Set(
  (
    '신청 접수 참여 참가 프로그램 진행 가능 불가 이후 이전 반드시 주의사항 대상 장소 시간 일시 ' +
    '모집 인원 문의 운영 경우 관련 내용 안내 기타 해당 기간 확인 취소 예약 당일 현장 선착순 ' +
    '인터넷 홈페이지 전화 연락 이용 사항 사전 바랍니다 합니다 됩니다 있습니다 없습니다 주시기 ' +
    '부탁드립니다 드립니다 하시기 바라며 및 등 또는 위해 통해 대한 따라 같이 함께 모든 각 별도'
  ).split(' ')
);

/**
 * 설명에서 검색에 쓸 낱말만 뽑는다 (목록 파일에 넣어 설명 본문 없이도 검색되게).
 * 2~15글자 낱말을 나온 순서대로, 겹치지 않게, 최대 maxChars 글자까지.
 */
export function descriptionKeywords(
  description: string | null | undefined,
  maxChars = 120
): string {
  if (!description) return '';
  const text = description.replace(/&[a-z]+;|&#\d+;/gi, ' ');
  const seen = new Set<string>();
  const words: string[] = [];
  let length = 0;
  for (const match of text.matchAll(/[\p{L}\p{N}]{2,15}/gu)) {
    const word = match[0].toLowerCase();
    if (seen.has(word) || STOPWORDS.has(word) || /^\d+$/.test(word)) continue;
    if (length + word.length + 1 > maxChars) break;
    seen.add(word);
    words.push(word);
    length += word.length + 1;
  }
  return words.join(' ');
}

export interface SplitResult {
  /** description을 뺀 목록 파일 (detailBuckets가 들어 있으면 웹이 묶음 파일을 찾는다) */
  list: ProgramsFile & { detailBuckets: number };
  /** 묶음 번호 → { 프로그램 id: 설명 } */
  details: Array<Record<string, string>>;
}

export function splitProgramDetails(file: ProgramsFile, buckets = DETAIL_BUCKETS): SplitResult {
  const details: Array<Record<string, string>> = Array.from({ length: buckets }, () => ({}));
  const programs = file.programs.map((program) => {
    const { description, ...rest } = program;
    if (description) details[detailBucket(program.id, buckets)][program.id] = description;
    return { ...rest, description: null, keywords: descriptionKeywords(description) };
  });
  return { list: { ...file, programs, detailBuckets: buckets }, details };
}
