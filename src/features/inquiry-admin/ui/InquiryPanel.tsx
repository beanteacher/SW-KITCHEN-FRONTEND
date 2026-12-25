"use client";

import { type FormEvent, useRef, useState } from "react";
import { INQUIRY_KIND_LABEL, useAdminInquiry } from "@/entities/inquiry";
import { toApiError } from "@/shared/api";
import { formatDateTime, toast, useLeaveGuard } from "@/shared/lib";
import { ErrorView, StatusView } from "@/shared/ui";
import {
  AdminButton,
  AdminConfirmDialog,
  AdminErrorNotice,
  AdminFieldError,
  AdminSidePanel,
  AdminTextarea,
} from "@/shared/ui/admin";
import { useAnswerInquiry } from "../model/useAnswerInquiry";
import PanelSection from "./PanelSection";

const EMPTY_MESSAGE = "답변을 입력해 주세요.";

interface Props {
  id: number;
  onClose: () => void;
}

// 문의 상세와 답변. 답변은 고치거나 지울 수 없어 등록 전에 한 번 묻는다
export default function InquiryPanel({ id, onClose }: Props) {
  const { data: cached, error, isPending, refetch } = useAdminInquiry(id);
  const missing = error && toApiError(error).status === 404;
  const data = missing ? undefined : cached;
  const answer = useAnswerInquiry(id);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState("");
  const [fieldError, setFieldError] = useState<string>();
  const [notice, setNotice] = useState<string | null>(null);
  const [asking, setAsking] = useState<"answer" | "leave" | null>(null);
  const waiting = data?.status === "WAITING";
  const dirty = waiting && draft !== "";
  // 새로 고침·창 닫기는 브라우저 확인 창이 막는다. 패널이 화면을 덮어 다른 링크는 누를 수 없다
  useLeaveGuard(dirty);

  const handleClose = () => (dirty ? setAsking("leave") : onClose());

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setNotice(null);
    if (draft.trim() === "") {
      setFieldError(EMPTY_MESSAGE);
      fieldRef.current?.focus();
      return;
    }
    setAsking("answer");
  };

  const handleAnswer = () =>
    answer.mutate(draft, {
      onSuccess: () => toast("답변을 등록했습니다."),
      onError: (cause) => {
        const { code, fieldErrors, message } = toApiError(cause);
        if (code === "INQUIRY_ALREADY_ANSWERED") return setNotice("다른 직원이 이미 답변했습니다.");
        const invalid = fieldErrors.find(({ field }) => field === "answer");
        if (invalid) return setFieldError(invalid.message);
        setNotice(message);
      },
      onSettled: () => setAsking(null),
    });

  return (
    <>
      <AdminSidePanel
        open
        narrow
        onClose={handleClose}
        title={data?.title ?? "문의"}
        description={
          data &&
          `${INQUIRY_KIND_LABEL[data.kind]} · ${data.customerName} · ${formatDateTime(data.createdAt)}`
        }
      >
        {isPending && <StatusView message="불러오는 중…" />}
        {error && !data && (
          <ErrorView
            variant="admin"
            message={missing ? error.message : "문의를 불러오지 못했습니다."}
            onRetry={() => refetch()}
          />
        )}
        {!missing && notice && <AdminErrorNotice>{notice}</AdminErrorNotice>}
        {data && <PanelSection title="문의 내용">{data.body}</PanelSection>}
        {data?.status === "ANSWERED" && (
          <PanelSection
            title="답변"
            note={[data.answeredByName, data.answeredAt && formatDateTime(data.answeredAt)]
              .filter(Boolean)
              .join(" · ")}
          >
            {data.answer}
          </PanelSection>
        )}
        {waiting && (
          <form noValidate onSubmit={handleSubmit} className="mt-3">
            <div className="border border-admin-line bg-white px-5 py-4">
              <label htmlFor="inquiry-answer" className="mb-2 block text-sm font-bold">
                답변
              </label>
              <AdminTextarea
                ref={fieldRef}
                id="inquiry-answer"
                value={draft}
                maxLength={10000}
                aria-invalid={Boolean(fieldError)}
                aria-describedby={fieldError ? "inquiry-answer-error" : undefined}
                onChange={(event) => {
                  setDraft(event.target.value);
                  if (event.target.value.trim()) setFieldError(undefined);
                }}
                className="block h-[190px] resize-y leading-[1.75]"
              />
              {fieldError && (
                <AdminFieldError id="inquiry-answer-error">{fieldError}</AdminFieldError>
              )}
            </div>
            <div className="mt-4 flex justify-end">
              <AdminButton type="submit">답변 등록</AdminButton>
            </div>
          </form>
        )}
      </AdminSidePanel>

      <AdminConfirmDialog
        open={!missing && asking === "answer"}
        title="답변을 등록할까요?"
        cancelLabel="취소"
        confirmLabel="답변 등록"
        pending={answer.isPending}
        onCancel={() => setAsking(null)}
        onConfirm={handleAnswer}
      >
        고객이 바로 답변을 볼 수 있습니다. 등록한 답변은 수정하거나 삭제할 수 없습니다.
      </AdminConfirmDialog>
      <AdminConfirmDialog
        open={!missing && asking === "leave"}
        title="작성을 그만둘까요?"
        cancelLabel="계속 작성"
        confirmLabel="나가기"
        onCancel={() => setAsking(null)}
        onConfirm={onClose}
      >
        입력한 내용은 저장되지 않습니다.
      </AdminConfirmDialog>
    </>
  );
}
