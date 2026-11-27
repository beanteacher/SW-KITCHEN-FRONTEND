"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EstimateApi, estimateKeys } from "@/entities/estimate";

// 맡든 못 맡든 목록·개수·상세를 다시 읽는다. 실패는 대개 그 사이 다른 담당자가 맡았거나 고객이 취소했기 때문이다
export const useAssignEstimate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: EstimateApi.assign,
    onSettled: () => queryClient.invalidateQueries({ queryKey: estimateKeys.admin() }),
  });
};
