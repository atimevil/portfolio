import type { Locale } from '@/lib/i18n'
import { SITE_URL } from '@/lib/site'

type Text = Record<Locale, string>

/** 아이콘: 그림 파일이거나, 로고가 없는 작업이면 색 바탕에 짧은 글자 */
export type DesktopIcon = { src: string; fit?: 'raw' | 'cover' } | { word: Text; color: string }

/**
 * 홈 바탕화면에 놓는 작업 하나. 짧은 문구만 여기 두고 자세한 내용은 /work/<slug>(content/items.json)에 있다.
 * 관리자 화면에서 숨긴 작업은 홈에서도 빠진다.
 */
export interface DesktopApp {
  id: string
  /** items.json의 프로젝트 주소. 등록하지 않은 작업이면 비운다. */
  slug?: string
  name: Text
  /** 아이콘 아래에 쓰는 짧은 이름 */
  short?: Text
  /** 창 이름표 오른쪽에 쓰는 말(없으면 headline) */
  when?: Text
  /** 창에 띄우는 그림. en은 영어 글자가 든 그림 */
  image?: { src: string; alt: Text; en?: string }
  headline: Text
  role: Text
  say: Text
  video?: { src: string; poster: string }
  /** 창 안에 바로 띄우는 실제 사이트 */
  live?: string
  /** 여는 버튼에 쓰는 말(없으면 '사이트 열기') */
  liveLabel?: Text
  /** 내려받기처럼 창 안에 띄울 수 없는 것 */
  action?: { label: Text; href: string }
  icon?: DesktopIcon
}

const same = (s: string): Text => ({ ko: s, en: s })
const figure = (name: string, ko: string, en: string) => ({
  src: `/home/figures/${name}.svg`,
  en: `/home/figures/${name}.en.svg`,
  alt: { ko, en },
})

/** 창으로 겹쳐 두는 대표 작업. 앞에 있는 것부터. */
export const DESKTOP_WINDOWS: DesktopApp[] = [
  {
    id: 'check-six',
    slug: 'ai-pilot',
    name: same('Check-Six'),
    headline: { ko: '290팀 중 8강', en: 'Top 8 of 290 teams' },
    role: { ko: 'AI Pilot 2026 장려상, 2인 팀 팀장', en: 'AI Pilot 2026 Honorable Mention, lead of a team of two' },
    say: {
      ko: '1:1 공중전에서 스스로 싸우는 AI 조종사입니다. 행동 트리와 강화학습 에이전트를 만들었습니다.',
      en: 'An AI pilot that dogfights on its own. I built its behavior tree and reinforcement learning agents.',
    },
    video: { src: '/videos/check-six.mp4', poster: '/home/shot-six.webp' },
  },
  {
    id: 'house',
    name: { ko: '청년주택 지도', en: 'Youth Housing Map' },
    headline: { ko: '흩어진 청년주택 공고를 지도 하나에', en: 'Youth housing listings on one map' },
    role: { ko: '혼자 만들어 운영 중', en: 'Built and run solo' },
    say: {
      ko: '기관마다 다른 엑셀, PDF, 게시판에서 공고를 읽어 옵니다. 매일 아침 자동으로 갱신됩니다.',
      en: 'Collects notices from each agency’s spreadsheets, PDFs and boards, and updates itself every morning.',
    },
    image: {
      src: '/home/shot-house.webp',
      alt: { ko: '전국 청년주택 공고를 지역별로 보여 주는 지도', en: 'Map of youth housing listings across Korea' },
    },
    live: '/house',
  },
  {
    id: 'gachi-haebom',
    slug: 'gachi-haebom',
    name: { ko: '가치해봄', en: 'Gachi Haebom' },
    headline: { ko: 'SUMTECH 2026 우수상', en: 'SUMTECH 2026 Excellence Award' },
    role: { ko: '5인 팀, 개발 전담', en: 'Sole developer in a team of five' },
    say: {
      ko: '공모전에 처음 나가는 사람끼리 10분 동안 익명으로 대화하고, 서로 고르면 팀이 됩니다. 이틀 만에 만들었습니다.',
      en: 'First-time contestants chat anonymously for ten minutes and team up if they pick each other. Built in two days.',
    },
    image: { src: '/home/shot-loop.webp', alt: { ko: '가치해봄 첫 화면', en: 'Gachi Haebom landing page' } },
    live: `${SITE_URL}/loop`,
  },
  {
    id: 'vocab-curator',
    slug: 'vocab-curator',
    name: same('VOCAB CURATOR'),
    headline: { ko: 'MABC 2026 결선', en: 'MABC 2026 finalist' },
    role: { ko: '2인 팀, 개발 전담', en: 'Sole developer in a team of two' },
    say: {
      ko: '영어 글과 내 상황을 넣으면, 지금 나에게 필요한 표현을 골라 단어장을 만들어 줍니다.',
      en: 'Give it an English text and your situation, and it builds a word list of the phrases you need.',
    },
    image: { src: '/home/shot-vocab.webp', alt: { ko: 'VOCAB CURATOR가 고른 표현 목록', en: 'Phrases picked by VOCAB CURATOR' } },
    live: '/vocab/index.html',
    liveLabel: { ko: '예시 열기', en: 'Open demo (Korean)' },
  },
]

/** 아이콘으로 꺼내 두는 나머지 작업. 누르면 창 하나에서 바꿔 보여 준다. */
export const DESKTOP_ICONS: DesktopApp[] = [
  {
    id: 'campus',
    name: { ko: '3D 캠퍼스', en: '3D Campus' },
    when: same('2026.12'),
    headline: { ko: '조선대 캠퍼스를 3D로', en: 'My university campus in 3D' },
    role: { ko: 'three.js, 공공데이터', en: 'three.js, public data' },
    say: {
      ko: '화면을 끌면 돌아가고, 계절과 시간도 바꿀 수 있습니다. 이 홈의 배경화면도 여기서 찍었습니다.',
      en: 'Drag to look around, or change the season and time of day. The wallpaper on this page comes from it.',
    },
    image: { src: '/home/bg-low.webp', alt: { ko: '봄 캠퍼스 3D 장면', en: 'The 3D campus in spring' } },
    live: '/campus/index.html',
    icon: { src: '/home/i-campus.jpg', fit: 'cover' },
  },
  {
    id: 'xycar',
    slug: 'xycar-autonomous',
    name: { ko: '자이카 자율주행', en: 'Xycar Autonomous Driving' },
    short: { ko: '자이카', en: 'Xycar' },
    when: same('2026.11'),
    headline: { ko: 'METAmobility 2026 금상', en: 'METAmobility 2026 Gold Award' },
    role: { ko: '3인 팀 팀장', en: 'Lead of a team of three' },
    say: {
      ko: '모형차가 스스로 트랙을 달립니다. 1~3바퀴는 영상 처리로, 4~5바퀴는 직접 학습시킨 AI 모델로 달려 5바퀴를 146초에 완주했습니다.',
      en: 'A model car drives itself around a track: image processing for laps 1–3, an AI model we trained for laps 4–5. Five laps in 146 seconds.',
    },
    image: { src: '/home/shot-xycar.webp', alt: { ko: '출발선에서 자이카 카메라가 본 신호등과 트랙', en: 'The traffic light and track seen by the car’s camera at the start line' } },
    icon: { src: '/home/i-xycar.jpg', fit: 'cover' },
  },
  {
    id: 'finbert',
    slug: 'finbert-vs-llm',
    name: { ko: 'FinBERT vs LLM 연구', en: 'FinBERT vs LLM Study' },
    short: same('FinBERT'),
    when: same('2026.01~02'),
    headline: { ko: 'KCC 2026 논문 게재', en: 'Published at KCC 2026' },
    role: { ko: '저자 6명 중 2저자', en: 'Second of six authors' },
    say: {
      ko: '글이 긍정인지 부정인지 가려내는 일을 금융 전용 모델 FinBERT와 LLM에 시켜 비교했습니다. UC 샌디에이고 퀄컴연구소 프로그램에서 한 연구입니다.',
      en: 'We compared FinBERT, a model built for finance, with LLMs at telling positive text from negative. Done in a Qualcomm Institute program at UC San Diego.',
    },
    image: figure('finbert-ssl-distribution', '학습 데이터 분포 그림', 'Training data distribution'),
    icon: { word: { ko: '논문', en: 'Paper' }, color: '#1d4ed8' },
  },
  {
    id: 'ctf-solver',
    slug: 'ctf-solver',
    name: same('CTF-Solver'),
    when: same('2025.09~11'),
    headline: { ko: 'GitHub 스타 73개', en: '73 GitHub stars' },
    role: { ko: '도구를 12개에서 52개로 늘림', en: 'Extended from 12 tools to 52' },
    say: {
      ko: 'LLM이 보안 도구를 골라 쓸 수 있게 해 주는 MCP 서버입니다. 공개 운영하던 때에는 한 달에 600번쯤 호출됐습니다.',
      en: 'An MCP server that gives an LLM security tools to choose from. While it was hosted publicly, it was called about 600 times a month.',
    },
    image: figure('ctf-solver-mcp', 'CTF-Solver 구조도', 'CTF-Solver architecture'),
    icon: { word: same('CTF'), color: '#9f1239' },
  },
  {
    id: 'chosun-insight',
    slug: 'chosun-insight',
    name: same('ChosunInsight'),
    when: same('2026.03~06'),
    headline: { ko: '테스트 질문 35개 중 31개 통과', en: 'Passes 31 of 35 test questions' },
    role: { ko: '학사 정보 RAG 챗봇', en: 'RAG chatbot for university rules' },
    say: {
      ko: '처음에는 6개만 통과했습니다. 옛 졸업 규정이 먼저 검색되던 문제를, 규정마다 적용 학번과 시행연도를 붙여 해결했습니다.',
      en: 'It started at 6. Outdated graduation rules kept ranking first, so I tagged each rule with the years it applies to.',
    },
    image: { src: '/home/shot-insight.webp', alt: { ko: 'ChosunInsight가 졸업 학점을 답한 화면', en: 'ChosunInsight answering a graduation credit question' } },
    live: '/insight/index.html',
    liveLabel: { ko: '예시 열기', en: 'Open demo (Korean)' },
    icon: { src: '/home/i-insight.png' },
  },
  {
    id: 'wallflow',
    slug: 'wallflow',
    name: same('Wallflow'),
    when: same('2026.09'),
    headline: { ko: '맥에서 쓰는 움직이는 배경화면', en: 'Live wallpapers for macOS' },
    role: same('Swift, Metal'),
    say: {
      ko: 'Wallpaper Engine 창작마당에 올라온 배경화면을 맥에서 찾아 내려받고 재생하는 앱입니다.',
      en: 'An app that finds, downloads and plays Wallpaper Engine Workshop wallpapers on a Mac.',
    },
    action: { label: { ko: '내려받기', en: 'Download' }, href: 'https://github.com/atimevil/wallpaper_mac/releases/latest' },
    icon: { src: '/home/i-wallflow.png', fit: 'raw' },
  },
  {
    id: 'ansmartfarm',
    slug: 'ansmartfarm',
    name: { ko: '안스마트팜', en: 'AN SmartFarm' },
    short: { ko: '안스마트팜', en: 'SmartFarm' },
    when: same('2026.07'),
    headline: { ko: '호남 IS 해커톤 장려상', en: 'Honam IS Hackathon Honorable Mention' },
    role: { ko: '5인 팀', en: 'Team of five' },
    say: {
      ko: '지도에 땅을 그리면 온실을 배치하고, 짓는 비용과 예상 소득을 공공데이터 단가로 계산해 줍니다.',
      en: 'Draw a plot on the map to get a greenhouse layout, build cost and expected income, based on public price data.',
    },
    image: { src: '/home/shot-farm.webp', alt: { ko: '안스마트팜 첫 화면', en: 'AN SmartFarm landing page' } },
    live: '/farm/index.html',
    icon: { src: '/home/i-farm.svg' },
  },
  {
    id: 'online-go',
    slug: 'online-go',
    name: { ko: '온라인 바둑', en: 'Online Go' },
    when: same('2026.06'),
    headline: { ko: '둘이서 실시간으로 두는 바둑', en: 'Play Go with a friend in real time' },
    role: same('Next.js, Supabase, KataGo'),
    say: {
      ko: '설치 없이 브라우저에서 두고, 끝나면 집을 세어 줍니다. 형세 판단은 바둑 AI인 KataGo가 합니다.',
      en: 'Play and score games in the browser. KataGo, a Go AI, judges the position.',
    },
    live: `${SITE_URL}/onlineGo`,
    icon: { src: '/home/i-go.png', fit: 'raw' },
  },
  {
    id: 'dari',
    slug: 'dari',
    name: { ko: '다리(DARI)', en: 'DARI' },
    short: { ko: '다리', en: 'DARI' },
    when: same('2026.06'),
    headline: { ko: '일본 유학 준비 도우미', en: 'Helps students get ready for Japan' },
    role: { ko: '1박 2일 해커톤', en: 'Overnight hackathon' },
    say: {
      ko: '학교와 비자 종류, 입국일을 넣으면 첫 학기까지 할 일을 AI가 정리해 줍니다. 필요한 서류와 현장에서 쓸 일본어도 알려 줍니다.',
      en: 'Enter your school, visa type and arrival date, and AI lists what to do up to the first semester, with the documents and Japanese phrases you need.',
    },
    image: { src: '/home/shot-dari.webp', alt: { ko: '다리 첫 화면', en: 'DARI landing page' } },
    icon: { src: '/home/i-dari.png' },
  },
  {
    id: 'deepvoice',
    slug: 'deepvoice-detector',
    name: { ko: '딥보이스 탐지', en: 'Deepvoice Detector' },
    short: { ko: '딥보이스', en: 'Deepvoice' },
    when: same('2025.04'),
    headline: { ko: '정보보안 공모전 우수상', en: 'Excellence Award, security software contest' },
    role: { ko: '백엔드 담당', en: 'Backend developer' },
    say: {
      ko: '통화 녹음을 올리면 어느 구간이 합성 음성 같은지 점수로 보여 주고, 통화 내용도 글로 옮겨 줍니다.',
      en: 'Upload a call recording to see how likely each part is a synthetic voice, along with a transcript.',
    },
    image: figure('deepvoice-redesign', '딥보이스 탐지 구조도', 'Deepvoice detector architecture'),
    icon: { word: { ko: '음성', en: 'Voice' }, color: '#6d28d9' },
  },
  {
    id: 'ipod',
    slug: 'ithmb-converter',
    name: { ko: 'iPod 사진 변환기', en: 'iPod Photo Converter' },
    short: same('iPod'),
    when: same('2026.03'),
    headline: { ko: 'iPod Classic에 남은 사진 되살리기', en: 'Rescues photos left on an iPod Classic' },
    role: same('Python, ONNX'),
    say: {
      ko: '기존 변환기가 유료라서 직접 만들었습니다. 변환은 여기서 바로 해 볼 수 있고, PC용은 사진을 1280×960으로 선명하게 키워 주기도 합니다.',
      en: 'The existing converter costs money, so I made my own. You can convert photos right here. The PC version also upscales them to 1280×960.',
    },
    image: { src: '/home/shot-ipod.webp', alt: { ko: 'iPod 파일에서 꺼낸 사진 목록', en: 'Photos recovered from iPod files' } },
    live: '/ipod/index.html',
    liveLabel: { ko: '변환기 열기', en: 'Open converter' },
    icon: { word: { ko: '사진', en: 'Photo' }, color: '#0f766e' },
  },
  {
    id: 'not-yet',
    slug: 'not-yet',
    name: same('Not-Yet'),
    when: same('2025.07'),
    headline: { ko: '화이트햇 스쿨 최종 프로젝트', en: 'WhiteHat School final project' },
    role: { ko: '팀 프로젝트, 개발 전담', en: 'Team project, sole developer' },
    say: {
      ko: 'LLM이 상황에 맞는 보안 도구를 스스로 골라 씁니다. 해킹 연습 사이트 드림핵의 웹 문제 10개 중 5개를 풀었습니다.',
      en: 'An LLM picks the right security tool for each step. It solved 5 of 10 web challenges on Dreamhack, a hacking practice site.',
    },
    image: figure('notyet-mcp', 'Not-Yet 구조도', 'Not-Yet architecture'),
    icon: { word: same('MCP'), color: '#3f3f46' },
  },
  {
    id: 'dreamhack',
    slug: 'dreamhack-mcp',
    name: same('Dreamhack MCP'),
    short: same('Dreamhack'),
    when: same('2025.05~06'),
    headline: { ko: '해킹 문제 준비 자동화', en: 'Automated setup for hacking challenges' },
    role: same('Python, FastMCP'),
    say: {
      ko: 'LLM이 해킹 연습 사이트 드림핵에서 문제를 찾아 내려받고, 내 컴퓨터에서 실행하는 것까지 해 줍니다.',
      en: 'It finds challenges on Dreamhack, a hacking practice site, downloads them and starts them on my machine.',
    },
    image: figure('dreamhack-mcp', 'Dreamhack MCP 구조도', 'Dreamhack MCP architecture'),
    icon: { word: same('DH'), color: '#b45309' },
  },
  {
    id: 'site',
    slug: 'portfolio-site',
    name: { ko: '이 사이트', en: 'This site' },
    when: same('2026~'),
    headline: { ko: '직접 만들어 운영하는 포트폴리오', en: 'A portfolio I built and host myself' },
    role: same('Next.js, Docker, Nginx'),
    say: {
      ko: '블로그와 갤러리, 글을 쓰는 관리자 화면까지 만들어 제 서버에 올렸습니다.',
      en: 'It includes a blog, a gallery and the admin pages I write in, all on my own server.',
    },
    image: figure('portfolio-stack', '사이트 구성도', 'Site stack'),
    icon: { src: '/home/i-site.svg', fit: 'raw' },
  },
  {
    id: 'pallow',
    slug: 'pallow',
    name: same('PALLOW'),
    when: same('2024.07~08'),
    headline: { ko: '지역과 MBTI로 친구를 추천하는 서비스', en: 'Friend matching by area and MBTI' },
    role: { ko: '5인 팀 팀장', en: 'Lead of a team of five' },
    say: {
      ko: '동네 모임을 만들고 채팅할 수 있습니다. 로그인과 친구 추천, 배포 자동화를 맡았습니다.',
      en: 'Create neighborhood meetups and chat. I handled sign-in, recommendations and automated deployment.',
    },
    image: figure('pallow-architecture', 'PALLOW 구조도', 'PALLOW architecture'),
    icon: { src: '/home/i-pallow.png', fit: 'cover' },
  },
]

/** 상장 사진. 저장소가 공개라 함께 받은 사람들의 이름은 지운 사본만 넣는다. */
export const CERTIFICATES: { src: string; prize: Text; field: Text }[] = [
  ['meta', '금상', 'Gold', '자율주행 대회', 'Self-driving'],
  ['startup', '최우수상', 'Top Excellence', '창업 아이디어', 'Startup ideas'],
  ['aichal', '최우수상', 'Top Excellence', 'AI 챌린지', 'AI Challenge'],
  ['sumtech', '우수상', 'Excellence', 'SUMTECH', 'SUMTECH'],
  ['llm', '우수상', 'Excellence', 'LLM 해커톤', 'LLM hackathon'],
  ['mirae', '우수상', 'Excellence', '정보보안 공모전', 'Security'],
  ['pilot', '장려상', 'Honorable', 'AI Pilot', 'AI Pilot'],
  ['is', '장려상', 'Honorable', '호남 IS', 'Honam IS'],
  ['camp', '장려상', 'Honorable', 'SW 집중캠프', 'SW camp'],
  ['itfest', '동상', 'Bronze', 'IT 페스티벌', 'IT Festival'],
].map(([file, ko, en, fieldKo, fieldEn]) => ({
  src: `/home/cert-${file}.webp`,
  prize: { ko, en },
  field: { ko: fieldKo, en: fieldEn },
}))

export const WALLPAPERS: { src: string; name: Text; dim?: boolean }[] = [
  { src: '/home/bg-snow.webp', name: { ko: '겨울', en: 'Winter' }, dim: true },
  { src: '/home/bg-low.webp', name: { ko: '봄', en: 'Spring' } },
  { src: '/home/bg-night.webp', name: { ko: '봄밤', en: 'Night' } },
  { src: '/home/bg-autumn.webp', name: { ko: '가을', en: 'Autumn' } },
]

/** 작업 주소로 홈에 쓰는 짧은 문구와 그림을 찾는다. 소개 카드와 작업 페이지가 같은 말을 쓰게 하려고 둔다. */
export const desktopApp = (slug: string) => [...DESKTOP_WINDOWS, ...DESKTOP_ICONS].find((a) => a.slug === slug)
