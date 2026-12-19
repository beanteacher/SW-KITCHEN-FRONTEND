export * as DeliveryAddressDto from "./deliveryAddressDto";

// 내 배송지 한 줄. 받는 사람 번호는 서버가 풀어서 준다
export interface Summary {
  id: number;
  label: string;
  recipientName: string;
  recipientPhone: string;
  zipCode: string;
  address: string;
  addressDetail: string;
  isDefault: boolean;
}

export interface UpdateForm {
  label: string;
  recipientName: string;
  recipientPhone: string;
  zipCode: string;
  address: string;
  addressDetail: string;
}

// 처음 저장하는 배송지는 isDefault 와 상관없이 기본이 된다
export interface CreateForm extends UpdateForm {
  isDefault: boolean;
}
