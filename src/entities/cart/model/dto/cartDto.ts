export * as CartDto from "./cartDto";

// 장바구니 한 줄. maxQty 는 지금 살 수 있는 수량(신제품 99), 0 이면 purchasable 이 false
export interface Item {
  productOptionId: number;
  productId: number;
  productName: string;
  manufacturer: string;
  salesType: "NEW" | "STOCK" | "USED";
  spec: string;
  imageUrl: string | null;
  listPrice: number;
  salePrice: number;
  quantity: number;
  maxQty: number;
  purchasable: boolean;
}

export interface Cart {
  items: Item[];
}

export interface AddForm {
  productOptionId: number;
  quantity: number;
}
