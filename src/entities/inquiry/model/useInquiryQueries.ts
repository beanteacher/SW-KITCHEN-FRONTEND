"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { InquiryApi } from "../api/inquiryApi";
import type { InquiryDto } from "./dto/inquiryDto";

export const inquiryKeys = {
  all: ["inquiry"] as const,
  myList: (params: InquiryDto.PageParams) => [...inquiryKeys.all, "my-list", params] as const,
  myDetail: (id: number) => [...inquiryKeys.all, "my-detail", id] as const,
  // 답변한 뒤 목록·대기 수·상세를 함께 다시 읽는다
  admin: () => [...inquiryKeys.all, "admin"] as const,
  adminList: (params: InquiryDto.AdminSearchParams) =>
    [...inquiryKeys.admin(), "list", params] as const,
  adminDetail: (id: number) => [...inquiryKeys.admin(), "detail", id] as const,
  waitingCount: () => [...inquiryKeys.admin(), "waiting-count"] as const,
  disputeList: (page: number) => [...inquiryKeys.all, "dispute-list", page] as const,
  disputeDetail: (id: number) => [...inquiryKeys.all, "dispute-detail", id] as const,
};

// 페이지를 넘기는 동안 이전 목록을 그대로 둔다
export const useMyInquiries = (params: InquiryDto.PageParams) =>
  useQuery({
    queryKey: inquiryKeys.myList(params),
    queryFn: () => InquiryApi.myList(params),
    placeholderData: keepPreviousData,
  });

export const useMyInquiry = (id: number) =>
  useQuery({ queryKey: inquiryKeys.myDetail(id), queryFn: () => InquiryApi.myDetail(id) });

export const useAdminInquiries = (params: InquiryDto.AdminSearchParams) =>
  useQuery({
    queryKey: inquiryKeys.adminList(params),
    queryFn: () => InquiryApi.adminList(params),
    placeholderData: keepPreviousData,
  });

// 다른 직원이 답했을 수 있어 열 때마다 새로 읽는다
export const useAdminInquiry = (id: number) =>
  useQuery({
    queryKey: inquiryKeys.adminDetail(id),
    queryFn: () => InquiryApi.adminDetail(id),
    gcTime: 0,
    staleTime: 0,
  });

export const useWaitingInquiryCount = () =>
  useQuery({
    queryKey: inquiryKeys.waitingCount(),
    queryFn: InquiryApi.waitingCount,
    select: (data) => data.count,
  });

export const useDisputeRecords = (page: number) =>
  useQuery({
    queryKey: inquiryKeys.disputeList(page),
    queryFn: () => InquiryApi.disputeList(page),
    placeholderData: keepPreviousData,
  });

export const useDisputeRecord = (id: number) =>
  useQuery({
    queryKey: inquiryKeys.disputeDetail(id),
    queryFn: () => InquiryApi.disputeDetail(id),
    gcTime: 0,
    staleTime: 0,
  });
