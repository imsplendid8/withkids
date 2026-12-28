/**
 * 서울시 공공서비스예약(교육체험·문화행사)에서 프로그램을 모아
 * 정적 웹(GitHub Pages)이 읽는 JSON으로 쓴다 (목록 파일 + 설명 묶음 파일).
 *
 *   npm run export:programs --workspace=apps/api -- <출력 경로>
 *
 * GitHub Actions가 매일 실행한다. 서울시 인증키는 저장소 Secrets의
 * SEOUL_OPENAPI_KEY에서 온다. 실패하면 빈 목록과 실패 이유를 sources에 남겨 화면에 보여준다.
 */
import * as fs from 'fs';
import * as path from 'path';
import { SeoulPublicServiceAdapter } from '../src/crawler/adapters/seoul-public-service.adapter';
import { collectPrograms, isStillBookable, type ProgramsFile } from '../src/crawler/static-export';
import { splitProgramDetails } from '../src/crawler/program-details';
import { MAX_CARRY_DAYS, loadPreviousFile } from '../src/health/carryOver';

/**
 * 서울시 수집이 통째로 실패하면 배포된 사이트의 어제 목록(+설명 묶음)을 이어 쓴다.
 * 접수가 끝난 것은 빼고, 출처에는 원래 모은 시각(carriedFrom)을 남긴다.
 */
async function carryOverPrograms(result: ProgramsFile, dataUrl: string | undefined) {
  if (result.programs.length > 0 || result.sources.some((s) => s.ok) || !dataUrl) return;
  const previous = await loadPreviousFile<ProgramsFile & { detailBuckets?: number }>(
    `${dataUrl}/programs.json`
  );
  if (!previous?.generatedAt || !previous.programs?.length) return;
  const from = previous.sources?.find((s) => s.carriedFrom)?.carriedFrom ?? previous.generatedAt;
  if (Date.now() - Date.parse(from) > MAX_CARRY_DAYS * 24 * 60 * 60 * 1000) return;

  const descriptions: Record<string, string> = {};
  for (let i = 0; i < (previous.detailBuckets ?? 0); i++) {
    const bucket = await loadPreviousFile<Record<string, string>>(
      `${dataUrl}/program-details/${i}.json`
    );
    Object.assign(descriptions, bucket ?? {});
  }
  const now = new Date();
  result.programs = previous.programs
    .filter((p) => isStillBookable(p, now))
    .map((p) => ({ ...p, description: p.description ?? descriptions[p.id] ?? null }));
  result.sources = result.sources.map((s) => ({ ...s, carriedFrom: from }));
  console.log(`  ↺ 어제 결과로 채움: ${result.programs.length}건 (${from} 기준)`);
}

async function main() {
  const outPath = path.resolve(process.cwd(), process.argv[2] ?? 'programs.json');
  const hasKey = Boolean(process.env.SEOUL_OPENAPI_KEY?.trim());

  // 서울시 공공서비스예약만 쓴다 (yeyak.seoul.go.kr과 같은 목록)
  const result = await collectPrograms([new SeoulPublicServiceAdapter()]);
  for (const source of result.sources) {
    if (!source.ok && source.adapterName === 'seoul-public-service' && !hasKey) {
      // 정적 배포에서는 .env가 아니라 GitHub Secrets에 넣는다
      source.errorMessage =
        '서울시 인증키가 없습니다. GitHub 저장소 Settings → Secrets and variables → Actions 에 SEOUL_OPENAPI_KEY를 추가해주세요.';
    }
  }

  await carryOverPrograms(result, process.env.DATA_URL);

  // 목록(programs.json)은 가볍게, 긴 설명은 program-details/<번호>.json 묶음으로 나눈다
  const { list, details } = splitProgramDetails(result);
  const detailDir = path.join(path.dirname(outPath), 'program-details');
  fs.mkdirSync(detailDir, { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(list));
  details.forEach((bucket, index) => {
    fs.writeFileSync(path.join(detailDir, `${index}.json`), JSON.stringify(bucket));
  });

  console.log(`프로그램 ${result.programs.length}건 → ${outPath}`);
  for (const source of result.sources) {
    const detail = source.ok ? `${source.programsFound}건` : source.errorMessage;
    console.log(`  ${source.ok ? '✓' : '✗'} ${source.adapterName}: ${detail}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
