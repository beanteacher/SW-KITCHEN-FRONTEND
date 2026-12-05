"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect } from "react";
import { ApiError } from "@/shared/api";

// 고객만 쓰는 화면에서 401 이면 로그인 화면으로(돌아올 주소를 붙여), 403(직원)이면 관리 화면으로 보낸다
// 보내는 중이면 true 를 돌려준다. 그동안 화면은 "불러오는 중"을 둔다
export function useRedirectWhenNotCustomer(error: unknown) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = error instanceof ApiError ? error.status : null;

  useEffect(() => {
    const query = searchParams.toString();
    const here = query ? `${pathname}?${query}` : pathname;
    if (status === 401) router.replace(`/login?redirect=${encodeURIComponent(here)}`);
    if (status === 403) router.replace("/admin/product");
  }, [status, router, pathname, searchParams]);

  return status === 401 || status === 403;
}
