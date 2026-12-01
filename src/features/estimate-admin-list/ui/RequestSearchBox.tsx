"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { AdminButton, AdminInput, AdminTable } from "@/shared/ui/admin";
import RegionSelects from "./RegionSelects";

interface Region {
  sido: string;
  sigungu: string;
}

interface Props {
  keyword: string;
  sido: string;
  sigungu: string;
  onSearch: (filters: Region & { keyword: string }) => void;
  onReset: () => void;
  // 지역 아래에 더 붙는 조건 줄 (전체 견적의 상태·담당자·요청 기간). 값은 부모가 들고 있다
  extraRows?: ReactNode;
}

export const TH =
  "w-[140px] border-b border-admin-head-line bg-admin-fill px-4 py-2 font-semibold text-admin-text";
export const TD = "border-b border-admin-head-line px-3 py-2";

// 검색 조건 표. [검색]을 눌러야 목록이 바뀐다. 초기화·뒤로 가기로 주소가 바뀌면 부모가 key 로 다시 그려 칸을 주소 값으로 채운다
export default function RequestSearchBox({
  keyword,
  sido,
  sigungu,
  onSearch,
  onReset,
  extraRows,
}: Props) {
  const [region, setRegion] = useState<Region>({ sido, sigungu });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch({
      keyword: String(new FormData(event.currentTarget).get("keyword") ?? ""),
      ...region,
    });
  };

  return (
    <form role="search" aria-label="견적 검색" noValidate onSubmit={handleSubmit}>
      <AdminTable>
        <table className="w-full border-collapse text-[13px] [&_tr:last-child>*]:border-b-0">
          <tbody>
            <tr>
              <th scope="row" className={TH}>
                검색어
              </th>
              <td className={TD}>
                <AdminInput
                  name="keyword"
                  defaultValue={keyword}
                  maxLength={20}
                  placeholder="고객 이름, 가게 이름"
                  aria-label="검색어"
                  className="max-w-[420px]"
                />
              </td>
            </tr>
            <tr>
              <th scope="row" className={TH}>
                지역
              </th>
              <td className={TD}>
                <RegionSelects sido={region.sido} sigungu={region.sigungu} onChange={setRegion} />
              </td>
            </tr>
            {extraRows}
          </tbody>
        </table>
      </AdminTable>
      <div className="mt-3.5 mb-6 flex justify-center gap-1.5">
        <AdminButton type="submit" className="h-9 min-w-[90px]">
          검색
        </AdminButton>
        <AdminButton variant="outline" className="h-9 min-w-[90px]" onClick={onReset}>
          초기화
        </AdminButton>
      </div>
    </form>
  );
}
