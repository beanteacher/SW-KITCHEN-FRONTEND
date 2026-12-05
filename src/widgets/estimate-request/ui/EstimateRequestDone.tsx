"use client";

import { Check } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMyEstimate } from "@/entities/estimate";
import { useMyInfo } from "@/features/my-page";
import { formatPhone } from "@/shared/lib";
import { storeButtonClass } from "@/shared/ui";

// 견적 요청 접수 완료: 된 일 + 다음에 일어날 일 + 다음 할 일. 가게 이름은 있을 때만
export default function EstimateRequestDone() {
  const id = Number(useSearchParams().get("id"));
  const { data: estimate } = useMyEstimate(id);
  const { data: me } = useMyInfo();
  const storeName = estimate?.request.storeName;
  const phone = me?.phone ? `(${formatPhone(me.phone)})` : "";

  return (
    <div className="mx-auto max-w-[560px] pt-20 text-center">
      <div className="mx-auto mb-[18px] grid size-14 place-items-center rounded-full bg-ink text-white">
        <Check className="size-7" aria-hidden />
      </div>
      <h1 className="mb-2.5 text-[22px] leading-[normal] font-bold">견적 요청이 접수되었습니다</h1>
      {storeName && <p className="mb-1.5 text-sm font-bold text-black">{storeName}</p>}
      <p className="mb-7 text-sm leading-[1.6] text-[#666]">
        담당자가 배정되면 회원 정보의 연락처{phone}로 연락드립니다.
        <br />
        담당자 배정 전까지 요청서를 수정할 수 있습니다.
      </p>
      <div className="mt-8 flex justify-center gap-2">
        <Link href="/product/new" className={storeButtonClass({ variant: "line" })}>
          쇼핑 계속하기
        </Link>
        <Link
          href={id ? `/support/estimate/${id}` : "/support/estimate"}
          className={storeButtonClass()}
        >
          견적 상세 보기
        </Link>
      </div>
    </div>
  );
}
