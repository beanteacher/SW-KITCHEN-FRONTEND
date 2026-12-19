"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  DeliveryAddressApi,
  deliveryAddressKeys,
  type DeliveryAddressDto,
} from "@/entities/delivery-address";

// 바꾸는 요청은 모두 바뀐 목록을 돌려주므로 다시 읽지 않고 그 목록으로 바꿔 둔다
const useSetList = () => {
  const queryClient = useQueryClient();
  return (list: DeliveryAddressDto.Summary[]) =>
    queryClient.setQueryData(deliveryAddressKeys.list(), list);
};

export const useCreateDeliveryAddress = () =>
  useMutation({ mutationFn: DeliveryAddressApi.create, onSuccess: useSetList() });

export const useUpdateDeliveryAddress = () =>
  useMutation({
    mutationFn: ({ id, data }: { id: number; data: DeliveryAddressDto.UpdateForm }) =>
      DeliveryAddressApi.update(id, data),
    onSuccess: useSetList(),
  });

export const useMakeDefaultDeliveryAddress = () =>
  useMutation({ mutationFn: DeliveryAddressApi.makeDefault, onSuccess: useSetList() });

export const useRemoveDeliveryAddress = () =>
  useMutation({ mutationFn: DeliveryAddressApi.remove, onSuccess: useSetList() });
