import type { ReactNode } from "react";
import { BUSINESS_TYPE_LABEL, POWER_TYPE_LABEL, STORE_STATE_LABEL } from "../config/estimateLabel";
import { formatArea, formatFloor } from "../lib/formatSheet";
import type { EstimateDto } from "../model/dto/estimateDto";

// 고객이 고른 말 그대로 보인다 (가스는 요청 폼의 버튼 글자)
const GAS_LABEL: Record<EstimateDto.GasType, string> = {
  LNG: "LNG (도시가스)",
  LPG: "LPG",
  UNKNOWN: "미확인",
};

interface Props {
  estimateId: number;
  sheet: EstimateDto.Sheet;
}

// 고객 견적 상세의 요청서: 입력 폼과 같은 네 묶음을 한 줄에 한 항목씩 (보낸 일시는 진행 단계에 있다).
// 좁은 화면에서는 묶음마다 상자로 나눈다
export default function CustomerRequestView({ estimateId, sheet }: Props) {
  const fileLinks = sheet.files.map((file, index) => (
    <span key={file.id}>
      {index > 0 && " · "}
      <a
        href={`/api/v1/estimate/${estimateId}/file/${file.id}`}
        target="_blank"
        rel="noreferrer"
        className="underline"
      >
        {file.originalName}
      </a>
    </span>
  ));
  const groups: [string, [string, ReactNode][]][] = [
    [
      "가게 정보",
      [
        ["업종", BUSINESS_TYPE_LABEL[sheet.businessType]],
        ["가게 상태", STORE_STATE_LABEL[sheet.storeState]],
        ["가게 이름", sheet.storeName],
        ["오픈 예정일", sheet.openDate],
        ["주요 메뉴", sheet.mainMenu],
      ],
    ],
    [
      "설치 장소",
      [
        ["주소", `(${sheet.zipCode}) ${sheet.address}, ${sheet.addressDetail}`],
        ["층", formatFloor(sheet.floor)],
        ["엘리베이터", sheet.hasElevator ? "있음" : "없음"],
        ["철거", sheet.needsDemolition ? "기존 설비 철거 필요" : null],
      ],
    ],
    [
      "주방",
      [
        ["매장 평수", formatArea(sheet.storeArea)],
        ["주방 평수", formatArea(sheet.kitchenArea)],
        ["가스", GAS_LABEL[sheet.gasType]],
        ["전기", sheet.powerType && POWER_TYPE_LABEL[sheet.powerType]],
      ],
    ],
    [
      "요구사항",
      [
        [
          "요구사항",
          <span key="requirement" className="whitespace-pre-wrap">
            {sheet.requirement}
          </span>,
        ],
        ["사진·도면", fileLinks.length > 0 ? fileLinks : null],
        ["연락 가능한 시간", sheet.contactTime],
      ],
    ],
  ];

  return (
    <div className="border-t-2 border-t-black max-sm:grid max-sm:gap-3 max-sm:border-t-0">
      {groups.map(([title, rows]) => (
        <div
          key={title}
          className="grid grid-cols-1 border-b border-[#ebebeb] px-1 py-4 max-sm:gap-3 max-sm:rounded-md max-sm:border max-sm:border-[#e5e5e5] max-sm:p-4 sm:grid-cols-[120px_1fr]"
        >
          <h4 className="text-sm font-bold text-black max-sm:border-b max-sm:border-[#f0f0f0] max-sm:pb-2.5 max-sm:text-[15px]">
            {title}
          </h4>
          <dl className="grid gap-2">
            {/* 고객이 비워 둔 칸은 줄째 뺀다 */}
            {rows
              .filter(([, value]) => value !== null && value !== undefined && value !== "")
              .map(([label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-[96px_1fr] gap-2 text-sm leading-[1.6] sm:grid-cols-[120px_1fr] sm:gap-0"
                >
                  <dt className="text-[#8a8a8a]">{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
