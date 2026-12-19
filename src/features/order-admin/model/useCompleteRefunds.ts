"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { OrderApi, orderKeys } from "@/entities/order";

// 환불 완료 뒤 목록·탭 개수·주문 상세를 다시 읽는다
export const useCompleteRefunds = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (refundIds: number[]) => OrderApi.completeRefunds(refundIds),
    onSettled: () => queryClient.invalidateQueries({ queryKey: orderKeys.admin() }),
  });
};
