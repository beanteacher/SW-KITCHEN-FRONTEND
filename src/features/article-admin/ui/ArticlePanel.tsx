"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { type ReactNode, useEffect, useId, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { type ArticleDto, useAdminArticle } from "@/entities/article";
import { applyServerFieldErrors, cn, formatNumber, toast, useLeaveGuard } from "@/shared/lib";
import { ErrorView, StatusView } from "@/shared/ui";
import {
  AdminButton,
  AdminConfirmDialog,
  AdminErrorNotice,
  AdminFieldError,
  AdminInput,
  AdminRadio,
  AdminSidePanel,
  AdminTextarea,
} from "@/shared/ui/admin";
import { ARTICLE_BOARD } from "../lib/articleBoard";
import { ArticleSchema } from "../model/schema/articleSchema";
import { useSaveArticle } from "../model/useSaveArticle";

interface Props {
  board: ArticleDto.Board;
  // 비어 있으면 새 글
  id?: number;
  onClose: () => void;
  onSaved: () => void;
}

// 공지·FAQ 를 쓰고 고치는 옆 패널. 고친 내용이 있으면 닫기 전에 묻는다
export default function ArticlePanel({ board, id, onClose, onSaved }: Props) {
  const [dirty, setDirty] = useState(false);
  const guard = useLeaveGuard(dirty);
  const saved = async () => {
    await guard.finish();
    onSaved();
  };
  const { shortName } = ARTICLE_BOARD[board];

  return (
    <>
      <AdminSidePanel
        open
        narrow
        title={`${shortName} ${id === undefined ? "작성" : "수정"}`}
        onClose={() => guard.ask(onClose)}
      >
        {id === undefined ? (
          <ArticleForm
            board={board}
            initial={ArticleSchema.EMPTY}
            onDirtyChange={setDirty}
            onSaved={saved}
          />
        ) : (
          <EditForm board={board} id={id} onDirtyChange={setDirty} onSaved={saved} />
        )}
      </AdminSidePanel>
      <AdminConfirmDialog
        open={guard.pendingHref !== null}
        title="저장하지 않고 나갈까요?"
        cancelLabel="계속 작성"
        confirmLabel="나가기"
        onCancel={guard.stay}
        onConfirm={async () => {
          await guard.leave();
          onClose();
        }}
      >
        입력한 내용은 저장되지 않습니다.
      </AdminConfirmDialog>
    </>
  );
}

interface EditProps {
  board: ArticleDto.Board;
  id: number;
  onDirtyChange: (dirty: boolean) => void;
  onSaved: () => void;
}

function EditForm({ board, id, ...handlers }: EditProps) {
  const { data, isPending, isError, refetch } = useAdminArticle(board, id);

  if (isPending) return <StatusView message="불러오는 중…" />;
  if (isError)
    return (
      <ErrorView variant="admin" message="글을 불러오지 못했습니다." onRetry={() => refetch()} />
    );
  const { title, body, published } = data;
  return <ArticleForm board={board} id={id} initial={{ title, body, published }} {...handlers} />;
}

interface FormProps extends Omit<EditProps, "id"> {
  id?: number;
  initial: ArticleSchema.FormValues;
}

function ArticleForm({ board, id, initial, onDirtyChange, onSaved }: FormProps) {
  const fieldId = useId();
  const save = useSaveArticle(board, id);
  const { titleLabel, bodyLabel } = ARTICLE_BOARD[board];
  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ArticleSchema.FormValues>({
    resolver: zodResolver(ArticleSchema.formSchema(board)),
    defaultValues: initial,
  });
  const [title, body] = useWatch({ control, name: ["title", "body"] });
  // 고친 내용이 있는지는 닫기를 다루는 패널이 알아야 한다. 처음 값으로 되돌리면 묻지 않는다
  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  const onSubmit = async (values: ArticleSchema.FormValues) => {
    try {
      await save.mutateAsync(ArticleSchema.toSaveBody(values));
      toast(id === undefined ? "등록했습니다." : "저장했습니다.");
      onSaved();
    } catch (error) {
      if (applyServerFieldErrors(error, setError) > 0) return;
      setError("root", { message: "저장하지 못했습니다. 잠시 후 다시 시도해 주세요." });
    }
  };

  const controlProps = (name: "title" | "body") => ({
    id: `${fieldId}-${name}`,
    "aria-invalid": Boolean(errors[name]),
    "aria-describedby": errors[name] ? `${fieldId}-${name}-error` : undefined,
  });

  return (
    <form
      noValidate
      onSubmit={handleSubmit(onSubmit)}
      className="border border-admin-line bg-white px-5 py-5"
    >
      <Field
        id={`${fieldId}-title`}
        label={titleLabel}
        length={title.length}
        max={ArticleSchema.TITLE_MAX}
        error={errors.title?.message}
      >
        <AdminInput
          {...register("title")}
          {...controlProps("title")}
          maxLength={ArticleSchema.TITLE_MAX}
          autoFocus
        />
      </Field>
      <Field
        id={`${fieldId}-body`}
        label={bodyLabel}
        length={body.length}
        max={ArticleSchema.BODY_MAX}
        error={errors.body?.message}
        className="mt-5"
      >
        <AdminTextarea
          {...register("body")}
          {...controlProps("body")}
          maxLength={ArticleSchema.BODY_MAX}
          className="block h-[250px] resize-y leading-[1.7]"
        />
      </Field>
      <fieldset className="mt-5">
        <legend className="mb-1 text-[13px] font-semibold">공개 상태</legend>
        <Controller
          control={control}
          name="published"
          render={({ field }) => (
            <>
              <AdminRadio
                name={field.name}
                label="숨김"
                checked={!field.value}
                onChange={() => field.onChange(false)}
              />
              <AdminRadio
                name={field.name}
                label="공개"
                checked={field.value}
                onChange={() => field.onChange(true)}
              />
            </>
          )}
        />
      </fieldset>
      {errors.root && <AdminErrorNotice className="mt-4">{errors.root.message}</AdminErrorNotice>}
      <div className="mt-5 flex justify-end border-t border-admin-line pt-4">
        <AdminButton type="submit" disabled={isSubmitting}>
          {id === undefined ? "등록" : "저장"}
        </AdminButton>
      </div>
    </form>
  );
}

interface FieldProps {
  id: string;
  label: string;
  length: number;
  max: number;
  error?: string;
  className?: string;
  children: ReactNode;
}

// 이름과 오른쪽 글자 수 + 칸 + 오류
function Field({ id, label, length, max, error, className, children }: FieldProps) {
  return (
    <div className={cn("text-[13px]", className)}>
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <small className="text-xs text-admin-sub tabular-nums">
          {formatNumber(length)} / {formatNumber(max)}
        </small>
      </div>
      {children}
      {error && <AdminFieldError id={`${id}-error`}>{error}</AdminFieldError>}
    </div>
  );
}
