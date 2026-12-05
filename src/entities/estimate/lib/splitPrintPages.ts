// 인쇄 한 장에 들어가는 품목 줄 수 (줄 높이 8mm, A4 위아래 여백 12mm 기준)
const FIRST_PAGE_ROWS = 22;
const NEXT_PAGE_ROWS = 31;
// 마지막 장에는 합계 줄·담당자 의견·안내가 같이 들어가야 해서 이만큼 줄을 비운다
const TAIL_ROWS = 4;

// 품목을 장마다 나눈다. 1장은 큰 머리가 있어 적게, 둘째 장부터 많이 들어간다.
// 남은 품목이 이 장에 들어가도 뒤 꼬리가 안 들어가면 한 줄을 다음 장으로 넘겨 꼬리와 함께 둔다
export function splitPrintPages<T>(items: T[]): T[][] {
  if (items.length === 0) return [[]];
  const pages: T[][] = [];
  let at = 0;
  while (at < items.length) {
    const capacity = pages.length === 0 ? FIRST_PAGE_ROWS : NEXT_PAGE_ROWS;
    const left = items.length - at;
    const take = left <= capacity - TAIL_ROWS ? left : Math.min(left - 1, capacity);
    pages.push(items.slice(at, at + take));
    at += take;
  }
  return pages;
}
