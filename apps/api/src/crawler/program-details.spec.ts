import { descriptionKeywords, detailBucket, splitProgramDetails } from './program-details';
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

  it('설명에서 검색용 낱말을 뽑는다 (안내 상투어·숫자·겹치는 말은 뺀다)', () => {
    expect(
      descriptionKeywords(
        '&bull; 주제 : 로봇 코딩 체험\n&bull; 대상 : 초등 3~4학년\n로봇 코딩 2027 신청 바랍니다'
      )
    ).toBe('주제 로봇 코딩 체험 초등 4학년');
    expect(descriptionKeywords(null)).toBe('');
    expect(descriptionKeywords('가나 다라 마바', 6).split(' ')).toEqual(['가나', '다라']);
  });
});
