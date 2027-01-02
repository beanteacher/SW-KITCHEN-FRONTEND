// 날짜는 "YYYY-MM-DD" 글자로 다룬다. 글자끼리 비교해도 날짜 순서와 같다
const pad = (value: number) => String(value).padStart(2, "0");

export function toIsoDate(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso() {
  return toIsoDate(new Date());
}

// "2026-12-15" 에서 며칠 옮긴 날 (달·해가 넘어가도 맞다)
export function addDays(iso: string, days: number) {
  const [year, month, day] = iso.split("-").map(Number);
  return toIsoDate(new Date(year, month - 1, day + days));
}

// 달력 한 달: 앞 빈칸(일요일 시작) + 그 달의 날짜들
export function addMonths(iso: string, months: number) {
  const [year, month, day] = iso.split("-").map(Number);
  // 그 달에 없는 날(11월 31일 등)이면 그 달 마지막 날
  const lastDay = new Date(year, month + months, 0).getDate();
  return toIsoDate(new Date(year, month - 1 + months, Math.min(day, lastDay)));
}

export function monthCells(year: number, month: number) {
  const blanks = new Date(year, month - 1, 1).getDay();
  const days = new Date(year, month, 0).getDate();
  const dates = Array.from(
    { length: days },
    (_, index) => `${year}-${pad(month)}-${pad(index + 1)}`,
  );
  return { blanks, dates };
}

function validIsoDate(value: string | null) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  // 2월 31일처럼 다음 달로 넘어간 날짜는 UTC로 다시 쓴 값이 달라진다.
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : "";
}

export function parseDateRange(searchParams: URLSearchParams) {
  const from = validIsoDate(searchParams.get("from"));
  const to = validIsoDate(searchParams.get("to"));
  if (from && to && from > to) return { from: "", to: "" };
  return { from, to };
}
