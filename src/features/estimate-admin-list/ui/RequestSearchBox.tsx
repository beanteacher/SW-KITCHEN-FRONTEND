"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { AdminButton, AdminInput, AdminTable } from "@/shared/ui/admin";
import RegionSelects from "./RegionSelects";

interface Region {
  sido: string;
  sigungu: string;
}

interface Props {
  filterKey?: string;
  keyword: string;
  sido: string;
  sigungu: string;
  onSearch: (filters: Region & { keyword: string }) => void;
  onReset: () => void;
  // 지역 아래에 더 붙는 조건 줄 (견적의 상태·담당자·요청 기간). 값은 부모가 들고 있다
  extraRows?: (base: Region & { keyword: string }) => ReactNode;
}

export const TH =
  "w-[140px] border-b border-admin-head-line bg-admin-fill px-4 py-2 font-semibold text-admin-text";
export const TD = "border-b border-admin-head-line px-3 py-2";

export default function RequestSearchBox({
  filterKey,
  keyword,
  sido,
  sigungu,
  onSearch,
  onReset,
  extraRows,
}: Props) {
  const [region, setRegion] = useState<Region>({ sido, sigungu });

  const [term, setTerm] = useState(keyword);
  const [previousKey, setPreviousKey] = useState(filterKey);
  if (previousKey !== filterKey) {
    setPreviousKey(filterKey);
    setTerm(keyword);
    setRegion({ sido, sigungu });
  }
  const base = { keyword: term, ...region };
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(base);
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
                  value={term}
                  onChange={(event) => setTerm(event.target.value)}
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
            {extraRows?.(base)}
          </tbody>
        </table>
      </AdminTable>
      <div className="mt-3.5 mb-6 flex justify-center gap-1.5">
        <AdminButton type="submit" className="h-9 min-w-[90px]">
          검색
        </AdminButton>
        <AdminButton
          variant="outline"
          className="h-9 min-w-[90px]"
          onClick={() => {
            setTerm("");
            setRegion({ sido: "", sigungu: "" });
            onReset();
          }}
        >
          초기화
        </AdminButton>
      </div>
    </form>
  );
}
