"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { estimateKeys } from "@/entities/estimate";
import { EstimateRequestApi } from "../api/estimateRequestApi";

export const useUploadEstimateFile = () =>
  useMutation({ mutationFn: EstimateRequestApi.uploadFile });

// 보내거나 고치면 목록·상세를 다시 읽는다
export const useCreateEstimate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: EstimateRequestApi.create,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: estimateKeys.all }),
  });
};

export const useUpdateEstimate = (id: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Parameters<typeof EstimateRequestApi.update>[1]) =>
      EstimateRequestApi.update(id, data),
    onSettled: () => queryClient.invalidateQueries({ queryKey: estimateKeys.all }),
  });
};
