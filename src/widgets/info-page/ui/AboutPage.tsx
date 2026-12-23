import { COMPANY, CUSTOMER_CENTER } from "@/shared/config";
import { GUIDE_MENU } from "../config/infoMenu";
import InfoSection from "./InfoSection";
import InfoShell from "./InfoShell";

// ponytail: 회사소개 원고가 정해지지 않아 사업자 정보만 보인다. 원고가 오면 사업자 정보 위에 넣는다
export default function AboutPage() {
  return (
    <InfoShell
      heading="성원종합주방"
      label="회사·이용안내"
      menu={GUIDE_MENU}
      currentHref="/about"
      title="회사소개"
    >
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
