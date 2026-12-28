"use client";

import { type FormEvent, useState } from "react";
import { todayIso } from "@/shared/lib";
import { AdminButton, AdminDatePicker, AdminInput, AdminTable } from "@/shared/ui/admin";

interface Conditions {
  keyword: string;
  from: string;
  to: string;
}

interface Props extends Conditions {
  onSearch: (conditions: Conditions) => void;
  onReset: () => void;
}

const TH =
  "w-[140px] border-b border-admin-head-line bg-admin-fill px-4 py-2 font-semibold text-admin-text";
const TD = "border-b border-admin-head-line px-3 py-2";

// 검색 조건 표: 검색어 · 주문 기간. [검색]을 눌러야 목록이 바뀐다. 주소가 바뀌면 부모가 key 로 다시 그려 칸을 주소 값으로 채운다
export default function OrderSearchBox({ keyword, from, to, onSearch, onReset }: Props) {
  const [term, setTerm] = useState(keyword);
  const [range, setRange] = useState({ from, to });
  const today = todayIso();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch({ keyword: term, ...range });
  };

  return (
    <form role="search" aria-label="주문 검색" noValidate onSubmit={handleSubmit}>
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
                  placeholder="주문 번호, 고객 이름, 받는 사람"
                  aria-label="검색어"
                  className="max-w-[420px]"
                />
              </td>
            </tr>
            <tr>
              <th scope="row" className={TH}>
                주문 기간
              </th>
              <td className={TD}>
                <div className="flex items-center gap-1.5">
                  <AdminDatePicker
                    label="주문 기간 시작"
                    value={range.from}
                    max={range.to || today}
                    onChange={(value) => setRange({ ...range, from: value })}
                  />
                  ~
                  <AdminDatePicker
                    label="주문 기간 끝"
                    value={range.to}
                    min={range.from || undefined}
                    max={today}
                    onChange={(value) => setRange({ ...range, to: value })}
                  />
                </div>
              </td>
            </tr>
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
            setRange({ from: "", to: "" });
            onReset();
          }}
        >
          초기화
        </AdminButton>
      </div>
    </form>
  );
}
