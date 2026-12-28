// 고객센터 흐름에서 쓰는 고객·글. 가입은 실제 본인확인이 필요해 고객 두 명은 DB 에 바로 넣는다 (비밀번호는 모두 같다)
export const CUSTOMER_PASSWORD = "Kitchen!2026";
export const CUSTOMER_PASSWORD_HASH =
  "$2a$10$mz//q8KDOTLC7R.Q7F848O9EM8W0cv3QWacHGG1cUKMzzcLh1dz0G";

export const CUSTOMERS = {
  // 다른 고객의 글을 열어 본다
  neighbor: { userId: "sunyoungpark", name: "박선영" },
  // 문의를 남기고 탈퇴한다
  leaving: { userId: "hyunwoooh", name: "오현우" },
};

export const NOTICE = {
  title: "연말 매장 운영 안내",
  body: "12월 31일은 오전까지만 운영합니다.\n<b>급한 문의</b>는 1:1 문의에 남겨 주세요.",
};
export const HIDDEN_NOTICE = {
  title: "설 연휴 배송 일정 안내",
  body: "연휴 배송 일정은 정해지는 대로 알려 드립니다.",
};
export const FAQS = [
  { title: "견적은 어떻게 요청하나요?", body: "로그인 후 견적 문의에서 요청할 수 있습니다." },
  { title: "매장에 주차할 수 있나요?", body: "매장 앞 공간을 이용할 수 있습니다." },
];

export const AS_INQUIRY = {
  title: "냉장고 온도가 내려가지 않습니다",
  body: "어제부터 냉장 칸이 10도에서 내려가지 않습니다.\n<b>문은 잘 닫힙니다.</b>",
};
export const AS_ANSWER = "뒤쪽 먼지를 털어 낸 뒤에도 같으면 알려 주세요.\n방문 일정을 잡겠습니다.";
export const CUSTOM_INQUIRY = {
  title: "2400 작업대 제작 문의",
  body: "가로 2400, 세로 700, 높이 850 작업대 한 대입니다. 왼쪽에 기둥이 있습니다.",
};
export const GENERAL_INQUIRY = {
  title: "세금계산서 발행 문의",
  body: "사업자 정보를 어디로 보내면 되나요?",
};

// 탈퇴할 고객의 문의 네 건. 앞의 세 건만 분쟁 기록으로 남는다
export const LEAVING_INQUIRIES = [
  { kind: "AS", title: "식기세척기 소음 문의", body: "헹굼 때 소리가 큽니다." },
  { kind: "GENERAL", title: "결제 금액 문의", body: "환불 금액이 언제 들어오나요?" },
  {
    kind: "CUSTOM",
    title: "싱크대 다리 길이 문의",
    body: "다리 높이를 조절할 수 있나요?",
    answer: "조절 발이 맞지 않으면 교환해 드립니다.",
  },
  { kind: "GENERAL", title: "매장 위치 문의", body: "대중교통으로 갈 수 있나요?" },
];
