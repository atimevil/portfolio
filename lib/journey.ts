import type { Text } from '@/lib/apps'
import { SITE_URL } from '@/lib/site'

/** 홈 연표의 한 줄. 역할과 숫자는 확인된 것만 적는다. */
export interface Entry {
  /** items.json의 프로젝트 주소. 관리자 화면에서 숨긴 작업은 홈에서도 빠진다. */
  slug?: string
  /** items.json의 활동 id. 관리자 화면에서 '홈에 올리기'를 켜도 두 번 나오지 않고, 활동을 지우면 줄도 빠진다. */
  item?: string
  /** 관리자 화면의 '홈에 올리기'를 끄면 이 줄도 빠진다. */
  toggle?: boolean
  /** 시작과 끝(YYYY.MM). 끝이 비면 그 달에 끝난 일, 'now'면 지금도 하는 일 */
  from: string
  to?: string
  name: Text
  what?: Text
  team?: Text
  /** 내가 한 일 한 문장. 줄의 제목이 된다. */
  line?: Text
  prize?: { name: Text; contest: Text }
  image?: string
  video?: string
  /** 작업 페이지 대신 글 목록으로 보낼 때 */
  href?: string
  /** 펼친 줄 안에서 바로 띄워 볼 수 있는 주소 */
  live?: string
  /** 줄을 펼치면 나오는 이야기. 있으면 대표 작업이다. */
  story?: { stuck: Text; did: Text; result: Text }
}

const same = (s: string): Text => ({ ko: s, en: s })
const GOLD: Text = { ko: '금상', en: 'Gold' }
const TOP: Text = { ko: '최우수상', en: 'Top Excellence' }
const EXCELLENCE: Text = { ko: '우수상', en: 'Excellence' }
const HONORABLE: Text = { ko: '장려상', en: 'Honorable Mention' }

export const JOURNEY: Entry[] = [
  {
    from: '2026.12',
    name: { ko: '한국어 LLM 만들기', en: 'A Korean LLM from scratch' },
    what: { ko: '맥북 한 대로 처음부터 학습시킨 언어 모델, 글 5편', en: 'A language model trained on one MacBook, in five posts (Korean)' },
    team: { ko: '개인 프로젝트', en: 'Solo' },
    line: { ko: '맥북으로 직접 학습시켜 계산과 단위 변환 80문항 정답률을 2.5%에서 75%로 올렸습니다', en: 'Trained it on a MacBook and raised its score on 80 arithmetic and unit questions from 2.5% to 75% (posts in Korean)' },
    image: '/home/shot-llm.webp',
    href: '/blog?tag=MLX',
  },
  {
    slug: 'xycar-autonomous',
    from: '2026.11',
    name: { ko: '자이카 자율주행', en: 'Xycar' },
    what: { ko: '트랙을 스스로 달리는 모형차', en: 'A model car that drives itself' },
    team: { ko: '3인 팀 팀장', en: 'Lead, team of 3' },
    line: { ko: '장애물을 보고도 부딪히던 원인을 찾아 고쳤습니다', en: 'Found and fixed the reason the car hit obstacles it could see' },
    prize: { name: GOLD, contest: { ko: 'METAmobility 자율주행 자동차 경진대회', en: 'METAmobility Autonomous Vehicle Competition' } },
    image: '/home/shot-xycar.webp',
    video: '/videos/xycar.mp4',
    story: {
      stuck: { ko: '거리 센서가 장애물을 잡는데도 차가 부딪혔습니다.', en: 'The distance sensors picked up obstacles, yet the car still hit them.' },
      did: {
        ko: '기본 프로그램이 앞뒤 센서를 번갈아 기다리느라 멈추는 것이 원인이었습니다. 앞뒤를 따로 읽고, 멈추면 다시 연결되도록 바꿨습니다.',
        en: 'The stock program stalled while waiting on the front and rear sensors in turn. I made it read them separately and reconnect if one stops.',
      },
      result: { ko: '감점을 포함해 146초에 5바퀴를 완주하고 2위를 했습니다.', en: 'Five laps in 146 seconds including penalties, second place.' },
    },
  },
  {
    slug: 'contalk',
    from: '2026.04',
    to: '2026.11',
    name: { ko: '계약똑똑', en: 'Contalk' },
    what: { ko: '임대차 계약서에서 위험한 조항을 찾아 주는 서비스', en: 'Finds risky clauses in a lease' },
    team: { ko: '5인 팀 팀장', en: 'Lead, team of 5' },
    line: { ko: 'AI가 위험하다고 한 조항이 정말 위험한지 확인했습니다', en: 'Checked whether the clauses the AI flagged were really risky' },
    image: '/home/shot-contalk.webp',
    live: 'https://contalk.co.kr',
    story: {
      stuck: { ko: '학습 데이터의 85%가 한 가지 등급으로 쏠려 정확도가 33%에 그쳤습니다.', en: '85% of the training data fell into one risk level, and accuracy was only 33%.' },
      did: {
        ko: '학습 데이터 7,471건의 등급을 다시 붙여 학습시키고, 테스트용 계약서 19종을 따로 만들어 답을 확인했습니다.',
        en: 'I had 7,471 training examples relabeled, retrained the model, and wrote 19 test contracts to check its answers.',
      },
      result: { ko: '테스트용 계약서 19종의 종류와 위험 등급을 모두 맞혔고, 지금 누구나 접속해 볼 수 있습니다.', en: 'It got the type and risk level right on all 19 test contracts, and the site is open to anyone.' },
    },
  },
  {
    item: '1793938410097',
    toggle: true,
    from: '2026.10',
    to: '2026.11',
    name: same('AI TOP 100'),
    line: { ko: 'AI TOP 100 본선 100명에 뽑혔습니다', en: 'Selected as one of 100 finalists in AI TOP 100' },
  },
  {
    slug: 'gachi-haebom',
    from: '2026.10',
    name: { ko: '가치해봄', en: 'Gachi Haebom' },
    what: { ko: '공모전에 처음 나가는 사람끼리 팀을 만드는 서비스', en: 'Team matching for first-time contestants' },
    team: { ko: '5인 팀, 개발과 발표', en: 'Developer and presenter, team of 5' },
    line: { ko: '처음 만난 사람도 10분 대화로 팀이 되게 만들었습니다', en: 'Turned a ten-minute chat between strangers into a team' },
    prize: { name: EXCELLENCE, contest: { ko: 'SUMTECH 해커톤', en: 'SUMTECH Hackathon' } },
    image: '/home/shot-loop.webp',
    live: `${SITE_URL}/loop`,
    story: {
      stuck: {
        ko: '팀원 모집글 33개를 열어 보니, 팀이 되기 전에 서로 알아볼 단계를 둔 글이 하나도 없었습니다.',
        en: 'Of 33 recruiting posts we opened, none gave people a way to get to know each other before teaming up.',
      },
      did: {
        ko: '주제 선정부터 함께하고 개발과 발표를 맡았습니다. 익명으로 10분 대화한 뒤 서로 고르면 팀이 되는 서비스를 이틀 만에 완성했습니다.',
        en: 'I helped choose the topic, then built and presented it. People chat anonymously for ten minutes and team up if they pick each other. It took two days.',
      },
      result: { ko: '우수상을 받았고 지금도 운영하고 있습니다.', en: 'It won an Excellence Award and is still running.' },
    },
  },
  {
    from: '2026.10',
    to: 'now',
    name: { ko: '청년주택 지도', en: 'Youth Housing Map' },
    what: { ko: '전국 청년주택 공고를 모은 지도', en: 'Youth housing listings across Korea' },
    team: { ko: '개인 프로젝트', en: 'Solo' },
    line: { ko: '흩어진 공고를 매일 아침 지도 하나에 모읍니다', en: 'Gathers scattered housing notices onto one map every morning' },
    image: '/home/shot-house.webp',
    live: '/house',
    story: {
      stuck: { ko: '공고가 기관마다 엑셀, PDF, 게시판으로 따로 올라옵니다.', en: 'Each agency posts notices its own way: spreadsheets, PDFs or web boards.' },
      did: { ko: '형식이 다른 공고를 읽어 한 지도에 모으고, 매일 자동으로 갱신되게 했습니다.', en: 'I read all those formats into one map and made it update itself every day.' },
      result: { ko: '지금도 운영하고 있습니다.', en: 'It is still running.' },
    },
  },
  {
    from: '2026.10',
    name: same('KRAFTON AI R&D Hackathon'),
    team: { ko: '개인전', en: 'Solo' },
    line: { ko: 'KRAFTON AI R&D 해커톤에서 종합 42위를 했습니다', en: 'Placed 42nd overall in the KRAFTON AI R&D Hackathon' },
  },
  {
    slug: 'ai-pilot',
    from: '2026.06',
    to: '2026.09',
    name: same('Check-Six'),
    what: { ko: '1:1 공중전에서 스스로 싸우는 AI 조종사', en: 'An AI pilot for one-on-one dogfights' },
    team: { ko: '2인 팀 팀장', en: 'Lead, team of 2' },
    line: { ko: 'AI가 조종간을 직접 잡는 대신, 어디로 날지만 정하게 바꿨습니다', en: 'Had the AI choose where to fly instead of moving the stick itself' },
    prize: { name: HONORABLE, contest: { ko: 'AI Pilot Top Gun Challenge (KAI 사장상)', en: 'AI Pilot Top Gun Challenge (KAI President’s Award)' } },
    image: '/home/shot-six.webp',
    video: '/videos/check-six.mp4',
    story: {
      stuck: { ko: 'AI에게 비행기 날개까지 직접 움직이게 했더니 성능이 나오지 않았습니다.', en: 'Letting the AI move the control surfaces directly did not work well.' },
      did: {
        ko: 'AI는 목표 지점과 속도만 정하고 조종은 별도 제어기가 맡도록 구조를 바꿨습니다. Claude Code와 교전 기록을 분석해, 성능을 막던 조준 회전 제한도 찾아 풀었습니다.',
        en: 'I changed it so the AI only sets a target point and speed, and a separate controller flies the plane. Going through battle logs with Claude Code, I also found and removed a limit on aiming speed that was holding it back.',
      },
      result: { ko: '교전이 끝났을 때 남은 체력 차이가 32%에서 41%로 늘었고, 290팀 중 8강에 들었습니다.', en: 'The health margin at the end of a fight rose from 32% to 41%, and we reached the top 8 of 290 teams.' },
    },
  },
  {
    from: '2026.09',
    name: { ko: '여록', en: 'Yeorok' },
    what: { ko: '유물을 단서로 푸는 문화유산 추리 게임', en: 'A heritage detective game with real artifacts as clues' },
    team: { ko: '팀에서 기획과 시연 영상 담당', en: 'Team project: concept and demo video' },
    line: { ko: '유물 추리 게임을 함께 기획하고 시연 영상을 만들었습니다', en: 'Helped design an artifact detective game and made its demo video' },
    prize: { name: TOP, contest: { ko: '호남권 SW 창업 아이디어 경진대회', en: 'Honam SW Startup Idea Competition' } },
  },
  {
    from: '2026.09',
    name: same('ReSync'),
    what: { ko: '복학을 앞둔 학생의 복습 계획을 짜 주는 서비스', en: 'Review plans for students returning from leave' },
    team: { ko: '4인 팀, 개발 전담', en: 'Sole developer, team of 4' },
    line: { ko: '개발을 전담해 AI 평가에서 만점을 받았습니다', en: 'Built it as the sole developer and got full marks in the AI evaluation' },
    prize: { name: HONORABLE, contest: { ko: 'SW멤버십 추계 집중캠프', en: 'SW Membership Autumn Camp' } },
  },
  {
    slug: 'vocab-curator',
    item: 'a12',
    from: '2026.09',
    name: same('VOCAB CURATOR'),
    what: { ko: '나에게 필요한 영어 표현만 골라 주는 단어장', en: 'A word list picked for you' },
    team: { ko: '2인 팀, 개발 전담', en: 'Sole developer, team of 2' },
    line: { ko: '자꾸 깨지던 단어장 파일을, 형식부터 다시 정해 고쳤습니다', en: 'Fixed word lists that kept breaking by redefining their format' },
    prize: { name: { ko: '결선', en: 'Finalist' }, contest: same('MABC 2026') },
  },
  {
    from: '2026.08',
    name: { ko: '팀 궁합 분석기', en: 'Team Chemistry' },
    what: { ko: '설문으로 팀원 성향과 궁합을 알려 주는 서비스', en: 'Shows how a team fits together from a survey' },
    team: { ko: '팀에서 통합과 배포 담당', en: 'Team project: integration and deployment' },
    line: { ko: '백엔드와 프론트엔드를 합치고 배포했습니다', en: 'Joined the server and the interface, then deployed it' },
    prize: { name: EXCELLENCE, contest: { ko: '호남권 SW중심대학 LLM 해커톤', en: 'Honam SW Universities LLM Hackathon' } },
  },
  {
    slug: 'ansmartfarm',
    from: '2026.07',
    name: { ko: '안스마트팜', en: 'AN SmartFarm' },
    what: { ko: '스마트팜 배치와 비용을 미리 계산해 주는 서비스', en: 'Plans a greenhouse and its cost' },
    team: { ko: '5인 팀', en: 'Team of 5' },
    line: { ko: '금액은 코드가 계산하고, AI는 설명만 쓰게 나눴습니다', en: 'Let code work out the money and left only the explaining to AI' },
    prize: { name: HONORABLE, contest: { ko: '호남 IS 해커톤', en: 'Honam IS Hackathon' } },
  },
  {
    from: '2026.07',
    name: { ko: '삼성 SCPC AI 챌린지', en: 'Samsung SCPC AI Challenge' },
    team: { ko: '개인전', en: 'Solo' },
    line: { ko: '삼성 SCPC AI 챌린지 1차 예선에서 640팀 중 4위를 했습니다', en: 'Placed 4th of 640 in round one of the Samsung SCPC AI Challenge' },
  },
  {
    item: 'a1',
    from: '2026.07',
    name: { ko: 'AI·SW중심대학 디지털 경진대회', en: 'AI·SW Universities Digital Competition' },
    team: { ko: '팀장', en: 'Lead' },
    line: { ko: 'AI·SW중심대학 디지털 경진대회에서 269팀 중 28위를 했습니다', en: 'Placed 28th of 269 in the AI·SW Universities Digital Competition' },
  },
  {
    slug: 'chosun-insight',
    from: '2026.03',
    to: '2026.06',
    name: same('ChosunInsight'),
    what: { ko: '학교 규정과 일정을 답해 주는 챗봇', en: 'A chatbot for university rules and dates' },
    team: { ko: '5인 팀, 검색·답변(RAG) 담당', en: 'Answer engine, team of 5' },
    line: { ko: '옛날 졸업 규정으로 답하던 챗봇을 바로잡았습니다', en: 'Corrected a chatbot that answered from outdated graduation rules' },
    image: '/home/shot-insight.webp',
    live: '/insight/index.html',
    story: {
      stuck: { ko: '졸업 요건을 물으면 옛 규정이 먼저 검색돼 틀린 답이 나왔습니다.', en: 'Questions about graduation pulled up old rules first, so the answers were wrong.' },
      did: {
        ko: '규정마다 적용 학번과 시행 연도를 붙였습니다. 고친 것이 맞는지 볼 테스트 질문 35개도 직접 만들었습니다.',
        en: 'I tagged each rule with the years it applies to, and wrote 35 test questions to check the fix.',
      },
      result: { ko: '테스트 질문 통과가 35개 중 6개에서 31개로 늘었습니다.', en: 'It went from passing 6 of the 35 questions to 31.' },
    },
  },
  {
    slug: 'finbert-vs-llm',
    item: 'a3',
    from: '2026.01',
    to: '2026.06',
    name: { ko: 'FinBERT와 LLM 비교 연구', en: 'FinBERT vs LLM study' },
    what: { ko: '글의 긍정·부정을 분류하는 AI 비교', en: 'Comparing AI at reading sentiment' },
    team: { ko: '저자 6명 중 2저자', en: 'Second of six authors' },
    line: { ko: '실험을 돌리고 논문 투고까지 이어 갔습니다', en: 'Ran the experiments and saw the paper through to submission' },
    prize: { name: { ko: '논문', en: 'Paper' }, contest: { ko: '한국정보과학회 KCC 2026', en: 'KCC 2026' } },
    image: '/home/figures/finbert-ssl-distribution.svg',
    story: {
      stuck: { ko: '금융 분야 글로 학습한 AI가 일반 리뷰도 잘 분류하는지 확인해야 했습니다.', en: 'We needed to know if an AI trained on financial text could also read everyday reviews.' },
      did: {
        ko: 'UC 샌디에이고 퀄컴연구소 연수에서 시작했습니다. 논문에 실린 실험을 돌리고 영문 초록을 썼고, 연수가 끝난 뒤에도 원고 교정과 투고를 맡았습니다.',
        en: 'It began in a Qualcomm Institute program at UC San Diego. I ran the experiments in the paper, wrote the English abstract, and handled revisions and submission after the program ended.',
      },
      result: { ko: '한국정보과학회 학술대회(KCC 2026)에 실렸습니다.', en: 'Published at KCC 2026, a Korean computer science conference.' },
    },
  },
  {
    slug: 'ctf-solver',
    from: '2025.09',
    to: '2025.11',
    name: same('CTF-Solver'),
    what: { ko: 'AI가 보안 도구를 골라 쓰게 해 주는 서버', en: 'Gives an AI security tools to choose from' },
    team: { ko: '개인 프로젝트', en: 'Solo' },
    line: { ko: '도구 12개짜리 공개 서버를 Claude Code로 52개까지 넓혀 공개했습니다', en: 'Grew an open-source server from 12 tools to 52 with Claude Code and released it' },
  },
  {
    from: '2025.11',
    name: same('Auto Sec'),
    what: { ko: '보안 점검을 자동으로 돕는 비서', en: 'An assistant that automates security checks' },
    team: { ko: '2인 팀, 아이디어와 발표', en: 'Idea and presentation, team of 2' },
    line: { ko: '보안 점검 비서 아이디어를 내고 발표했습니다', en: 'Came up with a security assistant idea and pitched it' },
    prize: { name: { ko: '동상', en: 'Bronze' }, contest: { ko: '조선대 IT Festival 아이디어 공모전', en: 'Chosun University IT Festival Idea Contest' } },
  },
  {
    from: '2025.10',
    to: '2025.11',
    name: { ko: '균열 탐지 모델', en: 'Crack detection model' },
    what: { ko: '사진에서 균열을 찾는 AI', en: 'Finds cracks in photos' },
    team: { ko: '팀에서 모델 담당', en: 'Team project: model' },
    line: { ko: '연산량 제한 500M 안에 모델을 499.5M으로 맞췄습니다', en: 'Fit the model into a 500M compute limit at 499.5M' },
    prize: { name: TOP, contest: { ko: '조선대 SW중심대학 AI 챌린지', en: 'Chosun University AI Challenge' } },
  },
  {
    item: 'a11',
    from: '2025.03',
    to: '2025.09',
    name: { ko: '화이트햇 스쿨 3기', en: 'WhiteHat School' },
    line: { ko: '화이트햇 스쿨에서 7개월 동안 보안을 배웠습니다', en: 'Spent seven months studying security at WhiteHat School' },
  },
  {
    slug: 'not-yet',
    from: '2025.07',
    name: same('Not-Yet'),
    what: { ko: 'AI가 상황에 맞는 보안 도구를 고르는 서버', en: 'An AI that picks security tools for the situation' },
    team: { ko: '팀에서 개발 전담', en: 'Team project: sole developer' },
    line: { ko: 'AI가 보안 도구를 골라 쓰게 해, 해킹 연습 문제 10개 중 5개를 풀었습니다', en: 'Let an AI choose its own security tools; it solved 5 of 10 practice challenges' },
  },
  {
    slug: 'deepvoice-detector',
    from: '2025.04',
    name: { ko: '딥보이스 탐지', en: 'Deepvoice Detector' },
    what: { ko: '통화 녹음에서 합성 음성을 찾는 서비스', en: 'Finds synthetic voices in call recordings' },
    team: { ko: '팀에서 백엔드 담당', en: 'Team project: server' },
    line: { ko: '음성을 올리면 판정 결과가 화면에 나오도록 서버를 만들었습니다', en: 'Built the server that returns a verdict on an uploaded recording' },
    prize: { name: EXCELLENCE, contest: { ko: '미래와 소프트웨어 정보보안 공모전', en: 'Future & Software Security Contest' } },
  },
  {
    slug: 'pallow',
    from: '2024.07',
    to: '2024.08',
    name: same('PALLOW'),
    what: { ko: '지역과 MBTI로 친구를 추천하는 서비스', en: 'Friend matching by area and MBTI' },
    team: { ko: '5인 팀 팀장', en: 'Lead, team of 5' },
    line: { ko: '로그인과 친구 추천, 자동 배포를 맡았습니다', en: 'Built sign-in, friend recommendations and automated deployment' },
  },
]

/** 연표 아래에 따로 모아 두는 개인 작업 */
export const SIDE: { slug?: string; href?: string; name: Text; what: Text }[] = [
  { slug: 'wallflow', name: same('Wallflow'), what: { ko: '맥에서 쓰는 움직이는 배경화면 앱', en: 'Live wallpapers for macOS' } },
  { slug: 'online-go', name: { ko: '온라인 바둑', en: 'Online Go' }, what: { ko: '둘이서 실시간으로 두는 바둑', en: 'Play Go with a friend in real time' } },
  { href: '/campus', name: { ko: '3D 캠퍼스', en: '3D Campus' }, what: { ko: '돌려 보는 조선대 캠퍼스', en: 'My university campus in 3D' } },
  { slug: 'ithmb-converter', name: { ko: 'iPod 사진 변환기', en: 'iPod Photo Converter' }, what: { ko: '옛 iPod에 남은 사진 꺼내기', en: 'Rescues photos left on an old iPod' } },
  { slug: 'dari', name: { ko: '다리(DARI)', en: 'DARI' }, what: { ko: '일본 유학 준비 도우미', en: 'Helps students get ready for Japan' } },
  { slug: 'dreamhack-mcp', name: same('Dreamhack MCP'), what: { ko: '해킹 문제 준비 자동화', en: 'Automated setup for hacking challenges' } },
  { slug: 'portfolio-site', name: { ko: '이 사이트', en: 'This site' }, what: { ko: '글과 갤러리까지 직접 만들어 운영', en: 'Built and hosted by me, blog included' } },
]

const end = (e: Entry) => (e.to === 'now' ? e.from : (e.to ?? e.from))

/** 끝난 때가 가까운 것부터. 같은 달이면 대표 작업을 먼저 둔다. */
export function byYear(entries: Entry[]): { year: string; entries: Entry[] }[] {
  const sorted = [...entries].sort((a, b) => end(b).localeCompare(end(a)) || Number(!!b.story) - Number(!!a.story))
  return [...new Set(sorted.map((e) => end(e).slice(0, 4)))].map((year) => ({ year, entries: sorted.filter((e) => end(e).startsWith(year)) }))
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function monthLabel(e: Entry, locale: 'ko' | 'en'): string {
  const m = (v: string) => Number(v.slice(5))
  const [a, b] = [m(e.from), e.to && e.to !== 'now' ? m(e.to) : null]
  if (e.from.length < 7) return ''
  if (locale === 'en') return MONTHS[a - 1] + (e.to === 'now' ? ' – now' : b ? `–${MONTHS[b - 1]}` : '')
  return e.to === 'now' ? `${a}월~` : b ? `${a}~${b}월` : `${a}월`
}
