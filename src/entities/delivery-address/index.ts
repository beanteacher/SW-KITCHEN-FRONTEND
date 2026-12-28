export { DeliveryAddressApi } from "./api/deliveryAddressApi";
export type { DeliveryAddressDto } from "./model/dto/deliveryAddressDto";
export { deliveryAddressKeys, useDeliveryAddresses } from "./model/useDeliveryAddressQueries";

// 한 고객이 저장할 수 있는 배송지 수
export const MAX_DELIVERY_ADDRESSES = 20;
