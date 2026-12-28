"use client";

import { X } from "lucide-react";
import { useRef, useState } from "react";
import { formatFileSize } from "@/entities/estimate";
import { ApiError } from "@/shared/api";
import { StoreFormError, StoreFormHint } from "@/shared/ui";
import type { EstimateRequestSchema } from "../model/schema/estimateRequestSchema";
import { useUploadEstimateFile } from "../model/useEstimateRequestActions";

const MAX_FILES = 10;

type Files = EstimateRequestSchema.FormValues["files"];

interface Props {
  files: Files;
  onChange: (files: Files) => void;
  // 서버가 거절한 키(다른 계정이 올렸거나 없어짐)
  error?: string;
}

// 사진·도면: 고르는 즉시 한 개씩 올리고 아래에 이름·크기·[✕]. 10개가 차면 버튼을 흐리게 한다
export default function FileField({ files, onChange, error }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const upload = useUploadEstimateFile();
  const [uploadError, setUploadError] = useState<string | null>(null);
  const full = files.length >= MAX_FILES;

  const onPick = async (picked: FileList | null) => {
    if (!picked) return;
    setUploadError(null);
    let next = files;
    for (const file of Array.from(picked).slice(0, MAX_FILES - files.length)) {
      try {
        next = [...next, await upload.mutateAsync(file)];
        onChange(next);
      } catch (cause) {
        // 형식·크기 오류는 서버 문구 그대로 (JPG·PNG·WEBP·PDF, 20MB)
        setUploadError(
          cause instanceof ApiError
            ? cause.message
            : "파일을 올리지 못했습니다. 다시 시도해 주세요.",
        );
        break;
      }
    }
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,application/pdf"
        className="hidden"
        onChange={(event) => onPick(event.target.files)}
      />
      <button
        type="button"
        disabled={full || upload.isPending}
        onClick={() => inputRef.current?.click()}
        className="h-10 rounded-[4px] border border-[#d0d0d0] bg-white px-3.5 text-[13px] whitespace-nowrap disabled:cursor-default disabled:opacity-45"
      >
        {upload.isPending ? "올리는 중…" : "파일 첨부"}
      </button>
      <StoreFormHint>
        매장 사진이나 도면이 있으면 첨부해 주세요. JPG·PNG·WEBP·PDF, 10개까지, 파일당 20MB까지.
      </StoreFormHint>
      <StoreFormError>{uploadError ?? error}</StoreFormError>
      {files.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1.5 p-0">
          {files.map((file) => (
            <li
              key={file.key}
              className="flex items-center gap-2 rounded-[4px] border border-[#ebebeb] px-2.5 py-2 text-[13px]"
            >
              {file.originalName}{" "}
              <small className="text-[#8a8a8a]">{formatFileSize(file.sizeBytes)}</small>
              <button
                type="button"
                aria-label={`${file.originalName} 빼기`}
                onClick={() => onChange(files.filter((item) => item.key !== file.key))}
                className="ml-auto text-[#8a8a8a]"
              >
                <X className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
