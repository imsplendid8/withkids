import { detailBucket, splitProgramDetails } from './program-details';
import type { ProgramsFile, StaticProgram } from './static-export';

describe('program-details', () => {
  it('묶음 번호는 웹과 같은 값을 낸다 (programDetails.test.ts와 같은 기대값)', () => {
    expect(['a', 'seoul-S220101', '프로그램'].map((id) => detailBucket(id))).toEqual([12, 15, 5]);
  });

  it('설명을 떼어 묶음에 넣고 목록에서는 비운다', () => {
    const program = (id: string, description: string | null) =>
      ({ id, programName: id, description }) as unknown as StaticProgram;
    const file: ProgramsFile = {
      generatedAt: '2026-12-21T00:00:00.000Z',
      sources: [],
      programs: [program('a', '긴 설명'), program('b', null)],
    };
    const { list, details } = splitProgramDetails(file, 4);
    expect(list.detailBuckets).toBe(4);
    expect(list.programs.map((p) => p.description)).toEqual([null, null]);
    expect(details).toHaveLength(4);
    expect(details[detailBucket('a', 4)]).toEqual({ a: '긴 설명' });
    expect(details.flatMap((d) => Object.keys(d))).toEqual(['a']);
  });
});
