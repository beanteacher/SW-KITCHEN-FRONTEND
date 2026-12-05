// 계정 시나리오에서 관리자가 새로 들이는 직원. 직원 계정은 지우지 않으므로 실행마다 다음 사람을 쓴다.
// 아이디는 영문 소문자·숫자 4~20자, 연락처는 휴대폰 번호다

export interface StaffSeed {
  userId: string;
  name: string;
  phone: string;
  // 관리자가 처음 알려 주는 비밀번호
  firstPassword: string;
  // 직원이 첫 로그인 뒤 바꾸는 비밀번호
  ownPassword: string;
}

const PEOPLE: [string, string, string][] = [
  ["seoyeonlee", "이서연", "01031254478"],
  ["minjunkim", "김민준", "01048827316"],
  ["hayunchoi", "최하윤", "01022904153"],
  ["dohyunjung", "정도현", "01095512807"],
  ["jiwookang", "강지우", "01067431290"],
  ["yunseoyoon", "윤서윤", "01055180364"],
  ["junhojang", "장준호", "01013376925"],
  ["sueunlim", "임수은", "01084629051"],
  ["taeyanghan", "한태양", "01070248816"],
  ["areumoh", "오아름", "01039915742"],
];

// 이미 있는 직원 아이디를 보고, 아직 없는 첫 사람을 고른다. 다 썼으면 아이디 끝에 차례 번호를 붙인다
export function nextStaff(existingIds: string[]): StaffSeed {
  for (let round = 1; ; round++) {
    for (const [baseId, name, phone] of PEOPLE) {
      const userId = round === 1 ? baseId : `${baseId}${round}`;
      if (existingIds.includes(userId)) continue;
      return {
        userId,
        name,
        phone,
        firstPassword: "Sungwon!2026",
        ownPassword: `${name.length}Kitchen#${phone.slice(-4)}`,
      };
    }
  }
}
