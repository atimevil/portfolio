import type { Locale } from '@/lib/i18n'

export type Text = Record<Locale, string>

/** 로고가 있으면 그림, 없으면 색 바탕에 짧은 글자 */
export type AppIcon = { src: string; fit?: 'raw' | 'cover' } | { word: Text; color: string }

/** 소개 카드에 쓰는 짧은 문구와 그림. 홈 연표는 lib/journey.ts, 자세한 내용은 /work/<slug>(content/items.json)에 있다. */
export interface AppCard {
  slug: string
  image?: { src: string }
  headline: Text
  say: Text
  video?: { poster: string }
  icon?: AppIcon
}

const same = (s: string): Text => ({ ko: s, en: s })

const APPS: AppCard[] = [
  {
    slug: 'contalk',
    headline: { ko: '계약서에서 위험한 조항 찾기', en: 'Finds risky clauses in a lease' },
    say: {
      ko: '임대차 계약서 사진을 올리면 불리한 조항과 관련 법 조문을 알려 줍니다. 5인 팀 팀장으로 만들어 공개했습니다.',
      en: 'Upload a photo of a lease and it points out unfavorable clauses with the law that applies. I led a team of five and released it.',
    },
    image: { src: '/home/shot-contalk.webp' },
  },
  {
    slug: 'ai-pilot',
    headline: { ko: '290팀 중 8강', en: 'Top 8 of 290 teams' },
    say: {
      ko: '1:1 공중전에서 스스로 싸우는 AI 조종사입니다. AI는 어디로 날지만 정하고 조종은 제어기가 맡습니다.',
      en: 'An AI pilot that dogfights on its own. The AI picks where to fly and a controller handles the stick.',
    },
    video: { poster: '/home/shot-six.webp' },
  },
  {
    slug: 'gachi-haebom',
    headline: { ko: 'SUMTECH 2026 우수상', en: 'SUMTECH 2026 Excellence Award' },
    say: {
      ko: '공모전에 처음 나가는 사람끼리 10분 동안 익명으로 대화하고, 서로 고르면 팀이 됩니다. 이틀 만에 만들었습니다.',
      en: 'First-time contestants chat anonymously for ten minutes and team up if they pick each other. Built in two days.',
    },
    image: { src: '/home/shot-loop.webp' },
  },
  {
    slug: 'vocab-curator',
    headline: { ko: 'MABC 2026 결선', en: 'MABC 2026 finalist' },
    say: {
      ko: '영어 글과 내 상황을 넣으면, 지금 나에게 필요한 표현을 골라 단어장을 만들어 줍니다.',
      en: 'Give it an English text and your situation, and it builds a word list of the phrases you need.',
    },
    image: { src: '/home/shot-vocab.webp' },
  },
  {
    slug: 'xycar-autonomous',
    headline: { ko: 'METAmobility 2026 금상', en: 'METAmobility 2026 Gold Award' },
    say: {
      ko: '모형차가 스스로 트랙을 달립니다. 1~3바퀴는 영상 처리로, 4~5바퀴는 직접 학습시킨 AI 모델로 달려 감점을 포함해 146초에 5바퀴를 완주했습니다.',
      en: 'A model car drives itself around a track: image processing for laps 1–3, an AI model we trained for laps 4–5. Five laps in 146 seconds, penalties included.',
    },
    image: { src: '/home/shot-xycar.webp' },
    icon: { src: '/home/i-xycar.jpg', fit: 'cover' },
  },
  {
    slug: 'finbert-vs-llm',
    headline: { ko: 'KCC 2026 논문 게재', en: 'Published at KCC 2026' },
    say: {
      ko: '글이 긍정인지 부정인지 가려내는 일을 금융 전용 모델 FinBERT와 LLM에 시켜 비교했습니다. UC 샌디에이고 퀄컴연구소 프로그램에서 한 연구입니다.',
      en: 'We compared FinBERT, a model built for finance, with LLMs at telling positive text from negative. Done in a Qualcomm Institute program at UC San Diego.',
    },
    icon: { word: { ko: '논문', en: 'Paper' }, color: '#1d4ed8' },
  },
  {
    slug: 'ctf-solver',
    headline: { ko: 'GitHub 스타 80개 이상', en: '80+ GitHub stars' },
    say: {
      ko: 'LLM이 보안 도구를 골라 쓸 수 있게 해 주는 MCP 서버입니다. 공개 운영하던 때에는 한 달에 600번쯤 호출됐습니다.',
      en: 'An MCP server that gives an LLM security tools to choose from. While it was hosted publicly, it was called about 600 times a month.',
    },
    icon: { word: same('CTF'), color: '#9f1239' },
  },
  {
    slug: 'chosun-insight',
    headline: { ko: '테스트 질문 35개 중 31개 통과', en: 'Passes 31 of 35 test questions' },
    say: {
      ko: '처음에는 6개만 통과했습니다. 옛 졸업 규정이 먼저 검색되던 문제를, 규정마다 적용 학번과 시행연도를 붙여 해결했습니다.',
      en: 'It started at 6. Outdated graduation rules kept ranking first, so I tagged each rule with the years it applies to.',
    },
    image: { src: '/home/shot-insight.webp' },
    icon: { src: '/home/i-insight.png' },
  },
  {
    slug: 'wallflow',
    headline: { ko: '맥에서 쓰는 움직이는 배경화면', en: 'Live wallpapers for macOS' },
    say: {
      ko: 'Wallpaper Engine 창작마당에 올라온 배경화면을 맥에서 찾아 내려받고 재생하는 앱입니다.',
      en: 'An app that finds, downloads and plays Wallpaper Engine Workshop wallpapers on a Mac.',
    },
    icon: { src: '/home/i-wallflow.png', fit: 'raw' },
  },
  {
    slug: 'ansmartfarm',
    headline: { ko: '호남 IS 해커톤 장려상', en: 'Honam IS Hackathon Honorable Mention' },
    say: {
      ko: '지도에 땅을 그리면 온실을 배치하고, 짓는 비용과 예상 소득을 공공데이터 단가로 계산해 줍니다.',
      en: 'Draw a plot on the map to get a greenhouse layout, build cost and expected income, based on public price data.',
    },
    image: { src: '/home/shot-farm.webp' },
    icon: { src: '/home/i-farm.svg' },
  },
  {
    slug: 'online-go',
    headline: { ko: '둘이서 실시간으로 두는 바둑', en: 'Play Go with a friend in real time' },
    say: {
      ko: '설치 없이 브라우저에서 두고, 끝나면 집을 세어 줍니다. 형세 판단은 바둑 AI인 KataGo가 합니다.',
      en: 'Play and score games in the browser. KataGo, a Go AI, judges the position.',
    },
    icon: { src: '/home/i-go.png', fit: 'raw' },
  },
  {
    slug: 'dari',
    headline: { ko: '일본 유학 준비 도우미', en: 'Helps students get ready for Japan' },
    say: {
      ko: '학교와 비자 종류, 입국일을 넣으면 첫 학기까지 할 일을 AI가 정리해 줍니다. 필요한 서류와 현장에서 쓸 일본어도 알려 줍니다.',
      en: 'Enter your school, visa type and arrival date, and AI lists what to do up to the first semester, with the documents and Japanese phrases you need.',
    },
    image: { src: '/home/shot-dari.webp' },
    icon: { src: '/home/i-dari.png' },
  },
  {
    slug: 'deepvoice-detector',
    headline: { ko: '정보보안 공모전 우수상', en: 'Excellence Award, security software contest' },
    say: {
      ko: '통화 녹음을 올리면 어느 구간이 합성 음성 같은지 점수로 보여 주고, 통화 내용도 글로 옮겨 줍니다.',
      en: 'Upload a call recording to see how likely each part is a synthetic voice, along with a transcript.',
    },
    icon: { word: { ko: '음성', en: 'Voice' }, color: '#6d28d9' },
  },
  {
    slug: 'ithmb-converter',
    headline: { ko: 'iPod Classic에 남은 사진 되살리기', en: 'Rescues photos left on an iPod Classic' },
    say: {
      ko: '기존 변환기가 유료라서 직접 만들었습니다. 변환은 여기서 바로 해 볼 수 있고, PC용은 사진을 1280×960으로 선명하게 키워 주기도 합니다.',
      en: 'The existing converter costs money, so I made my own. You can convert photos right here. The PC version also upscales them to 1280×960.',
    },
    image: { src: '/home/shot-ipod.webp' },
    icon: { word: { ko: '사진', en: 'Photo' }, color: '#0f766e' },
  },
  {
    slug: 'not-yet',
    headline: { ko: '화이트햇 스쿨 최종 프로젝트', en: 'WhiteHat School final project' },
    say: {
      ko: 'LLM이 상황에 맞는 보안 도구를 스스로 골라 씁니다. 해킹 연습 사이트 드림핵의 웹 문제 10개 중 5개를 풀었습니다.',
      en: 'An LLM picks the right security tool for each step. It solved 5 of 10 web challenges on Dreamhack, a hacking practice site.',
    },
    icon: { word: same('MCP'), color: '#3f3f46' },
  },
  {
    slug: 'dreamhack-mcp',
    headline: { ko: '해킹 문제 준비 자동화', en: 'Automated setup for hacking challenges' },
    say: {
      ko: 'LLM이 해킹 연습 사이트 드림핵에서 문제를 찾아 내려받고, 내 컴퓨터에서 실행하는 것까지 해 줍니다.',
      en: 'It finds challenges on Dreamhack, a hacking practice site, downloads them and starts them on my machine.',
    },
    icon: { word: same('DH'), color: '#b45309' },
  },
  {
    slug: 'portfolio-site',
    headline: { ko: '직접 만들어 운영하는 포트폴리오', en: 'A portfolio I built and host myself' },
    say: {
      ko: '블로그와 갤러리, 글을 쓰는 관리자 화면까지 만들어 제 서버에 올렸습니다.',
      en: 'It includes a blog, a gallery and the admin pages I write in, all on my own server.',
    },
    icon: { src: '/home/i-site.svg', fit: 'raw' },
  },
  {
    slug: 'pallow',
    headline: { ko: '지역과 MBTI로 친구를 추천하는 서비스', en: 'Friend matching by area and MBTI' },
    say: {
      ko: '동네 모임을 만들고 채팅할 수 있습니다. 로그인과 친구 추천, 배포 자동화를 맡았습니다.',
      en: 'Create neighborhood meetups and chat. I handled sign-in, recommendations and automated deployment.',
    },
    icon: { src: '/home/i-pallow.png', fit: 'cover' },
  },
]

/** 작업 주소로 짧은 문구와 그림을 찾는다. 관리자 화면에서 새로 등록한 작업은 없을 수 있다. */
export const appCard = (slug: string) => APPS.find((a) => a.slug === slug)
