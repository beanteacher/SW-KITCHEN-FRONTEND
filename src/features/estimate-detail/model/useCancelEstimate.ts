"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { estimateKeys } from "@/entities/estimate";
import { EstimateCancelApi } from "../api/estimateCancelApi";

// 취소하면 같은 화면이 취소 상태로 바뀌고, 목록도 다시 읽는다
export const useCancelEstimate = (id: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => EstimateCancelApi.cancel(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: estimateKeys.all }),
  });
};
