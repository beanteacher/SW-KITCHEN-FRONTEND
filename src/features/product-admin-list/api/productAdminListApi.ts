import { apiRequest, type BulkDeleteResponse } from "@/shared/api";

export * as ProductAdminListApi from "./productAdminListApi";

const BASE_URL = "admin/product";

export const remove = (ids: number[]) =>
  apiRequest<BulkDeleteResponse>(BASE_URL, {
    method: "delete",
    searchParams: new URLSearchParams(ids.map((id) => ["ids", String(id)])),
  });
