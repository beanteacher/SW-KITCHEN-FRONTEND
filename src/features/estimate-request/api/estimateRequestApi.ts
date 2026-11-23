import type { EstimateDto } from "@/entities/estimate";
import { apiRequest } from "@/shared/api";

export * as EstimateRequestApi from "./estimateRequestApi";

export interface UploadedFile {
  key: string;
  originalName: string;
  sizeBytes: number;
}

// 파일을 고르는 즉시 한 개씩 올려 키를 받는다. 요청서를 보낼 때는 키와 이름만 보낸다
export const uploadFile = (file: File) => {
  const body = new FormData();
  body.append("file", file);
  return apiRequest<UploadedFile>("estimate/file", { method: "post", body });
};

export const create = (data: EstimateDto.SaveBody & { customAgreement: boolean }) =>
  apiRequest<EstimateDto.Detail>("estimate", { method: "post", json: data });

// 화면을 연 때의 version 이 다르면 409 ESTIMATE_MODIFIED, 담당자가 맡았으면 409 ESTIMATE_ALREADY_ASSIGNED
export const update = (id: number, data: EstimateDto.SaveBody & { version: number }) =>
  apiRequest<EstimateDto.Detail>(`estimate/${id}`, { method: "put", json: data });
