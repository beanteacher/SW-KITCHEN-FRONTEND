"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { OrderApi } from "../api/orderApi";
import type { OrderDto } from "./dto/orderDto";

export const orderKeys = {
  all: ["order"] as const,
  myList: (page: number) => [...orderKeys.all, "my-list", page] as const,
  detail: (id: number) => [...orderKeys.all, "detail", id] as const,
  // 백오피스. 상태를 바꾸면 admin 으로 목록·개수·상세를 함께 다시 읽는다
  admin: () => [...orderKeys.all, "admin"] as const,
  adminList: (params: OrderDto.AdminSearchParams) =>
    [...orderKeys.admin(), "list", params] as const,
  adminDetail: (id: number) => [...orderKeys.admin(), "detail", id] as const,
  paidCount: () => [...orderKeys.admin(), "paid-count"] as const,
  refunds: (page: number) => [...orderKeys.admin(), "refunds", page] as const,
  refundCount: () => [...orderKeys.admin(), "refund-count"] as const,
  claimList: (status: OrderDto.ClaimStatus, page: number) =>
    [...orderKeys.admin(), "claims", status, page] as const,
  claimDetail: (id: number) => [...orderKeys.admin(), "claim", id] as const,
  claimCount: () => [...orderKeys.admin(), "claim-count"] as const,
};

export const useMyOrders = (page: number) =>
  useQuery({
    queryKey: orderKeys.myList(page),
    queryFn: () => OrderApi.myList({ page, size: 20 }),
    placeholderData: keepPreviousData,
    retry: false,
  });

export const useMyOrder = (id: number) =>
  useQuery({ queryKey: orderKeys.detail(id), queryFn: () => OrderApi.detail(id), retry: false });

export const useAdminOrders = (params: OrderDto.AdminSearchParams) =>
  useQuery({
    queryKey: orderKeys.adminList(params),
    queryFn: () => OrderApi.adminList(params),
    placeholderData: keepPreviousData,
  });

export const useAdminOrder = (id: number | null) =>
  useQuery({
    queryKey: orderKeys.adminDetail(id ?? 0),
    queryFn: () => OrderApi.adminDetail(id ?? 0),
    enabled: id !== null,
    retry: false,
  });

export const usePaidCount = () =>
  useQuery({
    queryKey: orderKeys.paidCount(),
    queryFn: OrderApi.paidCount,
    select: (data) => data.count,
  });

export const usePendingRefunds = (page: number) =>
  useQuery({
    queryKey: orderKeys.refunds(page),
    queryFn: () => OrderApi.pendingRefunds({ page, size: 20 }),
    placeholderData: keepPreviousData,
  });

export const usePendingRefundCount = () =>
  useQuery({
    queryKey: orderKeys.refundCount(),
    queryFn: OrderApi.pendingRefundCount,
    select: (data) => data.count,
  });

export const useAdminClaims = (status: OrderDto.ClaimStatus, page: number) =>
  useQuery({
    queryKey: orderKeys.claimList(status, page),
    queryFn: () => OrderApi.claimList({ status, page, size: 20 }),
    placeholderData: keepPreviousData,
  });

// id 가 없으면(모달이 닫혀 있으면) 읽지 않는다
export const useAdminClaim = (id: number | null) =>
  useQuery({
    queryKey: orderKeys.claimDetail(id ?? 0),
    queryFn: () => OrderApi.claimDetail(id ?? 0),
    enabled: id !== null,
    retry: false,
  });

export const useClaimRequestedCount = () =>
  useQuery({
    queryKey: orderKeys.claimCount(),
    queryFn: OrderApi.claimRequestedCount,
    select: (data) => data.count,
  });
