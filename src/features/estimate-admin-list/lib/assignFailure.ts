// 맡기 실패 중 목록이 옛것이라 생긴 실패는 창을 닫고 표 위에 알린 뒤 목록을 다시 읽는다. 그 밖의 실패는 null (창 안에 알린다)
export function staleAssignNotice(code: string, name: string) {
  if (code === "ESTIMATE_ALREADY_ASSIGNED")
    return `${name} 요청은 다른 담당자가 먼저 맡았습니다. 목록을 새로 불러왔습니다.`;
  if (code === "ESTIMATE_NOT_EDITABLE")
    return `${name} 요청은 고객이 취소했습니다. 목록을 새로 불러왔습니다.`;
  return null;
}
