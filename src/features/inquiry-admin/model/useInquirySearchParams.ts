"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { InquiryDto } from "@/entities/inquiry";
import { usePendingFilters } from "@/shared/lib";
import { parseInquiryFilter, toInquiryQuery } from "../lib/inquiryFilter";

export function useInquirySearchParams() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const filter = parseInquiryFilter(searchParams);
  const mergeFilters = usePendingFilters(filter, searchParams.toString());

  const hrefOf = (next: InquiryDto.AdminSearchParams) => {
    const query = toInquiryQuery(next);
    return query ? `${pathname}?${query}` : pathname;
  };
  const apply = (next: Partial<InquiryDto.AdminSearchParams>) =>
    router.replace(hrefOf(mergeFilters({ ...next, page: 1 })), { scroll: false });

  return { filter, apply, getHref: (page: number) => hrefOf({ ...filter, page }) };
}
