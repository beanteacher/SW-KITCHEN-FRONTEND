// 카카오 우편번호 창 (키 없음). 시·도는 줄여 주고(서울, 경기) 세종·제주·강원·전북·전남광주는 전체 이름으로 주며,
// 시·군·구는 "성남시 분당구"처럼 붙여 주고 세종은 비워 준다
const SCRIPT_URL = "https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js";

export interface PostcodeResult {
  zonecode: string;
  roadAddress: string;
  jibunAddress: string;
  userSelectedType: "R" | "J";
  sido: string;
  sigungu: string;
}

interface KakaoPostcode {
  Postcode: new (options: { oncomplete: (data: PostcodeResult) => void }) => { open: () => void };
}

declare global {
  interface Window {
    kakao?: KakaoPostcode;
  }
}

let loading: Promise<KakaoPostcode> | null = null;

function load() {
  if (window.kakao?.Postcode) return Promise.resolve(window.kakao);
  loading ??= new Promise<KakaoPostcode>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.onload = () =>
      window.kakao?.Postcode
        ? resolve(window.kakao)
        : reject(new Error("주소 검색을 불러오지 못했다"));
    script.onerror = () => {
      loading = null;
      reject(new Error("주소 검색을 불러오지 못했다"));
    };
    document.head.append(script);
  });
  return loading;
}

// 주소를 고르면 onPick 을 부른다. 고른 주소 종류(도로명·지번)를 그대로 쓴다
export async function openPostcode(onPick: (result: PostcodeResult) => void) {
  const kakao = await load();
  new kakao.Postcode({ oncomplete: onPick }).open();
}
