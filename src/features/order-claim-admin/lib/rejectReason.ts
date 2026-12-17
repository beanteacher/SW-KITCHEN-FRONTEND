// 거절 사유: 꼭 쓰고 500자까지 (서버 검사 문구와 같다)
export function checkRejectReason(reason: string) {
  if (!reason.trim()) return "거절 사유를 입력해 주세요.";
  if (reason.length > 500) return "거절 사유는 500자 이하입니다.";
  return undefined;
}
