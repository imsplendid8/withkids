import {
  detailBucket,
  loadProgramDescription,
  resetProgramDetailsCacheForTest,
} from '../programDetails';

describe('programDetails', () => {
  beforeEach(() => resetProgramDetailsCacheForTest());

  it('묶음 번호는 수집 스크립트와 같은 값을 낸다 (program-details.spec.ts와 같은 기대값)', () => {
    expect(['a', 'seoul-S220101', '프로그램'].map((id) => detailBucket(id, 16))).toEqual([
      12, 15, 5,
    ]);
  });

  it('해당 묶음 하나만 받아 설명을 찾고, 같은 묶음은 다시 받지 않는다', async () => {
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ 'seoul-S220101': '설명입니다' }),
    });
    global.fetch = fetchMock as unknown as typeof fetch;

    expect(await loadProgramDescription('seoul-S220101', 16)).toBe('설명입니다');
    expect(await loadProgramDescription('seoul-S220101', 16)).toBe('설명입니다');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain('/data/program-details/15.json');
  });

  it('묶음이 없는 예전 파일이거나 못 받으면 null', async () => {
    expect(await loadProgramDescription('x', 0)).toBeNull();
    global.fetch = jest.fn().mockRejectedValue(new Error('offline')) as unknown as typeof fetch;
    expect(await loadProgramDescription('x', 16)).toBeNull();
  });
});
