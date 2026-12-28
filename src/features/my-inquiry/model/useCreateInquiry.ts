"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InquiryApi, inquiryKeys } from "@/entities/inquiry";

export function useCreateInquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: InquiryApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: inquiryKeys.all }),
  });
}
