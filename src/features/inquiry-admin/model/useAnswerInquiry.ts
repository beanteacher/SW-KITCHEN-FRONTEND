"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InquiryApi, inquiryKeys } from "@/entities/inquiry";

// 답변하면(다른 직원이 먼저 답해 실패해도) 상세·목록·대기 수를 다시 읽는다
export function useAnswerInquiry(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (answer: string) => InquiryApi.answer(id, answer),
    onSettled: () => queryClient.invalidateQueries({ queryKey: inquiryKeys.admin() }),
  });
}
