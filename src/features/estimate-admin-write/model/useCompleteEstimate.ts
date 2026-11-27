"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EstimateApi, type EstimateDto, estimateKeys } from "@/entities/estimate";

// 완료하면 화면은 그대로 두고 받은 견적서로 상세를 바꾼다. 목록(견적일·수정일·합계)도 다시 읽는다
export const useCompleteEstimate = (id: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: EstimateDto.CompleteBody) => EstimateApi.complete(id, body),
    onSuccess: (detail) => queryClient.setQueryData(estimateKeys.adminDetail(id), detail),
    onSettled: () => queryClient.invalidateQueries({ queryKey: estimateKeys.admin() }),
  });
};
