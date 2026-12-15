import { BANKS, type OrderDto } from "@/entities/order";
import { cn } from "@/shared/lib";
import { StoreFieldMessage, storeFormInputClass } from "@/shared/ui";
import type { RefundAccountErrors } from "../lib/refundAccount";

interface Props {
  value: OrderDto.RefundAccount;
  onChange: (value: OrderDto.RefundAccount) => void;
  errors?: RefundAccountErrors;
}

// 환불 계좌: 첫 줄 은행, 둘째 줄 계좌 번호 + 예금주 (휴대폰에서도 둘째 줄은 한 줄)
export default function RefundAccountFields({ value, onChange, errors = {} }: Props) {
  const set = (patch: Partial<OrderDto.RefundAccount>) => onChange({ ...value, ...patch });
  const accountError = errors.accountNo ?? errors.holder;

  return (
    <div>
      <select
        aria-label="은행"
        value={value.bankCode}
        onChange={(event) => set({ bankCode: event.target.value })}
        className={cn(
          storeFormInputClass(Boolean(errors.bankCode), "w-[180px]"),
          "bg-white",
          !value.bankCode && "text-[#8a8a8a]",
        )}
      >
        <option value="">은행 선택</option>
        {BANKS.map((bank) => (
          <option key={bank.code} value={bank.code}>
            {bank.name}
          </option>
        ))}
      </select>
      {errors.bankCode && <StoreFieldMessage>{errors.bankCode}</StoreFieldMessage>}
      <div className="mt-2 flex gap-2">
        <input
          aria-label="계좌 번호"
          inputMode="numeric"
          maxLength={20}
          placeholder="계좌 번호 (숫자만)"
          value={value.accountNo}
          onChange={(event) => set({ accountNo: event.target.value.replace(/\D/g, "") })}
          className={cn(
            storeFormInputClass(Boolean(errors.accountNo)),
            "max-w-[260px] min-w-0 flex-1",
          )}
        />
        <input
          aria-label="예금주"
          maxLength={20}
          placeholder="예금주"
          value={value.holder}
          onChange={(event) => set({ holder: event.target.value })}
          className={storeFormInputClass(Boolean(errors.holder), "w-[120px] flex-none")}
        />
      </div>
      {accountError && <StoreFieldMessage>{accountError}</StoreFieldMessage>}
    </div>
  );
}
