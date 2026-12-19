import type { OrderDto } from "../model/dto/orderDto";

export interface RefundAccountErrors {
  bankCode?: string;
  accountNo?: string;
  holder?: string;
}

// 환불 계좌 칸 검사. 문구는 서버 검사 문구와 같다 (취소 창·반품 신청 같이 씀)
export function checkRefundAccount({ bankCode, accountNo, holder }: OrderDto.RefundAccount) {
  const errors: RefundAccountErrors = {};
  if (!bankCode) errors.bankCode = "은행을 골라 주세요.";
  if (!accountNo) errors.accountNo = "계좌 번호를 입력해 주세요.";
  else if (!/^\d{1,20}$/.test(accountNo))
    errors.accountNo = "계좌 번호는 숫자만 20자까지 입력해 주세요.";
  if (!holder.trim()) errors.holder = "예금주를 입력해 주세요.";
  else if (holder.trim().length > 20) errors.holder = "예금주는 20자 이하입니다.";
  return errors;
}

// 서버가 돌려준 refundAccount.* 칸 오류를 같은 모양으로
export function refundAccountServerErrors(fieldErrors: { field: string; message: string }[]) {
  const errors: RefundAccountErrors = {};
  for (const { field, message } of fieldErrors) {
    const key = /^refundAccount\.(bankCode|accountNo|holder)$/.exec(field)?.[1] as
      keyof RefundAccountErrors | undefined;
    if (key) errors[key] = message;
  }
  return errors;
}
