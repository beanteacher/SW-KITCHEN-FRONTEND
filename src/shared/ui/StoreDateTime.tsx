import { formatStoreDate, formatStoreTime } from "@/shared/lib";

// 고객 화면 표의 일시: 위 날짜, 아래 작은 회색 시각
export default function StoreDateTime({ value }: { value: string }) {
  return (
    <span className="inline-flex flex-col leading-[1.35]">
      <b className="font-medium text-[#222]">{formatStoreDate(value)}</b>
      <small className="text-xs text-[#9a9a9a]">{formatStoreTime(value)}</small>
    </span>
  );
}
