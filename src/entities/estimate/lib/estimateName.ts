// 견적을 부르는 이름: 가게 이름, 없으면 "{고객} 님"
export function estimateName(storeName: string | null, customerName: string) {
  return storeName?.trim() ? storeName : `${customerName} 님`;
}
