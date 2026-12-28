import type { ReactNode } from "react";
import Dialog from "../Dialog";
import AdminButton from "./AdminButton";
import AdminErrorNotice from "./AdminErrorNotice";

interface Props {
  open: boolean;
  title: string;
  children: ReactNode;
  cancelLabel: string;
  confirmLabel: string;
  pending?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

// 관리 화면의 묻는 창: 설명과 버튼 둘. 처리하는 동안은 닫지 않는다
export default function AdminConfirmDialog({
  open,
  title,
  children,
  cancelLabel,
  confirmLabel,
  pending = false,
  error,
  onCancel,
  onConfirm,
}: Props) {
  return (
    <Dialog
      open={open}
      onClose={() => !pending && onCancel()}
      title={title}
      actions={
        <>
          <AdminButton variant="outline" disabled={pending} onClick={onCancel}>
            {cancelLabel}
          </AdminButton>
          <AdminButton disabled={pending} onClick={onConfirm}>
            {confirmLabel}
          </AdminButton>
        </>
      }
    >
      {children}
      {error && <AdminErrorNotice className="mt-3">{error}</AdminErrorNotice>}
    </Dialog>
  );
}
