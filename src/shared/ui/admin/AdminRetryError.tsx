import AdminFieldError from "./AdminFieldError";

interface Props {
  message: string;
  onRetry: () => void;
}

export default function AdminRetryError({ message, onRetry }: Props) {
  return (
    <AdminFieldError>
      {message}{" "}
      <button type="button" className="underline" onClick={onRetry}>
        다시 시도
      </button>
    </AdminFieldError>
  );
}
