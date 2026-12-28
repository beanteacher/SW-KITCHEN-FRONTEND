import { apiRequest } from "@/shared/api";
import type { CartDto } from "../model/dto/cartDto";

export * as CartApi from "./cartApi";

const BASE_URL = "cart";

// 비회원은 guest_cart 쿠키의 장바구니. 담당자·관리자는 403 CART_STAFF_NOT_ALLOWED
export const get = () => apiRequest<CartDto.Cart>(BASE_URL);

// 이미 담긴 옵션이면 수량을 더한다. 살 수 있는 수량을 넘으면 409 CART_QTY_EXCEEDED (담지 않음)
export const add = (data: CartDto.AddForm) =>
  apiRequest<CartDto.Cart>(`${BASE_URL}/item`, { method: "post", json: data });

export const changeQty = (productOptionId: number, quantity: number) =>
  apiRequest<CartDto.Cart>(`${BASE_URL}/item/${productOptionId}`, {
    method: "patch",
    json: { quantity },
  });

export const remove = (optionIds: number[]) =>
  apiRequest<CartDto.Cart>(`${BASE_URL}/item`, {
    method: "delete",
    searchParams: optionIds.map((id) => ["optionIds", String(id)]),
  });
