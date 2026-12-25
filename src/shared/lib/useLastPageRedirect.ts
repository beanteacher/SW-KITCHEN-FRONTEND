"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { PageResponse } from "@/shared/api";

// 마지막 줄이 사라지면 남은 마지막 페이지로 이동하고 그동안 빈 목록을 숨긴다
export function useLastPageRedirect(
  page: number,
  data: PageResponse<unknown> | undefined,
  isPlaceholderData: boolean,
  pageHref: (page: number) => string,
) {
  const router = useRouter();
  const lastHref =
    !isPlaceholderData &&
    data &&
    data.totalElements > 0 &&
    data.content.length === 0 &&
    page > data.totalPages
      ? pageHref(data.totalPages)
      : null;
  useEffect(() => {
    if (lastHref) router.replace(lastHref);
  }, [lastHref, router]);

  return data?.content.length === 0 && (isPlaceholderData || data.totalElements > 0);
}
