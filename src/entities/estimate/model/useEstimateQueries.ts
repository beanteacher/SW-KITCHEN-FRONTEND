"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { EstimateApi } from "../api/estimateApi";
import type { EstimateDto } from "./dto/estimateDto";

// 쿼리 키 팩토리. 요청·수정·취소 뒤에는 all 로 다시 읽는다
export const estimateKeys = {
  all: ["estimate"] as const,
  myList: (params: EstimateDto.PageParams) => [...estimateKeys.all, "my-list", params] as const,
  myDetail: (id: number) => [...estimateKeys.all, "my-detail", id] as const,
  // 백오피스. 맡기·완료·취소 뒤에는 admin 으로 목록·개수·상세를 함께 다시 읽는다
  admin: () => [...estimateKeys.all, "admin"] as const,
  adminList: (params: EstimateDto.AdminSearchParams) =>
    [...estimateKeys.admin(), "list", params] as const,
  adminDetail: (id: number) => [...estimateKeys.admin(), "detail", id] as const,
  adminAll: (params: EstimateDto.AllSearchParams) =>
    [...estimateKeys.admin(), "all", params] as const,
  requestedCount: () => [...estimateKeys.admin(), "requested-count"] as const,
  reservations: (optionId: number) => [...estimateKeys.admin(), "reservations", optionId] as const,
};

// 페이지를 넘기는 동안 이전 목록을 그대로 둔다
export const useMyEstimates = (params: EstimateDto.PageParams) =>
  useQuery({
    queryKey: estimateKeys.myList(params),
    queryFn: () => EstimateApi.myList(params),
    placeholderData: keepPreviousData,
  });

// enabled 가 false 면 읽지 않는다 (주문서가 장바구니 주문일 때)
export const useMyEstimate = (id: number, enabled = true) =>
  useQuery({
    queryKey: estimateKeys.myDetail(id),
    queryFn: () => EstimateApi.myDetail(id),
    enabled,
  });

export const useAdminEstimates = (params: EstimateDto.AdminSearchParams) =>
  useQuery({
    queryKey: estimateKeys.adminList(params),
    queryFn: () => EstimateApi.adminList(params),
    placeholderData: keepPreviousData,
  });

export const useAdminAllEstimates = (params: EstimateDto.AllSearchParams) =>
  useQuery({
    queryKey: estimateKeys.adminAll(params),
    queryFn: () => EstimateApi.adminAll(params),
    placeholderData: keepPreviousData,
  });

// id 가 없으면(창이 닫혀 있으면) 읽지 않는다
export const useAdminEstimate = (id: number | null) =>
  useQuery({
    queryKey: estimateKeys.adminDetail(id ?? 0),
    queryFn: () => EstimateApi.adminDetail(id ?? 0),
    enabled: id !== null,
    // 견적서 작성 화면은 열고 나서 받은 값을 기다리므로 캐시가 최신이어도 다시 조회한다.
    refetchOnMount: "always",
  });

// optionId 가 없으면 읽지 않는다
export const useReservations = (optionId: number | null) =>
  useQuery({
    queryKey: estimateKeys.reservations(optionId ?? 0),
    queryFn: () => EstimateApi.reservations(optionId ?? 0),
    enabled: optionId !== null,
  });

export const useRequestedCount = () =>
  useQuery({
    queryKey: estimateKeys.requestedCount(),
    queryFn: EstimateApi.requestedCount,
    select: (data) => data.count,
  });
