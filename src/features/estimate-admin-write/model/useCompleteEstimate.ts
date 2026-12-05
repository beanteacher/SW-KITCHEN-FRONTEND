"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { EstimateApi, type EstimateDto, estimateKeys } from "@/entities/estimate";
import { toast } from "@/shared/lib";

// 완료하면 화면은 그대로 두고 받은 견적서로 상세를 바꾼다. 목록(견적일·수정일·합계)도 다시 읽는다
// 상세가 바뀌면 화면이 새 값으로 다시 그려져 누른 곳의 콜백이 불리지 않으므로, 알림은 여기서 띄운다
export const useCompleteEstimate = (id: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: EstimateDto.CompleteBody) => EstimateApi.complete(id, body),
    onSuccess: (detail) => {
      queryClient.setQueryData(estimateKeys.adminDetail(id), detail);
      // 처음 완료하면 수정일이 비어 있다
      toast(detail.estimate?.revisedAt ? "견적을 다시 완료했습니다." : "견적을 완료했습니다.");
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: estimateKeys.admin() }),
  });
};
