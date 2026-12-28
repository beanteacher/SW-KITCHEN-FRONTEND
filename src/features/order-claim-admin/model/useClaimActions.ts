"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { OrderApi, orderKeys } from "@/entities/order";

// 승인·거절 뒤 목록·메뉴 개수·주문 상세를 다시 읽는다
export function useClaimActions(id: number) {
  const queryClient = useQueryClient();
  const onSettled = () => queryClient.invalidateQueries({ queryKey: orderKeys.admin() });
  return {
    receive: useMutation({
      mutationFn: (receivedOn: string) => OrderApi.receiveClaim(id, receivedOn),
      onSettled,
    }),
    approve: useMutation({ mutationFn: () => OrderApi.approveClaim(id), onSettled }),
    reject: useMutation({
      mutationFn: (reason: string) => OrderApi.rejectClaim(id, reason),
      onSettled,
    }),
  };
}
