"use client";

import { type ReactNode, useState } from "react";
import { cn, formatPhone } from "@/shared/lib";
import {
  BUSINESS_TYPE_LABEL,
  GAS_TYPE_LABEL,
  POWER_TYPE_LABEL,
  STORE_STATE_LABEL,
} from "../config/estimateLabel";
import { formatArea, formatFloor, isPdf } from "../lib/formatSheet";
import type { EstimateDto } from "../model/dto/estimateDto";

interface Props {
  estimateId: number;
  customerName: string;
  // 맡기 전에는 비어 있다
  customerPhone: string | null;
  sheet: EstimateDto.Sheet;
}

// 백오피스 요청서 (읽기만). 견적 요청 모달과 견적서 작성 화면 위가 같이 쓴다
// 네 묶음을 가로로 나란히, 아래 왼쪽 요구사항 · 오른쪽 첨부
export default function RequestSheet({ estimateId, customerName, customerPhone, sheet }: Props) {
  const empty = <span className="text-admin-sub">-</span>;
  const columns: [string, [string, ReactNode][]][] = [
    [
      "고객",
      [
        ["고객", customerName],
        [
          "휴대폰",
          customerPhone ? (
            formatPhone(customerPhone)
          ) : (
            <span className="text-admin-sub">담당 후 확인 가능</span>
          ),
        ],
        ["연락 시간", sheet.contactTime ?? empty],
      ],
    ],
    [
      "가게",
      [
        ["가게 이름", sheet.storeName ?? <span className="text-admin-sub">가게 이름 없음</span>],
        ["업종", BUSINESS_TYPE_LABEL[sheet.businessType]],
        ["가게 상태", STORE_STATE_LABEL[sheet.storeState]],
        ["오픈 예정", sheet.openDate ?? empty],
        ["주요 메뉴", sheet.mainMenu ?? empty],
      ],
    ],
    [
      "설치 장소",
      [
        ["주소", `(${sheet.zipCode}) ${sheet.address}, ${sheet.addressDetail}`],
        ["층", formatFloor(sheet.floor)],
        ["엘리베이터", sheet.hasElevator ? "있음" : "없음"],
        [
          "철거",
          sheet.needsDemolition === null ? empty : sheet.needsDemolition ? "필요" : "필요 없음",
        ],
      ],
    ],
    [
      "주방",
      [
        ["매장 평수", formatArea(sheet.storeArea)],
        ["주방 평수", formatArea(sheet.kitchenArea)],
        ["가스", GAS_TYPE_LABEL[sheet.gasType]],
        ["전기", sheet.powerType ? POWER_TYPE_LABEL[sheet.powerType] : empty],
      ],
    ],
  ];

  return (
    <div className="border border-t-2 border-admin-line border-t-ink bg-white">
      <div className="grid grid-cols-4">
        {columns.map(([title, rows]) => (
          <div key={title} className="border-r border-[#eceef0] last:border-r-0">
            <SheetTitle>{title}</SheetTitle>
            <dl className="grid grid-cols-[80px_1fr] gap-x-2.5 gap-y-[7px] px-3.5 pt-2.5 pb-3.5 leading-[18px]">
              {rows.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-[#8a929b]">{label}</dt>
                  <dd className="wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-[1fr_460px] border-t border-[#eceef0]">
        <div className="border-r border-[#eceef0]">
          <SheetTitle>요구사항</SheetTitle>
          <p className="px-3.5 pt-2.5 pb-3.5 text-sm leading-[22px] whitespace-pre-wrap">
            {sheet.requirement}
          </p>
        </div>
        <div>
          <SheetTitle>첨부 {sheet.files.length}개</SheetTitle>
          <FileViewer estimateId={estimateId} files={sheet.files} />
        </div>
      </div>
    </div>
  );
}

function SheetTitle({ children }: { children: ReactNode }) {
  return <h3 className="px-3.5 pt-3 pb-0.5 text-sm font-bold text-[#1a56c4]">{children}</h3>;
}

interface ViewerProps {
  estimateId: number;
  files: EstimateDto.File[];
}

// 썸네일을 따로 만들지 않아 원본을 줄여 보인다. 화면 안 미리보기는 열람 기록에서 빠지는 주소를,
// 원본을 새 탭에서 열 때는 기록이 남는 주소를 쓴다
function FileViewer({ estimateId, files }: ViewerProps) {
  const pictures = files.filter((file) => !isPdf(file.originalName));
  const [currentId, setCurrentId] = useState(pictures[0]?.id ?? null);
  const fileUrl = (fileId: number) => `/api/v1/admin/estimate/${estimateId}/file/${fileId}`;
  const current = pictures.find((file) => file.id === currentId) ?? pictures[0];

  if (files.length === 0)
    return <p className="px-3.5 pt-2.5 pb-3.5 text-admin-sub">첨부한 파일이 없습니다.</p>;

  return (
    <div className="px-3.5 pt-2.5 pb-3.5 text-xs">
      {current && (
        <a
          href={fileUrl(current.id)}
          target="_blank"
          rel="noreferrer"
          title="원본 열기 (새 탭)"
          className="block"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${fileUrl(current.id)}/preview`}
            alt={current.originalName}
            className="h-[300px] w-full border border-admin-line bg-[#f4f5f6] object-contain hover:border-ink"
          />
        </a>
      )}
      <ul className="mt-2 flex flex-wrap gap-2">
        {files.map((file) => {
          const pdf = isPdf(file.originalName);
          const label = (
            <span className="mt-[3px] block w-[88px] truncate text-[#333]">
              {file.originalName}
            </span>
          );
          return (
            <li key={file.id}>
              {pdf ? (
                <a
                  href={fileUrl(file.id)}
                  target="_blank"
                  rel="noreferrer"
                  title="원본 열기 (새 탭)"
                  className="group block"
                >
                  <span className="grid h-[66px] w-[88px] place-items-center border border-admin-line bg-white text-[11px] font-bold text-[#c62f35] group-hover:border-ink">
                    PDF
                  </span>
                  {label}
                </a>
              ) : (
                <button
                  type="button"
                  aria-current={file.id === current?.id ? "true" : undefined}
                  onClick={() => setCurrentId(file.id)}
                  className="group block text-left"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`${fileUrl(file.id)}/preview`}
                    alt=""
                    className={cn(
                      "h-[66px] w-[88px] border bg-[#f4f5f6] object-cover group-hover:border-ink",
                      file.id === current?.id ? "border-2 border-ink" : "border-admin-line",
                    )}
                  />
                  {label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
