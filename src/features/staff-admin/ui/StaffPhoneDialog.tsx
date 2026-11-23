"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import type { MemberDto } from "@/entities/member";
import { toast } from "@/shared/lib";
import { Dialog } from "@/shared/ui";
import { AdminButton, AdminErrorNotice, AdminFieldError, AdminInput } from "@/shared/ui/admin";
import { StaffSchema } from "../model/schema/staffSchema";
import { useUpdateStaff } from "../model/useStaffAdminActions";

const FORM_ID = "staff-phone-form";

interface Props {
  staff: MemberDto.Staff | null;
  onClose: () => void;
}

// 직원 연락처(개인 휴대폰)를 바꾼다. 비우면 지운다. 견적서에 담당자 이름과 함께 보인다
export default function StaffPhoneDialog({ staff, onClose }: Props) {
  const { mutate: update, isPending } = useUpdateStaff();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<StaffSchema.PhoneFormInput, unknown, StaffSchema.PhoneFormValues>({
    resolver: zodResolver(StaffSchema.PhoneSchema),
    defaultValues: { phone: "" },
  });

  // 창을 열 때 그 직원의 지금 번호를 채운다
  useEffect(() => {
    if (staff) reset({ phone: staff.phone ?? "" });
  }, [staff, reset]);

  const onSubmit = ({ phone }: StaffSchema.PhoneFormValues) => {
    if (!staff) return;
    update(
      { id: staff.id, phone },
      {
        onSuccess: () => {
          toast("연락처를 변경했습니다.");
          onClose();
        },
        onError: (error) => setError("root", { message: error.message }),
      },
    );
  };

  return (
    <Dialog
      open={staff !== null}
      onClose={onClose}
      title="연락처 변경"
      actions={
        <>
          <AdminButton variant="outline" onClick={onClose}>
            취소
          </AdminButton>
          <AdminButton type="submit" form={FORM_ID} disabled={isPending}>
            변경
          </AdminButton>
        </>
      }
    >
      <form id={FORM_ID} noValidate onSubmit={handleSubmit(onSubmit)}>
        <p className="mb-3">
          <b className="text-ink">
            {staff?.userId} ({staff?.name})
          </b>{" "}
          계정의 연락처입니다. 견적서에 담당자 연락처로 보입니다. 비우면 담당자 이름만 보입니다.
        </p>
        <p className="mb-1 text-xs font-semibold text-admin-text">휴대폰 번호</p>
        <AdminInput
          {...register("phone")}
          inputMode="numeric"
          maxLength={13}
          placeholder="01012345678"
          aria-label="휴대폰 번호"
          aria-invalid={Boolean(errors.phone)}
        />
        {errors.phone && <AdminFieldError>{errors.phone.message}</AdminFieldError>}
        {errors.root && <AdminErrorNotice className="mt-3">{errors.root.message}</AdminErrorNotice>}
      </form>
    </Dialog>
  );
}
