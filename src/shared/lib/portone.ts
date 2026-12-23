import { env } from "@/shared/config";

// 포트원 본인인증 창. 업체 창은 사용자가 누른 그 순간에 열어야 브라우저가 막지 않아서, 스크립트는 미리 받아 둔다
const SDK_URL = "https://cdn.portone.io/v2/browser-sdk.js";

interface PortOneResponse {
  code?: string;
  message?: string;
  identityVerificationId?: string;
  paymentId?: string;
}

interface PaymentOptions {
  storeId: string;
  channelKey: string;
  paymentId: string;
  orderName: string;
  totalAmount: number;
  currency: "CURRENCY_KRW";
  payMethod: "CARD" | "VIRTUAL_ACCOUNT";
  customer: { fullName: string; phoneNumber: string };
  // 가상계좌 입금 기한. 시간대를 붙인 ISO 만 받는다 ("2026-12-15T23:59:59+09:00")
  virtualAccount?: { accountExpiry: { dueDate: string } };
  // 구매안전서비스(에스크로). KCP 는 이때 상품 목록이 꼭 있어야 한다
  isEscrow?: true;
  products?: { id: string; name: string; amount: number; quantity: number }[];
}

interface PortOneSdk {
  requestPayment: (options: PaymentOptions) => Promise<PortOneResponse | undefined>;
  requestIdentityVerification: (options: {
    storeId: string;
    identityVerificationId: string;
    channelKey: string;
  }) => Promise<PortOneResponse | undefined>;
}

declare global {
  interface Window {
    PortOne?: PortOneSdk;
  }
}

let loading: Promise<PortOneSdk> | null = null;

export function loadPortOne() {
  if (typeof window === "undefined") return Promise.reject(new Error("브라우저에서만 쓴다"));
  if (window.PortOne) return Promise.resolve(window.PortOne);
  loading ??= new Promise<PortOneSdk>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SDK_URL;
    script.onload = () =>
      window.PortOne ? resolve(window.PortOne) : reject(new Error("포트원을 불러오지 못했다"));
    script.onerror = () => {
      loading = null;
      reject(new Error("포트원을 불러오지 못했다"));
    };
    document.head.append(script);
  });
  return loading;
}

// 인증 건 번호. KCP 는 40자 이내 영문·숫자만 받는다 (길면 "필수값 포멧 오류(ordr_idxx)" 로 창이 안 열린다)
export function newIdentityVerificationId() {
  return `iv${crypto.randomUUID().replaceAll("-", "")}`;
}

// 업체 창을 열어 본인인증을 받는다. 마치면 인증 건 번호, 창을 닫거나 실패하면 null
// ponytail: 휴대폰 브라우저는 창 대신 업체 화면으로 넘어갔다 돌아오는데(redirectUrl), 그 돌아올 화면은 아직 없다. 모바일 화면을 만들 때 더한다
export async function requestIdentityVerification(): Promise<string | null> {
  try {
    const portOne = await loadPortOne();
    const identityVerificationId = newIdentityVerificationId();
    const response = await portOne.requestIdentityVerification({
      storeId: env.portoneStoreId,
      identityVerificationId,
      channelKey: env.portoneChannelKey,
    });
    if (!response || response.code) return null;
    return response.identityVerificationId ?? identityVerificationId;
  } catch {
    return null;
  }
}

export interface PaymentRequest {
  paymentId: string;
  orderName: string;
  totalAmount: number;
  payMethod: "CARD" | "VIRTUAL_ACCOUNT";
  customer: { name: string; phone: string };
  // 서버가 준 입금 기한 (한국 시각, 예: 2026-12-15T23:59:59)
  virtualAccountDueAt: string | null;
  escrow: boolean;
  products: { id: string; name: string; amount: number; quantity: number }[];
}

// 결제 결과: 끝남(가상계좌는 발급됨) / 고객이 창을 닫음 / 실패
export type PaymentResult = "done" | "closed" | { failed: string };

// 포트원 결제 창. 사용자가 누른 그 순간에 부른다
// ponytail: 휴대폰 브라우저는 결제사 화면으로 넘어갔다 돌아오는데(redirectUrl), 그 돌아올 화면은 아직 없다. 모바일 결제를 열 때 더한다
export async function requestPayment(request: PaymentRequest): Promise<PaymentResult> {
  try {
    const portOne = await loadPortOne();
    const response = await portOne.requestPayment({
      storeId: env.portoneStoreId,
      channelKey: env.portonePaymentChannelKey,
      paymentId: request.paymentId,
      orderName: request.orderName,
      totalAmount: request.totalAmount,
      currency: "CURRENCY_KRW",
      payMethod: request.payMethod,
      customer: { fullName: request.customer.name, phoneNumber: request.customer.phone },
      ...(request.virtualAccountDueAt && {
        virtualAccount: {
          accountExpiry: { dueDate: `${request.virtualAccountDueAt.slice(0, 19)}+09:00` },
        },
      }),
      ...(request.escrow && { isEscrow: true, products: request.products }),
    });
    if (!response) return "closed";
    if (response.code === "FAILURE_TYPE_PG" && /취소|cancel/i.test(response.message ?? ""))
      return "closed";
    if (response.code) return { failed: response.message ?? response.code };
    return "done";
  } catch (error) {
    return { failed: error instanceof Error ? error.message : "결제 창을 열지 못했습니다." };
  }
}
