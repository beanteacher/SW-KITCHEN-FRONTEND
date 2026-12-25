"use client";

import { useEffect, useRef } from "react";

export function usePendingFilters<T extends object>(filters: T, queryString: string) {
  const pending = useRef<T | null>(null);

  // 뒤로 가기를 포함해 주소가 바뀌면 주소의 조건을 다시 따른다
  useEffect(() => {
    pending.current = null;
  }, [queryString]);

  return (next: Partial<T>) => {
    pending.current = { ...(pending.current ?? filters), ...next };
    return pending.current;
  };
}
