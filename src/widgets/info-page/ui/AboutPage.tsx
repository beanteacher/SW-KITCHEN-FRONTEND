import { COMPANY, CUSTOMER_CENTER } from "@/shared/config";
import { GUIDE_MENU } from "../config/infoMenu";
import InfoSection from "./InfoSection";
import InfoShell from "./InfoShell";

export default function AboutPage() {
  return (
    <InfoShell
      heading="성원종합주방"
      label="회사·이용안내"
      menu={GUIDE_MENU}
      currentHref="/about"
      title="회사소개"
    >
      <p className="mt-4 mb-10 text-[15px] leading-[1.7] text-[#333] sm:mb-12">
        성원종합주방은 2001년에 문을 연 주방 전문업체입니다. 주방 설비와 그릇·도기를 판매하고, 주방
        설계부터 주문제작, 설치, A/S까지 맡습니다.
      </p>
      <InfoSection
        id="work"
        title="하는 일"
        rows={[
          { label: "주방 설비", value: "판매, 설계, 주문제작, 설치, A/S" },
          { label: "주방용품", value: "그릇, 도기 등 판매" },
        ]}
      />
      <InfoSection
        id="history"
        title="연혁"
        rows={[
          { label: "2001년", value: "성원종합주방 개업" },
          { label: "2023년", value: "현재 매장으로 이전" },
        ]}
      />
      <InfoSection
        id="store"
        title="매장 안내"
        rows={[
          { label: "주소", value: COMPANY.storeAddress },
          { label: "운영 시간", value: COMPANY.storeHours },
          { label: "주차", value: "가능" },
        ]}
      />
      <InfoSection
        id="business"
        title="사업자 정보"
        rows={[
          { label: "상호", value: COMPANY.name },
          { label: "대표자", value: COMPANY.ceo },
          { label: "사업자등록번호", value: COMPANY.registrationNo },
          { label: "통신판매업 신고번호", value: COMPANY.mailOrderNo },
          { label: "주소", value: COMPANY.storeAddress },
          {
            label: "고객센터",
            value: (
              <>
                <a href={`tel:${CUSTOMER_CENTER.phone}`}>{CUSTOMER_CENTER.phone}</a> (
                {CUSTOMER_CENTER.hours})
              </>
            ),
          },
          { label: "이메일", value: COMPANY.email },
          { label: "호스팅 서비스", value: COMPANY.hosting },
        ]}
      />
    </InfoShell>
  );
}
