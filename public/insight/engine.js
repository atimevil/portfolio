// ChosunInsight 백엔드(handlers.py, site_link_resolver.py)에서 AI 없이 답하는 부분을 옮긴 것.
// 이어지는 질문을 읽는 standalone()과, 자료에 없는 학번·연도를 없다고 말하는 부분은 공개판에서 새로 썼다.
// 문서 검색(ChromaDB·BM25)과 GPT 답변, 교수진·전화번호·식단 안내는 없다.
import { POLICIES, REFERENCES, SITE_LINKS } from './data.js'

const NORMALIZE = {
  컴공: '컴퓨터공학과', 컴퓨터공학전공: '컴퓨터공학과', 소웨: '소프트웨어학부', 정통: '정보통신공학과', 정시모집: '정시',
  수시모집: '수시', 장학안내: '장학금', '장학 정보': '장학금', 졸업이수학점: '졸업학점', '졸업 요건': '졸업요건',
}
const RULES = Object.entries(NORMALIZE).map(([raw, to]) => [new RegExp(`(?<![\\p{L}\\p{N}_])${raw}(?![\\p{L}\\p{N}_])`, 'gu'), to])
export const normalize = (text) => RULES.reduce((s, [re, to]) => s.replace(re, to), String(text ?? ''))
const low = (text) => normalize(text).toLowerCase()
const hasAny = (text, words) => words.some((w) => text.includes(w))

const FOCUS = {
  컴퓨터공학과: ['컴퓨터공학과', '컴공', '컴퓨터공학전공'],
  인공지능학과: ['인공지능학과', '인공지능공학과'],
  정보통신공학과: ['정보통신공학과', '정보통신공학전공', '정통'],
  정보보안전공: ['정보보안전공', '정보보안학과'],
  모빌리티SW전공: ['모빌리티SW전공', '모빌리티SW'],
  전자공학과: ['전자공학과', '전자공학전공'],
  소프트웨어학부: ['소프트웨어학부', '소프트웨어', '소웨'],
  약학과: ['약학과'],
  간호학과: ['간호학과'],
  법학과: ['법학과'],
}

const TIME = ['언제', '날짜', '기간', '일정', '몇일', '며칠', '몇 월', '몇월']
const HOW = ['어떻게', '방법', '절차', '하는 법', '하는법', '신청', '어디', '경로', '방법', '해야', '하려', '하고', '예약', '접수', '들어가', '바로가기', '접속', '사이트', '시스템']
const CONTACT = ['전화', '전화번호', '연락처', '문의']
const PERSON = ['누구', '연구실', '연구분야', '전공분야', '담당', '교수진']

const THECHOA = 'https://thechoa.chosun.ac.kr/clientMain/a/t/main.do'
const PORTAL = [
  { terms: ['the조아', '더조아', 'thechoa', 'the 조아'], topic: 'THE조아', intro: 'THE조아는 아래 주소로 들어가면 됩니다.', path: `THE조아 바로가기: ${THECHOA}`, after: '로그인 후 상담, 비교과, 진로·취업 등 필요한 학생지원 메뉴를 선택하세요.', direct: true },
  { terms: ['평생지도교수', '지도교수상담', '교수상담'], topic: '평생지도교수상담', subject: '평생지도교수상담은', portal: 'THE조아', path: 'THE조아 로그인 > 학생상담 > 지도교수상담', after: '신청 후 상담 일정이나 처리 상태는 THE조아의 나의 상담내역에서 확인하세요.', direct: true },
  { terms: ['학생상담', '상담', '심리상담', '진로상담'], topic: '학생상담', subject: '학생상담은', portal: 'THE조아', path: 'THE조아 로그인 > 학생상담', after: '세부 상담 종류를 선택한 뒤 신청하거나 상담내역에서 진행 상태를 확인하세요.' },
  { terms: ['비교과', '비교과프로그램', '마일리지', '프로그램'], topic: '비교과 프로그램', subject: '비교과 프로그램은', portal: 'THE조아', path: 'THE조아 로그인 > 비교과 프로그램', after: '모집 중인 프로그램을 선택해 신청기간과 참여 조건을 확인하세요.' },
  { terms: ['수강신청'], topic: '수강신청', subject: '수강신청은', portal: '수강신청 시스템', path: '수강신청 시스템: https://s.chosun.ac.kr/', after: '학번과 비밀번호로 로그인한 뒤 수강신청 메뉴에서 신청하세요. 일정은 학사일정 또는 학사공지를 함께 확인하세요.', direct: true },
]

// 순서가 뜻을 가진다: 위에서부터 먼저 걸린 것을 쓴다(원본의 ENTITY_CATALOG와 같은 순서).
const ENTITIES = {
  THE조아: { aliases: ['the조아', '더조아', 'thechoa', 'the 조아'], domain: 'portal' },
  평생지도교수상담: { aliases: ['평생지도교수', '평생지도교수상담', '지도교수상담', '교수상담'], domain: 'portal' },
  학생상담: { aliases: ['학생상담', '상담', '심리상담', '진로상담', '상담내역', '교수님 상담'], domain: 'portal' },
  '비교과 프로그램': { aliases: ['비교과', '비교과프로그램', '비교과 프로그램', '마일리지', '프로그램'], domain: 'portal' },
  수강신청: { aliases: ['수강신청', '수강 신청', '강의 신청'], domain: 'calendar' },
  성적열람: { aliases: ['성적열람', '성적 열람', '성적조회', '성적 조회', '성적 확인'], domain: 'calendar' },
  기말고사: { aliases: ['기말고사', '기말'], domain: 'calendar' },
  중간고사: { aliases: ['중간고사', '중간'], domain: 'calendar' },
  개강: { aliases: ['개강'], domain: 'calendar' },
  종강: { aliases: ['종강'], domain: 'calendar' },
  방학: { aliases: ['방학', '여름방학', '겨울방학', '하계방학', '동계방학'], domain: 'calendar' },
  학사일정: { aliases: ['학사일정', '학사정보', '학사 정보'], domain: 'calendar' },
  교수진: { aliases: ['교수', '교수진', '전임교수', '교수님'], domain: 'faculty' },
  졸업요건: { aliases: ['졸업요건', '졸업학점', '졸업 이수', '이수학점', '전공학점'], domain: 'graduation' },
  교양교육과정: { aliases: ['교양교육과정', '교양과정', '함께형', '기초교양', '균형교양', '융합교양', '선택교양', '다른 교양'], domain: 'general' },
  학과소속: { aliases: ['단과대학', '소속', '어느 대학', '무슨 대학'], domain: 'none' },
  휴학: { aliases: ['휴학', '일반휴학', '군휴학', '휴학신청'], domain: 'admin' },
  복학: { aliases: ['복학', '복학신청', '군복학'], domain: 'admin' },
  장학: { aliases: ['장학', '장학금', '백악장학', '국가장학'], domain: 'admin' },
  학점교류: { aliases: ['학점교류', '교류수학', '타대학'], domain: 'admin' },
  학위취득유예: { aliases: ['졸업유예', '학위취득유예', '졸업유보'], domain: 'admin' },
  성적포기: { aliases: ['성적포기', '취득성적포기'], domain: 'none' },
  학식: { aliases: ['학식', '학생식당', '식단', '밥', '중식', '석식', '점심', '저녁', '기숙사 식당', '기숙사 식단'], domain: 'cafeteria' },
  축제: { aliases: ['축제', '대동제', '학교 축제', '조선대학교 축제', '라인업'], domain: 'fallback' },
  '오늘 날짜': { aliases: ['오늘 날짜', '오늘날짜', '오늘 며칠', '오늘 몇일', '오늘이 며칠', '현재 날짜', '지금 날짜'], domain: 'date' },
}
const CALENDAR = REFERENCES.academic_calendar_2026
for (const e of CALENDAR.events) {
  const entity = (ENTITIES[e.name] ??= { aliases: [], domain: 'calendar' })
  for (const a of [e.name, ...e.aliases]) if (!entity.aliases.includes(a)) entity.aliases.push(a)
}
const ENTITY_WORDS = Object.entries(ENTITIES).map(([name, e]) => [name, [name, ...e.aliases].map(low)])
export const findEntity = (text) => ENTITY_WORDS.find(([, words]) => hasAny(low(text), words))?.[0] ?? null

const years = (text) =>
  [...text.matchAll(/(\d{4})\s*학년도|(\d{4})\s*학년|(\d{4})\s*년|(\d{4})\s*학번|(?<!\d)(\d{2})\s*학번/g)]
    .map(([, a, b, c, d, short]) => (short ? (short > 50 ? 1900 : 2000) + Number(short) : Number(a ?? b ?? c ?? d)))
export const cohortOf = (text) => years(text).at(-1) ?? null

export function departmentOf(text) {
  const t = low(text)
  for (const [name, aliases] of Object.entries(FOCUS)) if (hasAny(t, aliases.map((a) => a.toLowerCase()))) return name
  return normalize(text).match(/([가-힣A-Za-z·]+(?:학과|전공|학부))/)?.[1] ?? ''
}

function intentOf(question) {
  const q = low(question)
  if (hasAny(q, HOW)) return 'how'
  if (hasAny(q, TIME)) return 'when'
  if (hasAny(q, CONTACT)) return 'contact'
  if (hasAny(q, PERSON)) return 'person'
  return 'general'
}

/* 학과 사이트 찾기 */
const LINK_WORDS = ['사이트', '홈페이지', '누리집', '링크', 'url', 'URL', '주소', '접속', '들어가', '바로가기', '찾아가', '방문']
const LINK_STOP = ['조선대학교', '조선대', '공식', '사이트', '홈페이지', '누리집', '링크', 'url', '주소', '알려줘', '알려', '뭐야', '어디야', '어디', '가르쳐줘', '바로가기', '페이지', '확인', '해줘', '좀', '관련', '대한']
const LINK_TARGET = ['학과', '학부', '대학', '전공', '사업단']
const PARTICLES = ['은', '는', '이', '가', '을', '를', '도', '과', '와', '에', '의', '요']
const squash = (text) => low(text).replace(/[^0-9a-z가-힣]+/g, '')

function siteAliases(site) {
  const set = new Set()
  const add = (v) => {
    v = v.trim()
    if (!v) return
    set.add(v)
    if (v.endsWith('대학') && v.length > 2) set.add(v.slice(0, -1))
  }
  add(site)
  site.split(/[()ㆍ·/]/).forEach(add)
  for (const [name, aliases] of Object.entries(FOCUS)) {
    const names = [name, ...aliases]
    if (names.some((n) => squash(site).includes(squash(n)))) names.forEach(add)
  }
  return [...set]
}
const SITE_RECORDS = SITE_LINKS.flatMap(([name, url]) => [...new Set(siteAliases(name).map(squash))].filter(Boolean).map((alias) => ({ name, url, alias })))
const isLinkRequest = (q) => hasAny(low(q), LINK_WORDS.map((w) => w.toLowerCase()))

function matchSites(question) {
  const query = [...LINK_WORDS, ...LINK_STOP].reduce((s, w) => s.replaceAll(squash(w), ''), squash(question))
  if (!query) return []
  const generic = new Set([...LINK_STOP, ...LINK_TARGET].map(squash))
  const tokens = new Set()
  for (const raw of low(question).match(/[0-9A-Za-z가-힣]+/g) ?? []) {
    const t = squash(raw)
    if (!t || generic.has(t)) continue
    tokens.add(t)
    for (const p of PARTICLES) if (t.endsWith(p) && t.length > p.length + 1) tokens.add(t.slice(0, -p.length))
  }
  for (const g of generic) tokens.delete(g)
  const exact = (a) => a === query || tokens.has(a) || PARTICLES.some((p) => query === a + p || tokens.has(a + p))
  const found = SITE_RECORDS.map((r) => ({
    ...r,
    score: exact(r.alias) ? 1000 + r.alias.length : Math.max(0, ...[...tokens].filter((t) => r.alias.includes(t)).map((t) => t.length)),
  })).filter((r) => r.score > 0)
  found.sort((a, b) => b.score - a.score || b.alias.length - a.alias.length)
  const top = found[0]?.score ?? 0
  const picked = []
  for (const r of found) {
    if (picked.some((p) => p.url === r.url) || (top >= 1000 && r.score !== top)) continue
    picked.push(r)
    if (top < 1000) break
  }
  return picked
}

function siteAnswer(q) {
  if (!isLinkRequest(q)) return null
  const sites = matchSites(q)
  if (sites.length) {
    const lines = ['확인된 조선대학교 학과/대학 사이트 링크입니다.', ...sites.slice(0, 8).map((s) => `- ${s.name}: ${s.url}`)]
    if (sites.length > 8) lines.push(`외 ${sites.length - 8}개 링크가 더 있습니다. 학과명을 더 구체적으로 입력하면 좁혀서 안내할 수 있습니다.`)
    return { route: 'site', text: lines.join('\n'), source: `학과·대학 사이트 ${SITE_LINKS.length}곳 목록` }
  }
  if (!hasAny(squash(q), LINK_TARGET.map(squash))) return null
  return { route: 'site', text: '확인된 학과/대학 사이트 링크 데이터에서 일치하는 항목을 찾지 못했습니다. 임의로 URL을 만들지 않겠습니다. 학과명이나 학부명을 정확히 입력해 주세요.', source: `학과·대학 사이트 ${SITE_LINKS.length}곳 목록` }
}

/* 학사일정 */
const day = (d) => d.split('-').map(Number)
export function dateRange(start, end) {
  const [y, m, d] = day(start)
  const [y2, m2, d2] = day(end)
  const from = `${y}년 ${m}월 ${d}일`
  if (start === end) return from
  if (y !== y2) return `${from}부터 ${y2}년 ${m2}월 ${d2}일까지`
  return m === m2 ? `${from}부터 ${d2}일까지` : `${from}부터 ${m2}월 ${d2}일까지`
}

function calendarAnswer(question) {
  const q = low(question).replace(/(기말|중간)(?!고사)/g, '$1고사').replace(/종강/g, '기말고사')
  const label = (e) => `${e.term ?? ''} ${e.name}`.trim()
  const lines = []
  const say = (text) => ({ route: 'calendar', text, source: CALENDAR.source })
  const year = question.match(/(?<!\d)(\d{4}|\d{2})\s*년/)?.[1]
  if (year && Number(year) % 100 !== CALENDAR.academic_year % 100) return say(`${CALENDAR.academic_year}학년도 일정만 있어서 ${year}년 일정은 답할 수 없습니다.`)
  // 자료에 2학기 것만 있는 일정
  const half = ['개강', '수강신청'].find((w) => q.includes(w))
  if (half && q.includes('1학기')) return say(`1학기 ${half} 날짜는 자료에 없습니다. 자료에 있는 것은 2학기 ${half} 날짜입니다.`)
  if (question.includes('종강')) lines.push('종강일은 자료에 따로 없어 기말고사 기간을 알려드립니다.')
  for (const [, m, d] of question.matchAll(/(\d{1,2})월\s*(\d{1,2})일/g)) {
    const date = `${CALENDAR.academic_year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
    const on = CALENDAR.events.filter((e) => e.start_date <= date && date <= e.end_date).map(label)
    if (on.length) lines.push(`- ${dateRange(date, date)} 일정: ${on.join(', ')}`)
  }
  const dated = lines.some((l) => l.startsWith('- '))
  const asked = question.match(/\d{1,2}월\s*\d{1,2}일/)?.[0]
  if (!dated) {
    const term = q.includes('2학기') ? '2학기' : q.includes('1학기') ? '1학기' : ''
    for (const e of CALENDAR.events) {
      if (term && e.term && e.term !== term) continue
      const vacation = e.name.endsWith('방학') && q.includes('방학') && !/여름|겨울|하계|동계/.test(q)
      if (vacation || hasAny(q, [e.name, ...e.aliases].map((a) => a.toLowerCase()))) lines.push(`- ${label(e)}: ${dateRange(e.start_date, e.end_date)}`)
    }
  }
  if (!lines.length) return asked ? say(`${asked}에는 자료에 있는 일정이 없습니다.`) : null
  if (half && !dated && !q.includes('2학기')) lines.push(`- 1학기 ${half}: 자료에 없음`)
  return { route: 'calendar', text: [...lines, '\n※ 학사일정은 학교 사정에 따라 변경될 수 있으니 정기적으로 확인해 주세요.'].join('\n'), source: CALENDAR.source }
}

/* 졸업 학점: 학과와 학번에 맞는 규정 가운데 가장 구체적이고 새로운 것 */
function inCohort(cohort, range) {
  const [from, to] = (range.match(/\d{4}/g) ?? []).map(Number)
  if (range.includes('~') && to) return from <= cohort && cohort <= to
  return range.includes('이후') ? cohort >= from : cohort === from
}
const NEWEST = CALENDAR.academic_year
function graduationAnswer(question) {
  const dept = departmentOf(question).toLowerCase()
  const cohort = cohortOf(question)
  if (!dept) return null
  const say = (text) => ({ route: 'graduation', text, source: POLICIES[0].source, url: POLICIES[0].source_url })
  // 원본은 '정보통신공학과'로 물으면 '정보통신공학전공' 규정을 못 찾았다. 자료에 적힌 별칭까지 본다.
  const own = POLICIES.filter((x) => [x.department, ...x.aliases].some((n) => low(n).includes(dept)))
  if (!own.length) return say(`${departmentOf(question)}의 졸업 규정은 이 공개판 자료에 없습니다. 컴퓨터공학과, 전자공학과, 정보통신공학과, 인공지능공학과, 정보보안전공, 모빌리티SW전공은 답할 수 있습니다.`)
  if (cohort > NEWEST) return say(`${cohort}학번의 규정은 아직 자료에 없습니다. ${NEWEST}학번까지 답할 수 있습니다.`)
  const [p] = own.filter((x) => (cohort ? inCohort(cohort, x.admission_cohort) : x.is_latest))
    .sort((a, b) => b.priority - a.priority || b.academic_year - a.academic_year)
  if (!p) return say(`${departmentOf(question)}의 ${cohort}학번 규정은 자료에 없습니다. 자료에 있는 것은 ${own.map((x) => x.admission_cohort).join(', ')} 규정입니다.`)
  const lines = [`[${p.department} ${p.admission_cohort} 졸업요건]`, '']
  if (p.minimum_total_credits) lines.push(`총 졸업이수학점: ${p.minimum_total_credits}학점`)
  if (p.single_major_credits) lines.push(`전공 이수학점: ${p.single_major_credits}학점`)
  if (p.general_education_credits) lines.push(`교양 이수학점: ${p.general_education_credits}학점`)
  if (p.special_integration) lines.push(`세부 구성: ${p.special_integration}`)
  if (p.note) lines.push(`참고 사항: ${p.note}`)
  return { route: 'graduation', text: lines.join('\n'), source: p.source, url: p.source_url }
}

/* 교양 이수 체계 */
function generalAnswer(question, department, cohort) {
  const c = cohort || 2024
  if (c < 2018 || c > NEWEST) return { route: 'general', text: `${c}학번의 교양 이수 체계는 자료에 없습니다. 2018학번부터 ${NEWEST}학번까지 답할 수 있습니다.`, source: '조선대학교 교양교육과정(2018~2024학년도)' }
  const year = c >= 2024 ? 2024 : c === 2023 ? 2023 : c >= 2021 ? 2021 : c === 2020 ? 2020 : c >= 2018 ? 2018 : 2024
  const ref = REFERENCES[`general_education_${year}`]
  const q = low(question)
  const named = (i) => q.includes(low(i.name))
  // 원본은 띄어쓰기까지 같아야 뺐다. '함께형교양 말고'처럼 붙여 써도 빠지게 띄어쓰기는 보지 않는다.
  const mentioned = (i) => squash(q).includes(squash(i.name.replace('교양', '')))
  const picked = hasAny(question, ['말고', '제외', '다른']) ? ref.items.filter((i) => !mentioned(i)) : ref.items.filter(named)
  const lines = [`[${department || '전체 학과'} ${ref.admission_cohort}]`, '', `최소 이수학점: ${ref.minimum_credits}학점`]
  for (const i of picked.length ? picked : ref.items) lines.push(`- ${i.name}: ${i.requirement}`)
  return { route: 'general', text: lines.join('\n'), source: ref.source }
}

function portalAnswer(question, entity, intent) {
  if (!['THE조아', '평생지도교수상담', '학생상담', '비교과 프로그램', '수강신청'].includes(entity)) return null
  if (intent !== 'how' && !(entity === 'THE조아' && intent === 'general')) return null
  const q = low(question)
  const r = PORTAL.find((x) => (x.topic === entity || hasAny(q, x.terms)) && !(x.topic === '수강신청' && hasAny(q, TIME)))
  if (!r) return null
  const intro = r.intro ?? `${r.direct ? '' : '정확한 메뉴명은 다를 수 있지만, '}${r.subject} ${r.portal}에서 확인/신청 가능합니다.`
  return { route: 'portal', text: `${intro}\n경로: ${r.path}\n${r.after}`, source: '학생지원 메뉴 경로표' }
}

const ADMIN = {
  leave_of_absence: { general: '일반휴학', military: '군휴학', reinstatement: '복학' },
  scholarship: { baegak_merit: '백악장학금(성적)', national: '국가장학금', welfare: '복지장학금' },
  credit_exchange: { qualification: '학점교류 자격', process: '학점교류 진행' },
  graduation_deferment: { qualification: '졸업유예 자격', fee: '졸업유예 비용' },
}
function adminAnswer(question) {
  const q = low(question)
  const topics = [['휴학', 'leave_of_absence'], ['복학', 'leave_of_absence'], ['장학', 'scholarship'], ['학점교류', 'credit_exchange'], ['유예', 'graduation_deferment'], ['졸업유보', 'graduation_deferment']]
  const keys = new Set(topics.filter(([w]) => q.includes(w)).map(([, k]) => k))
  // 원본은 문단만 이어 붙였다. 무엇에 대한 설명인지 알 수 있게 앞에 이름을 단다.
  const only = [['군휴학', ['military']], ['국가장학', ['national']], ['백악', ['baegak_merit']], ['휴학', ['general', 'military']], ['복학', ['reinstatement']]]
    .find(([w]) => q.includes(w) && !(q.includes('휴학') && q.includes('복학')))?.[1]
  const lines = [...keys].flatMap((k) => Object.entries(ADMIN[k]).filter(([part]) => !only || only.includes(part)).map(([part, name]) => `${name}: ${REFERENCES.academic_administration_info[k][part]}`))
  return lines.length ? { route: 'admin', text: lines.join('\n\n'), source: '조선대학교 학사규정 및 안내' } : null
}

const ask = (text) => ({ route: 'ask', text, source: '학과·학번에 따라 답이 달라 되물음' })

/** 질문 하나에 답한다. 규칙으로 답할 수 없으면 { route: 'none' | 'left-out' }. */
export function answer(question, now = new Date()) {
  const site = siteAnswer(question)
  if (site) return site

  const q = low(question)
  const flat = q.replaceAll(' ', '')
  const entity = findEntity(question)
  const department = departmentOf(question)
  const cohort = cohortOf(question)
  const general = flat.includes('교양') && hasAny(flat, ['이수체계', '교육과정', '교양과정', '영역', '함께형', '기초교양', '균형교양', '융합교양'])
  const credits = flat.includes('교양') && hasAny(flat, ['이수학점', '졸업이수학점', '몇학점'])
  const leftOut = (what) => ({ route: 'left-out', what })

  if (q.includes('교학팀') && hasAny(q, CONTACT)) return leftOut('전화번호')
  let domain = entity ? ENTITIES[entity].domain : 'none'
  if (flat.includes('졸업요건') && !department) return ask('졸업요건은 학과와 입학년도에 따라 달라요. 학과와 학번을 알려주시면 정확히 안내해 드릴게요.')
  if (general && !cohort) return ask('교양 이수 체계는 입학년도별로 달라요. 몇 학번 기준으로 안내해 드릴까요?')
  if (general) domain = 'general'
  else if ((credits && department && cohort) || (cohort && department && flat.includes('졸업요건'))) domain = 'graduation'
  else if (entity === '학사일정' && ['학사일정', '학사일정알려줘', '학사일정알려', '학사정보', '학사정보알려줘'].includes(flat))
    return ask('어떤 학사일정을 확인할까요? 예: 기말고사, 수강신청, 성적열람, 방학 일정')

  if (domain === 'none' && /\d{1,2}월\s*\d{1,2}일/.test(question)) domain = 'calendar'
  if (domain === 'faculty') return leftOut('교수진 정보')
  if (domain === 'cafeteria') return leftOut('식단')
  const found = {
    date: () => q.includes('오늘') && (q.includes('날짜') || q.includes('며칠')) && { route: 'date', text: `오늘 날짜는 ${seoul(now)}입니다. (한국 시간 기준)`, source: '한국 시간' },
    portal: () => portalAnswer(question, entity, intentOf(question)),
    // 수강신청은 '언제'면 학사일정, '어디서'면 신청 경로로 답한다. 원본에서는 이 구분을 AI가 했다.
    calendar: () => (entity === '수강신청' && portalAnswer(question, entity, intentOf(question))) || calendarAnswer(question),
    graduation: () => graduationAnswer(question),
    general: () => generalAnswer(question, department, cohort),
    admin: () => adminAnswer(question),
    fallback: () => ({ route: 'fallback', text: '축제는 공식 자료 확인이 필요한 항목입니다.\n축제 일정과 라인업은 매년 바뀌는 최신 공지성 정보라 조선대학교 공식 홈페이지 공지사항, 총학생회 공지, 학과/단과대 공지에서 확인해야 합니다.\n공식 홈페이지 주소: https://www3.chosun.ac.kr/chosun/217/subview.do', source: '매년 바뀌는 정보라 공식 안내로 연결' }),
  }[domain]?.()
  return found || { route: 'none' }
}

const seoul = (d) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Seoul', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(d).map((x) => [x.type, x.value]))
  return `${p.year}년 ${p.month}월 ${p.day}일`
}

/**
 * 이어지는 질문을 혼자서도 뜻이 통하는 질문으로 바꾼다. 원본에서는 AI가 하던 일이라, 여기서는 규칙으로 대신한다.
 * 앞 질문 "2023학번 컴퓨터공학과 졸업요건" + "2018학번은?" → "2018학번 컴퓨터공학과 졸업요건"
 * 무엇을 이어받을지 분명하지 않으면 질문을 그대로 둔다(엉뚱한 답보다 모른다고 하는 편이 낫다).
 */
export function standalone(question, previous) {
  if (!previous || isLinkRequest(question)) return question
  const { route, text = '' } = answer(previous)
  const own = findEntity(question)
  const dept = departmentOf(question)
  const cohort = cohortOf(question)
  const plain = question.replace(/^\s*(그럼|그러면|그리고|또)\s*/, '').replace(/\s*(은|는|요)?\s*[?!.]*\s*$/, '').trim()
  const about = (word) => route === word || (route === 'ask' && text.startsWith({ graduation: '졸업요건', general: '교양' }[word]))
  const join = (...words) => words.filter(Boolean).join(' ')
  const year = cohort ?? cohortOf(previous)

  if (route === 'site') return !own && plain && answer(`${plain} 사이트`).route === 'site' ? `${plain} 사이트` : question
  if (about('graduation') && (!own || own === '졸업요건') && (dept || cohort || /전공|교양/.test(question)))
    return join(year && `${year}학번`, dept || departmentOf(previous), '졸업요건')
  if (about('general')) {
    const except = hasAny(question, ['말고', '제외'])
    if (except || ((!own || own === '교양교육과정') && (dept || cohort))) return join(year && `${year}학번`, dept || departmentOf(previous), '교양 이수 체계', except && plain)
  }
  if ((route === 'calendar' || route === 'portal') && !own) {
    const topic = findEntity(previous)
    const term = question.match(/[12]학기/)?.[0]
    if (topic && term) return `${term} ${topic} 언제야?`
    if (topic && plain.length < 12 && hasAny(low(question), [...TIME, '어디', '어떻게'])) return `${topic} ${plain}`
  }
  return question
}
