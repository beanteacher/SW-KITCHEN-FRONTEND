// 층 "B1" → "지하 1층", "1" → "지상 1층"
export function formatFloor(floor: string) {
  return floor.startsWith("B") ? `지하 ${floor.slice(1)}층` : `지상 ${floor}층`;
}

// 평수 6 → "6평", 6.5 → "6.5평"
export function formatArea(area: number) {
  return `${area}평`;
}

// 시·군·구가 없는 곳(세종특별자치시)은 시·도만
export function formatRegion(sido: string, sigungu: string | null) {
  return sigungu ? `${sido} ${sigungu}` : sido;
}

// 1536 → "1.5KB", 2048000 → "2.0MB"
export function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)}MB`;
}

export function isPdf(fileName: string) {
  return fileName.toLowerCase().endsWith(".pdf");
}

// 견적서 날짜 "2026-11-24T18:00:00+09:00" 또는 "2026-12-10" → "2026년 11월 24일" (한국 시각)
export function formatSheetDate(value: string) {
  const [year, month, day] = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" })
    .format(new Date(value))
    .split("-");
  return `${year}년 ${Number(month)}월 ${Number(day)}일`;
}
