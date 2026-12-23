// 눌러서 물어볼 수 있는 질문. 모두 답이 나오는지 lib/__tests__/demos.test.ts에서 끝까지 눌러 본다.
export const FIRST = ['2018학번 컴공 졸업학점', '전자공학과 사이트 알려줘', '2학기 기말고사 언제야?', '23학번 교양 이수 체계', '수강신청 어디서 해?']
const NEXT = {
  graduation: ['2023학번은?', '2009학번은?', '2025학번 전자공학과는?'],
  general: ['함께형 교양 말고 다른 건?', '21학번은?', '졸업요건 알려줘'],
  calendar: ['겨울방학 언제 시작해?', '10월 20일 일정 알려줘', '성적 확인 언제 가능해?'],
  site: ['글로벌인문대는?', '간호학과는?', '없는학과 사이트 알려줘'],
  portal: ['평생지도교수 상담 어떻게 신청해?', '비교과 프로그램 어디서 신청해?', '2학기 수강신청 언제야?'],
  admin: ['복학 신청 언제 해?', '국가장학금 기준 알려줘', '졸업유예 비용 얼마야?'],
}
const ASKED = { 졸업요건: ['컴공 23학번', '전자공학과 25학번'], 교양: ['18학번', '24학번'], '어떤 학사일정': ['기말고사', '여름방학', '수강신청 언제야?'] }

/** 답 아래에 이어서 물어볼 질문. 방금 한 질문은 뺀다. */
export function suggest(result, asked) {
  const list = result.route === 'ask' ? Object.entries(ASKED).find(([k]) => result.text.startsWith(k))?.[1] : NEXT[result.route]
  return (list ?? FIRST).filter((q) => q !== asked)
}
