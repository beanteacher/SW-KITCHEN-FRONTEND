"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toApiError } from "@/shared/api";
import type { InquiryDto } from "@/entities/inquiry";
import {
  applyServerFieldErrors,
  cn,
  focusFirstErrorField,
  toast,
  useLeaveGuard,
} from "@/shared/lib";
import {
  Dialog,
  storeButtonClass,
  StoreFormError,
  StoreFormHint,
  storeFormInputClass,
  StoreFormRow,
  StoreLeaveDialog,
  StoreSegmentButtons,
} from "@/shared/ui";
import { INQUIRY_BOARD } from "../config/inquiryBoard";
import { InquirySchema } from "../model/schema/inquirySchema";
import { useCreateInquiry } from "../model/useCreateInquiry";

const KIND_OPTIONS = [
  { value: "GENERAL" as const, label: "일반" },
  { value: "AS" as const, label: "A/S" },
];

interface Props {
  board: InquiryDto.Board;
}

// 문의 작성. 등록하면 고치거나 지울 수 없어 한 번 묻는다
export default function InquiryForm({ board }: Props) {
  const router = useRouter();
  const id = useId();
  const { name, path, placeholder } = INQUIRY_BOARD[board];
  const create = useCreateInquiry();
  const [confirming, setConfirming] = useState(false);
  const {
    control,
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isDirty },
  } = useForm<InquirySchema.FormValues>({
    resolver: zodResolver(InquirySchema.FormSchema),
    defaultValues: InquirySchema.emptyValues(board),
    // 채우면 그 칸의 빨간 표시가 바로 사라진다
    reValidateMode: "onChange",
    shouldFocusError: false,
  });
  const leaveGuard = useLeaveGuard(isDirty && !create.isSuccess);
  const kind = useWatch({ control, name: "kind" });

  const handleCreate = async () => {
    try {
      const created = await create.mutateAsync(InquirySchema.toCreateBody(getValues()));
      setConfirming(false);
      toast("문의를 등록했습니다.");
      router.push(`${path}/${created.id}`);
    } catch (error) {
      setConfirming(false);
      if (toApiError(error).status === 401) {
        setError("root", { message: "로그인이 풀렸습니다. 다시 로그인해 주세요." });
        return;
      }
      if (applyServerFieldErrors(error, setError) > 0) return;
      setError("root", {
        message: "문의를 등록하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      });
    }
  };

  return (
    <div className="max-w-[900px]">
      <h1 className="text-[22px] leading-[1.4] font-bold">{name} 작성</h1>
      <form noValidate onSubmit={handleSubmit(() => setConfirming(true), focusFirstErrorField)}>
        <div className="mt-5 border-t-2 border-t-black">
          {board === "PERSONAL" && (
            <StoreFormRow label="종류" required name="kind">
              <Controller
                control={control}
                name="kind"
                render={({ field }) => (
                  <StoreSegmentButtons
                    label="종류"
                    invalid={Boolean(errors.kind)}
                    value={field.value === "CUSTOM" ? "" : field.value}
                    onChange={field.onChange}
                    options={KIND_OPTIONS}
                  />
                )}
              />
              {kind === "AS" && (
                <StoreFormHint>
                  A/S 문의로는 수리·반품·교환이 접수되지 않습니다. 반품·교환은 주문 상세에서 신청해
                  주세요.
                </StoreFormHint>
              )}
              <StoreFormError>{errors.kind?.message}</StoreFormError>
            </StoreFormRow>
          )}
          <StoreFormRow label="제목" required name="title" htmlFor={`${id}-title`}>
            <input
              {...register("title")}
              id={`${id}-title`}
              maxLength={200}
              aria-invalid={Boolean(errors.title)}
              className={storeFormInputClass(Boolean(errors.title))}
            />
            <StoreFormError>{errors.title?.message}</StoreFormError>
          </StoreFormRow>
          <StoreFormRow label="내용" required name="body" htmlFor={`${id}-body`}>
            <textarea
              {...register("body")}
              id={`${id}-body`}
              maxLength={10000}
              placeholder={placeholder}
              aria-invalid={Boolean(errors.body)}
              className={cn(
                storeFormInputClass(Boolean(errors.body)),
                "block h-60 resize-y py-2.5 leading-[1.6]",
              )}
            />
            <StoreFormError>{errors.body?.message}</StoreFormError>
          </StoreFormRow>
        </div>

        {errors.root && (
          <p
            role="alert"
            className="mt-5 rounded-[4px] border border-[#f7c6c6] bg-[#fff5f5] px-3.5 py-3 text-[13px] text-danger"
          >
            {errors.root.message}
          </p>
        )}

        <div className="mt-6 flex justify-center gap-2 max-sm:*:flex-1">
          {/* 링크라서 쓰던 글이 있으면 떠나기 전에 묻는다 */}
          <Link href={path} className={storeButtonClass({ variant: "line" })}>
            취소
          </Link>
          <button type="submit" className={storeButtonClass()}>
            등록하기
          </button>
        </div>
      </form>

      <Dialog
        variant="store"
        open={confirming}
        onClose={() => !create.isPending && setConfirming(false)}
        title="문의를 등록할까요?"
        actions={
          <>
            <button
              type="button"
              disabled={create.isPending}
              onClick={() => setConfirming(false)}
              className={cn(storeButtonClass({ variant: "line", size: "sm" }), "px-6")}
            >
              취소
            </button>
            <button
              type="button"
              disabled={create.isPending}
              onClick={handleCreate}
              className={cn(storeButtonClass({ size: "sm" }), "px-6")}
            >
              등록하기
            </button>
          </>
        }
      >
        <p>
          <b className="text-black">{name}</b>를 등록합니다.
        </p>
        <ul className="mt-2 list-disc space-y-1 pl-[18px] break-keep">
          <li>등록한 문의는 수정하거나 삭제할 수 없습니다.</li>
          <li>추가 질문은 새 글로 등록해 주세요.</li>
        </ul>
      </Dialog>
      <StoreLeaveDialog guard={leaveGuard} />
    </div>
  );
}
