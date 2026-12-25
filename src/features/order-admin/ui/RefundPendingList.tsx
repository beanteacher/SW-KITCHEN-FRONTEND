"use client";

import Link from "next/link";
import { type ReactNode, useState } from "react";
import { usePendingRefunds } from "@/entities/order";
import { toApiError } from "@/shared/api";
import { formatDate, formatDateTime, formatNumber, toast, useLastPageRedirect } from "@/shared/lib";
import { Dialog, Pagination } from "@/shared/ui";
import {
  AdminButton,
  AdminCheckbox,
  AdminEmptyRow,
  AdminErrorNotice,
  AdminTable,
  AdminTd,
  AdminTh,
} from "@/shared/ui/admin";
import { useCompleteRefunds } from "../model/useCompleteRefunds";

const COLUMN_COUNT = 10;

interface Props {
  page: number;
  pageHref: (page: number) => string;
}

// 복사하지 못하면(브라우저가 막음) 토스트가 뜨지 않는다
const copy = (text: string, done: string) =>
  navigator.clipboard.writeText(text).then(
    () => toast(done),
    () => undefined,
  );

// [환불 대기] 탭: 계좌 입금으로 낸 돈을 직원이 은행에서 이체할 목록. 이체한 줄을 골라 환불 완료한다
export default function RefundPendingList({ page, pageHref }: Props) {
  const { data, isPlaceholderData, isPending, isError, refetch } = usePendingRefunds(page);
  const complete = useCompleteRefunds();
  const [picked, setPicked] = useState<number[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const waitingForPage = useLastPageRedirect(page, data, isPlaceholderData, pageHref);

  const rows = data?.content ?? [];
  // 이 페이지에 없는 줄(다른 사람이 끝냈거나 페이지를 넘김)은 고른 것에서 뺀다
  const pickedHere = picked.filter((id) => rows.some((row) => row.id === id));
  const allPicked = rows.length > 0 && pickedHere.length === rows.length;

  const toggle = (id: number) =>
    setPicked(
      pickedHere.includes(id) ? pickedHere.filter((item) => item !== id) : [...pickedHere, id],
    );

  const handleComplete = () => {
    setError(null);
    complete.mutate(pickedHere, {
      onSuccess: (result) => {
        setConfirmOpen(false);
        setPicked([]);
        toast(`${result.completed}건을 환불 완료했습니다.`);
      },
      onError: (cause) => {
        setConfirmOpen(false);
        setError(toApiError(cause).message);
      },
    });
  };

  const renderRows = (): ReactNode => {
    if (isError) {
      return (
        <AdminEmptyRow colSpan={COLUMN_COUNT}>
          목록을 불러오지 못했습니다.{" "}
          <AdminButton variant="outline" size="compact" onClick={() => refetch()}>
            다시 시도
          </AdminButton>
        </AdminEmptyRow>
      );
    }
    if (isPending || waitingForPage)
      return <AdminEmptyRow colSpan={COLUMN_COUNT}>불러오는 중…</AdminEmptyRow>;
    if (data.totalElements === 0) {
      return <AdminEmptyRow colSpan={COLUMN_COUNT}>환불 대기가 없습니다.</AdminEmptyRow>;
    }

    const first = (data.page - 1) * data.size + 1;
    return rows.map((row, index) => (
      <tr key={row.id}>
        <AdminTd className="h-11">
          <AdminCheckbox
            label={`${row.orderNo} 고르기`}
            hideLabel
            checked={pickedHere.includes(row.id)}
            onChange={() => toggle(row.id)}
          />
        </AdminTd>
        <AdminTd>{formatNumber(first + index)}</AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">
          {formatDateTime(row.createdAt)}
        </AdminTd>
        <AdminTd className="whitespace-nowrap tabular-nums">{formatDate(row.dueOn)}</AdminTd>
        <AdminTd className="tabular-nums">
          <Link href={`/admin/order/${row.orderId}`} className="text-[#1a56c4] underline">
            {row.orderNo}
          </Link>
        </AdminTd>
        <AdminTd className="wrap-anywhere">{row.ordererName}</AdminTd>
        <AdminTd>{row.kind === "CANCEL" ? "주문 취소" : "반품"}</AdminTd>
        <AdminTd className="text-right font-bold whitespace-nowrap tabular-nums">
          {formatNumber(row.amount)}원
        </AdminTd>
        <AdminTd className="text-left">
          {row.bankName} {row.accountNo}
          <span className="text-[11px] text-admin-muted"> · {row.holder}</span>{" "}
          <AdminButton
            variant="outline"
            size="xs"
            onClick={() => copy(row.accountNo, "계좌 번호를 복사했습니다.")}
          >
            복사
          </AdminButton>
        </AdminTd>
        <AdminTd className="tabular-nums">
          {row.orderNo}{" "}
          <AdminButton
            variant="outline"
            size="xs"
            onClick={() => copy(row.orderNo, "이체 메모를 복사했습니다.")}
          >
            복사
          </AdminButton>
        </AdminTd>
      </tr>
    ));
  };

  return (
    <>
      <p className="mb-5 text-xs text-admin-muted">
        은행에서 이체할 때 이체 메모에 주문 번호를 넣고, 이체한 건을 골라 [선택 환불 완료]를 눌러
        주세요.
      </p>
      {error && <AdminErrorNotice className="mb-3">{error}</AdminErrorNotice>}
      <div className="mb-2 flex items-end justify-between">
        <p className="min-h-[1lh]">
          {data && !isError && (
            <>
              환불 대기 <b className="text-admin-error">{formatNumber(data.totalElements)}</b>건
            </>
          )}
        </p>
        <AdminButton
          className="h-8"
          disabled={pickedHere.length === 0}
          onClick={() => setConfirmOpen(true)}
        >
          선택 환불 완료 ({pickedHere.length})
        </AdminButton>
      </div>
      <AdminTable>
        <table className="w-full table-fixed border-collapse text-[13px] leading-[18px]">
          <colgroup>
            <col className="w-10" />
            <col className="w-12" />
            <col className="w-[150px]" />
            <col className="w-24" />
            <col className="w-[124px]" />
            <col className="w-[76px]" />
            <col className="w-20" />
            <col className="w-28" />
            <col />
            <col className="w-[172px]" />
          </colgroup>
          <thead>
            <tr>
              <AdminTh>
                <AdminCheckbox
                  label="이 페이지 모두 고르기"
                  hideLabel
                  checked={allPicked}
                  disabled={rows.length === 0}
                  onChange={() => setPicked(allPicked ? [] : rows.map((row) => row.id))}
                />
              </AdminTh>
              <AdminTh>No.</AdminTh>
              <AdminTh>요청 일시</AdminTh>
              <AdminTh>환불 기한</AdminTh>
              <AdminTh>주문 번호</AdminTh>
              <AdminTh>고객</AdminTh>
              <AdminTh>구분</AdminTh>
              <AdminTh>환불 금액</AdminTh>
              <AdminTh>환불 계좌</AdminTh>
              <AdminTh>이체 메모</AdminTh>
            </tr>
          </thead>
          <tbody>{renderRows()}</tbody>
        </table>
      </AdminTable>
      {data && (
        <div className="mt-5">
          <Pagination page={page} totalPages={data.totalPages} size="sm" getHref={pageHref} />
        </div>
      )}
      <Dialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="환불 완료로 바꿀까요?"
        actions={
          <>
            <AdminButton variant="outline" onClick={() => setConfirmOpen(false)}>
              취소
            </AdminButton>
            <AdminButton disabled={complete.isPending} onClick={handleComplete}>
              환불 완료
            </AdminButton>
          </>
        }
      >
        <p>
          <b className="text-ink">{pickedHere.length}건</b>을 환불 완료로 바꿉니다.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-[18px]">
          <li>이체를 마친 건만 골라 주세요.</li>
          <li>고객 주문 상세에 환불 완료로 보입니다.</li>
          <li>저장해 둔 환불 계좌는 지워집니다.</li>
          <li>되돌릴 수 없습니다.</li>
        </ul>
      </Dialog>
    </>
  );
}
