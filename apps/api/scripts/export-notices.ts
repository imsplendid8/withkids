/**
 * 박물관·과학관 공지사항 목록을 모아 정적 웹이 읽는 notices.json으로 쓴다.
 *
 *   npm run export:notices --workspace=apps/api -- <출력 경로>
 */
import * as fs from 'fs';
import * as path from 'path';
import { collectNotices, type NoticesFile } from '../src/notices/notices';
import { carryOverFailed, loadPreviousFile } from '../src/health/carryOver';

async function main() {
  const outPath = path.resolve(process.cwd(), process.argv[2] ?? 'notices.json');
  const result = await collectNotices();

  // 실패한 기관은 어제 공지를 이어 쓴다
  const previous = await loadPreviousFile<NoticesFile>(
    process.env.DATA_URL && `${process.env.DATA_URL}/notices.json`
  );
  const carried = carryOverFailed(
    { generatedAt: result.generatedAt, sources: result.sources, items: result.notices },
    previous && { ...previous, items: previous.notices },
    { sourceKey: (s) => s.id, itemKey: (n) => n.sourceId }
  );
  result.sources = carried.sources;
  result.notices = carried.items;
  if (carried.carried.length) console.log(`  ↺ 어제 결과로 채움: ${carried.carried.join(', ')}`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(result));
  console.log(`공지 ${result.notices.length}건 → ${outPath}`);
  for (const s of result.sources) {
    console.log(`  ${s.ok ? '✓' : '✗'} ${s.name}: ${s.ok ? `${s.found}건` : s.errorMessage}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
