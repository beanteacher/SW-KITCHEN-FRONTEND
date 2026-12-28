// 택배사 고정 목록과 배송 조회 주소 (직원이 운송장을 등록할 때 이 이름으로 고른다)
// ponytail: 택배사 조회 주소는 각 회사 공개 조회 화면이다. 주소가 바뀌면 여기만 고친다
export const COURIER_TRACKING_URL: Record<string, (no: string) => string> = {
  CJ대한통운: (no) => `https://trace.cjlogistics.com/next/tracking.html?wblNo=${no}`,
  롯데택배: (no) => `https://www.lotteglogis.com/home/reservation/tracking/linkView?InvNo=${no}`,
  한진택배: (no) =>
    `https://www.hanjin.com/kor/CMS/DeliveryMgr/WaybillResult.do?mCode=MN038&schLang=KR&wblnumText2=${no}`,
  우체국택배: (no) => `https://service.epost.go.kr/trace.RetrieveDomRigiTraceList.comm?sid1=${no}`,
  로젠택배: (no) => `https://www.ilogen.com/web/personal/trace/${no}`,
  경동택배: (no) => `https://kdexp.com/service/delivery/etc/delivery.do?barcode=${no}`,
  대신택배: (no) => `https://www.ds3211.co.kr/freight/internalFreightSearch.ht?billno=${no}`,
};

export const COURIERS = Object.keys(COURIER_TRACKING_URL);

// 배송 조회 새 창 주소. 택배가 아니거나 목록에 없는 택배사면 null
export function trackingUrl(courier: string | null, trackingNo: string | null) {
  if (!courier || !trackingNo) return null;
  return (
    COURIER_TRACKING_URL[courier]?.(encodeURIComponent(trackingNo.replaceAll("-", ""))) ?? null
  );
}
