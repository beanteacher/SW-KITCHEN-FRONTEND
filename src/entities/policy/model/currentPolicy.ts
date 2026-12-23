import { policy as collect } from "../content/collect/2026-12-23";
import { policy as marketing } from "../content/marketing/2026-12-23";
import { policy as privacy } from "../content/privacy/2026-12-23";
import { policy as terms } from "../content/terms/2026-12-23";

// 지금 보이는 본문. 동의할 때 그 본문의 버전(시행일)을 서버에 보내 어느 본문에 동의했는지 남긴다
// 본문을 바꿀 때는 새 시행일 이름으로 파일을 더해 여기서 가리키고, 옛 파일은 고치거나 지우지 않는다
// ponytail: 시행일이 정해지지 않아 초안 날짜다. 문을 열 때 네 파일의 이름과 version 을 실제 시행일로 바꾼다
export const CURRENT_POLICY = {
  terms, // 이용약관
  privacy, // 개인정보 처리방침 (동의를 받지 않는다)
  collect, // 개인정보 수집·이용 동의
  marketing, // 마케팅 정보 수신 동의
};
