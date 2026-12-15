import { apiRequest } from "@/shared/api";
import type { DeliveryAddressDto } from "../model/dto/deliveryAddressDto";

export * as DeliveryAddressApi from "./deliveryAddressApi";

const BASE_URL = "member/me/delivery-address";

// 기본 배송지가 맨 앞, 나머지는 저장한 순서. 바꾸는 요청도 모두 바뀐 목록을 돌려준다
type List = DeliveryAddressDto.Summary[];

export const list = () => apiRequest<List>(BASE_URL);

// 이미 20개면 409 ADDRESS_LIMIT_EXCEEDED
export const create = (data: DeliveryAddressDto.CreateForm) =>
  apiRequest<List>(BASE_URL, { method: "post", json: data });

export const update = (id: number, data: DeliveryAddressDto.UpdateForm) =>
  apiRequest<List>(`${BASE_URL}/${id}`, { method: "put", json: data });

export const makeDefault = (id: number) =>
  apiRequest<List>(`${BASE_URL}/${id}/default`, { method: "post" });

export const remove = (id: number) => apiRequest<List>(`${BASE_URL}/${id}`, { method: "delete" });
