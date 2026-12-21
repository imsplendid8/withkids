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
    return { ...rest, description: null };
  });
  return { list: { ...file, programs, detailBuckets: buckets }, details };
}
