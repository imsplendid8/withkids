import { carryOverFailed } from './carryOver';

type Source = { name: string; ok: boolean; found: number; carriedFrom?: string | null };
type Item = { id: string; source: string };
const keys = { sourceKey: (s: Source) => s.name, itemKey: (i: Item) => i.source };
const now = new Date('2026-12-28T01:00:00Z');

describe('carryOverFailed', () => {
  const previous = {
    generatedAt: '2026-12-27T01:00:00Z',
    sources: [
      { name: 'a', ok: true, found: 1 },
      { name: 'b', ok: true, found: 2 },
    ],
    items: [
      { id: 'a1', source: 'a' },
      { id: 'b1', source: 'b' },
      { id: 'b2', source: 'b' },
    ],
  };

  it('실패한 출처만 어제 결과로 채우고 원래 모은 시각을 남긴다', () => {
    const current = {
      generatedAt: now.toISOString(),
      sources: [
        { name: 'a', ok: true, found: 1 },
        { name: 'b', ok: false, found: 0 },
      ],
      items: [{ id: 'a9', source: 'a' }],
    };
    const result = carryOverFailed(current, previous, keys, now);
    expect(result.items.map((i) => i.id)).toEqual(['a9', 'b1', 'b2']);
    expect(result.carried).toEqual(['b']);
    expect(result.sources[1]).toEqual({
      name: 'b',
      ok: false,
      found: 0,
      carriedFrom: '2026-12-27T01:00:00Z',
    });
  });

  it('이미 이어 쓴 결과는 처음 모은 시각을 유지하고, 14일이 넘으면 버린다', () => {
    const carriedBefore = {
      ...previous,
      sources: [{ name: 'b', ok: false, found: 0, carriedFrom: '2026-12-20T01:00:00Z' }],
    };
    const current = {
      generatedAt: now.toISOString(),
      sources: [{ name: 'b', ok: false, found: 0 } as Source],
      items: [] as Item[],
    };
    expect(carryOverFailed(current, carriedBefore, keys, now).sources[0].carriedFrom).toBe(
      '2026-12-20T01:00:00Z'
    );
    const tooOld = {
      ...previous,
      sources: [{ name: 'b', ok: false, found: 0, carriedFrom: '2026-12-01T01:00:00Z' }],
    };
    const result = carryOverFailed(current, tooOld, keys, now);
    expect(result.items).toEqual([]);
    expect(result.carried).toEqual([]);
  });

  it('지난 파일이 없으면 그대로', () => {
    const current = { generatedAt: now.toISOString(), sources: [], items: [] as Item[] };
    expect(carryOverFailed(current, null, keys, now).items).toEqual([]);
  });
});
