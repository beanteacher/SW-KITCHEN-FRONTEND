import { CURRENT_POLICY, PolicyBody } from "@/entities/policy";
import { formatStoreDate } from "@/shared/lib";
import { POLICY_MENU } from "../config/infoMenu";
import InfoShell from "./InfoShell";

interface Props {
  kind: "terms" | "privacy";
}

// 이용약관·개인정보 처리방침
// ponytail: 이전 버전이 아직 없다. 본문을 처음 바꿀 때 시행일 옆에 이전 버전 목록을 더한다
export default function PolicyPage({ kind }: Props) {
  const policy = CURRENT_POLICY[kind];
  return (
    <InfoShell
      heading="약관 및 정책"
      label="약관 및 정책"
      menu={POLICY_MENU}
      currentHref={`/${kind}`}
      title={policy.name}
    >
      <p className="mt-1 mb-4 border-b-2 border-b-black pt-2 pb-4 text-sm leading-6 text-[#555] tabular-nums">
        시행일 {formatStoreDate(policy.version)}
      </p>
      <PolicyBody policy={policy} />
    </InfoShell>
  );
}
