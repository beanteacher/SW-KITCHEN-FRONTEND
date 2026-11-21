"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { EstimateApi } from "../api/estimateApi";
import type { EstimateDto } from "./dto/estimateDto";

// 쿼리 키 팩토리. 요청·수정·취소 뒤에는 all 로 다시 읽는다
export const estimateKeys = {
  all: ["estimate"] as const,
  myList: (params: EstimateDto.PageParams) => [...estimateKeys.all, "my-list", params] as const,
  myDetail: (id: number) => [...estimateKeys.all, "my-detail", id] as const,
};

// 페이지를 넘기는 동안 이전 목록을 그대로 둔다
export const useMyEstimates = (params: EstimateDto.PageParams) =>
  useQuery({
    queryKey: estimateKeys.myList(params),
    queryFn: () => EstimateApi.myList(params),
    placeholderData: keepPreviousData,
  });

export const useMyEstimate = (id: number) =>
  useQuery({ queryKey: estimateKeys.myDetail(id), queryFn: () => EstimateApi.myDetail(id) });
