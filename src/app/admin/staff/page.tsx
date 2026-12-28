import { StaffAdmin } from "@/widgets/member-admin";
import { FreshPage } from "@/shared/ui";

export default function AdminStaffPage() {
  // 다른 화면에 다녀오면 열어 둔 창을 닫는다
  return (
    <FreshPage>
      <StaffAdmin />
    </FreshPage>
  );
}
