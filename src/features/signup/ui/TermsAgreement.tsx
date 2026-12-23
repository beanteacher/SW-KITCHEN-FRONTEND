"use client";

import { useState } from "react";
import { CURRENT_POLICY, type PolicyDocument } from "@/entities/policy";
import type { SignupDto } from "../model/dto/signupDto";
import PolicyDialog from "./PolicyDialog";

const ITEMS: {
  key: keyof SignupDto.Agreements;
  label: string;
  policy: PolicyDocument;
}[] = [
  { key: "terms", label: "이용약관 동의 (필수)", policy: CURRENT_POLICY.terms },
  { key: "privacy", label: "개인정보 수집·이용 동의 (필수)", policy: CURRENT_POLICY.collect },
  { key: "marketing", label: "마케팅 정보 수신 동의 (선택)", policy: CURRENT_POLICY.marketing },
];

interface Props {
  value: SignupDto.Agreements;
  onChange: (value: SignupDto.Agreements) => void;
}

const CHECK_CLASS = "size-4 accent-black";

// 약관 동의 (무신사 가입 실측: 줄 34px 13px #666, 체크 16px, [자세히] 밑줄)
export default function TermsAgreement({ value, onChange }: Props) {
  const [detail, setDetail] = useState<PolicyDocument | null>(null);
  const all = ITEMS.every((item) => value[item.key]);

  return (
    <div>
      <h3 className="mb-3.5 text-sm font-medium">약관 동의</h3>
      <label className="mb-1.5 flex min-h-[34px] cursor-pointer items-center gap-2 border-b border-[#f1f1f1] pb-1.5 text-[13px] font-medium">
        <input
          type="checkbox"
          className={CHECK_CLASS}
          checked={all}
          onChange={(event) =>
            onChange({
              terms: event.target.checked,
              privacy: event.target.checked,
              marketing: event.target.checked,
            })
          }
        />
        약관 전체 동의하기 (선택 동의 포함)
      </label>
      {ITEMS.map((item) => (
        <div
          key={item.key}
          className="flex min-h-[34px] items-center gap-2 pl-6 text-[13px] text-[#666]"
        >
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className={CHECK_CLASS}
              checked={value[item.key]}
              onChange={(event) => onChange({ ...value, [item.key]: event.target.checked })}
            />
            {item.label}
          </label>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={`${item.policy.name} 자세히`}
            className="ml-auto underline"
            onClick={(event) => {
              // Safari 는 누른 버튼에 초점을 주지 않는다. 창을 닫을 때 여기로 돌아오게 먼저 둔다
              event.currentTarget.focus();
              setDetail(item.policy);
            }}
          >
            자세히
          </button>
        </div>
      ))}
      <ul className="mt-5 list-disc border-t border-[#f1f1f1] pt-4 pl-3.5 text-[13px] leading-5 text-[#666]">
        <li>선택 항목에 동의하지 않아도 가입할 수 있습니다.</li>
        <li>만 14세 미만은 가입할 수 없습니다.</li>
      </ul>
      {detail && <PolicyDialog policy={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

export const REQUIRED_AGREED = (value: SignupDto.Agreements) => value.terms && value.privacy;
