"use client";

import { REGIONS, sigunguListOf } from "@/shared/config";
import { AdminSelect } from "@/shared/ui/admin";

const SIDO_OPTIONS = [
  { value: "", label: "시·도 전체" },
  ...REGIONS.map(({ sido }) => ({ value: sido, label: sido })),
];

interface Props {
  sido: string;
  sigungu: string;
  onChange: (region: { sido: string; sigungu: string }) => void;
}

// 시·도 → 시·군·구. 시·도를 고르기 전(과 시·군·구가 없는 세종)에는 시·군·구가 잠긴다
export default function RegionSelects({ sido, sigungu, onChange }: Props) {
  const sigunguList = sido ? (sigunguListOf(sido) ?? []) : [];
  const sigunguOptions = [
    { value: "", label: "시·군·구 전체" },
    ...sigunguList.map((name) => ({ value: name, label: name })),
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <AdminSelect
        aria-label="시·도"
        className="w-[130px]"
        options={SIDO_OPTIONS}
        value={sido}
        // 시·도를 바꾸면 시·군·구는 처음으로
        onChange={(next) => next !== sido && onChange({ sido: next, sigungu: "" })}
      />
      <AdminSelect
        aria-label="시·군·구"
        className="w-[150px]"
        options={sigunguOptions}
        value={sigungu}
        disabled={sigunguList.length === 0}
        onChange={(next) => onChange({ sido, sigungu: next })}
      />
      <span className="text-xs text-admin-muted">시·도를 고르면 시·군·구를 고를 수 있습니다</span>
    </div>
  );
}
