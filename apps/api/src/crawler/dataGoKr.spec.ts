import { AxiosError, AxiosHeaders } from 'axios';
import { withDataGoKrFallback } from './dataGoKr';

const URL = 'https://apis.data.go.kr/B551011/KorService2/searchFestival2';
const timeout = () => new AxiosError('timeout of 120000ms exceeded', 'ECONNABORTED');

describe('withDataGoKrFallback', () => {
  it('https 연결이 안 되면 http로 다시 묻고, 그 뒤로는 http만 쓴다', async () => {
    const get = jest.fn().mockRejectedValueOnce(timeout()).mockResolvedValue({ ok: true });
    const tourGet = withDataGoKrFallback(get);
    expect(await tourGet(URL, { pageNo: 1 })).toEqual({ ok: true });
    await tourGet(URL, { pageNo: 2 });
    expect(get.mock.calls.map((c) => c[0])).toEqual([
      URL,
      'http://apis.data.go.kr/B551011/KorService2/searchFestival2',
      'http://apis.data.go.kr/B551011/KorService2/searchFestival2',
    ]);
  });

  it('서버가 답한 오류(HTTP 401 등)나 다른 주소는 그대로 둔다', async () => {
    const httpError = new AxiosError('401', 'ERR_BAD_REQUEST', undefined, undefined, {
      status: 401,
      statusText: 'Unauthorized',
      data: '',
      headers: {},
      config: { headers: new AxiosHeaders() },
    });
    const get = jest.fn().mockRejectedValue(httpError);
    await expect(withDataGoKrFallback(get)(URL)).rejects.toBe(httpError);
    expect(get).toHaveBeenCalledTimes(1);

    const other = jest.fn().mockResolvedValue('x');
    await withDataGoKrFallback(other)('https://example.com/a');
    expect(other).toHaveBeenCalledWith('https://example.com/a', undefined);
  });
});
