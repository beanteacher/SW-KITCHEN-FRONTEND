"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { OrderApi, type OrderDto, orderKeys } from "@/entities/order";

// 주문 상세의 상태 바꾸기. 받은 상세로 화면을 바로 바꾸고, 목록·개수(메뉴·탭)를 다시 읽는다
export function useOrderActions(id: number) {
  const queryClient = useQueryClient();
  const options = {
    onSuccess: (detail: OrderDto.AdminDetail) =>
      queryClient.setQueryData(orderKeys.adminDetail(id), detail),
    onSettled: () => queryClient.invalidateQueries({ queryKey: orderKeys.admin() }),
  };
  return {
    ready: useMutation({
      mutationFn: (form: OrderDto.ReadyForm) => OrderApi.ready(id, form),
      ...options,
    }),
    tracking: useMutation({
      mutationFn: (form: OrderDto.TrackingForm) => OrderApi.tracking(id, form),
      ...options,
    }),
    deliver: useMutation({
      mutationFn: (version: number) => OrderApi.deliver(id, version),
      ...options,
    }),
    cancel: useMutation({
      mutationFn: (form: OrderDto.StaffCancelForm) => OrderApi.staffCancel(id, form),
      ...options,
    }),
  };
}

export type OrderActions = ReturnType<typeof useOrderActions>;
