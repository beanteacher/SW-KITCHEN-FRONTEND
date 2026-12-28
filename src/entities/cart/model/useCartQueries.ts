"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CartApi } from "../api/cartApi";
import type { CartDto } from "./dto/cartDto";

export const cartKeys = {
  all: ["cart"] as const,
};

export const useCart = (enabled = true) =>
  useQuery({ queryKey: cartKeys.all, queryFn: CartApi.get, retry: false, enabled });

// 바꾸는 요청은 모두 바뀐 장바구니를 돌려주므로 그것으로 바꿔 둔다
export const useSetCart = () => {
  const queryClient = useQueryClient();
  return (cart: CartDto.Cart) => {
    void queryClient.cancelQueries({ queryKey: cartKeys.all });
    queryClient.setQueryData(cartKeys.all, cart);
  };
};

export const useAddToCart = () => useMutation({ mutationFn: CartApi.add, onSuccess: useSetCart() });

export const useChangeCartQty = () =>
  useMutation({
    mutationFn: ({ productOptionId, quantity }: { productOptionId: number; quantity: number }) =>
      CartApi.changeQty(productOptionId, quantity),
    onSuccess: useSetCart(),
  });

export const useRemoveFromCart = () =>
  useMutation({ mutationFn: CartApi.remove, onSuccess: useSetCart() });
