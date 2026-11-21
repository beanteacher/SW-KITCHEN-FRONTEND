const DIGITS = ["", "일", "이", "삼", "사", "오", "육", "칠", "팔", "구"];
const SMALL_UNITS = ["", "십", "백", "천"];
const BIG_UNITS = ["", "만", "억", "조"];

// 견적서 합계금액 4800000 → "일금 사백팔십만원整". 만 단위로 끊어 읽고 빈 자리는 건너뛴다. 금액을 고쳐 쓰지 못하게 일십·일백도 쓴다
export function formatKoreanAmount(amount: number) {
  if (amount === 0) return "일금 영원整";
  const groups: string[] = [];
  let rest = amount;
  for (let big = 0; rest > 0; big++) {
    const group = rest % 10000;
    rest = Math.floor(rest / 10000);
    if (group === 0) continue;
    let text = "";
    String(group)
      .padStart(4, "0")
      .split("")
      .forEach((digit, index) => {
        if (digit !== "0") text += DIGITS[Number(digit)] + SMALL_UNITS[3 - index];
      });
    groups.unshift(text + BIG_UNITS[big]);
  }
  return `일금 ${groups.join("")}원整`;
}
