export { InquiryApi } from "./api/inquiryApi";
export { INQUIRY_KIND_LABEL, INQUIRY_STATUS_LABEL } from "./config/inquiryLabel";
export type { InquiryDto } from "./model/dto/inquiryDto";
export {
  inquiryKeys,
  useAdminInquiries,
  useAdminInquiry,
  useDisputeRecord,
  useDisputeRecords,
  useMyInquiries,
  useMyInquiry,
  useWaitingInquiryCount,
} from "./model/useInquiryQueries";
export { default as InquiryStatusBadge } from "./ui/InquiryStatusBadge";
