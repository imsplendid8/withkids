/**
 * 공공데이터포털(apis.data.go.kr)은 해외 서버(GitHub Actions)에서 https(443)로 붙으면 연결이 안 되고
 * http(80)로는 응답한다 (2026년 12월 확인). https를 먼저 시도하고, 응답 없이 연결 자체가 실패하면
 * http로 다시 묻는다. 한 번 http로 바꾸면 그 실행 동안은 계속 http를 쓴다.
 */
import axios from 'axios';

type HttpGet = (url: string, params?: Record<string, string | number>) => Promise<unknown>;

const HOST = 'https://apis.data.go.kr/';

export function withDataGoKrFallback(get: HttpGet): HttpGet {
  let useHttp = false;
  return async (url, params) => {
    if (!url.startsWith(HOST)) return get(url, params);
    const httpUrl = `http://${url.slice('https://'.length)}`;
    if (useHttp) return get(httpUrl, params);
    try {
      return await get(url, params);
    } catch (error) {
      // 서버가 답을 했으면(HTTP 오류) 연결 문제가 아니다
      if (axios.isAxiosError(error) && error.response) throw error;
      if (!axios.isAxiosError(error)) throw error;
      useHttp = true;
      return get(httpUrl, params);
    }
  };
}
