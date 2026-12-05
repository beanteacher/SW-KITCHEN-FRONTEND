const HANGUL_START = 0xac00;
const HANGUL_END = 0xd7a3;
const RIEUL = 8;

// "오담당" → "오담당으로", "관리자" → "관리자로". 한글로 끝나지 않으면 "(으)로"
export function withEuro(name: string) {
  const code = name.charCodeAt(name.length - 1);
  if (!(code >= HANGUL_START && code <= HANGUL_END)) return `${name}(으)로`;
  const final = (code - HANGUL_START) % 28;
  return `${name}${final === 0 || final === RIEUL ? "로" : "으로"}`;
}
