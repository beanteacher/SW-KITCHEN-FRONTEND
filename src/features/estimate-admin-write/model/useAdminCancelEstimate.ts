"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EstimateApi, estimateKeys } from "@/entities/estimate";

// 취소하면 견적서 화면 [취소] 탭으로 간다. 목록·개수를 다시 읽는다
export const useAdminCancelEstimate = (id: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => EstimateApi.adminCancel(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: estimateKeys.admin() }),
  });
};
