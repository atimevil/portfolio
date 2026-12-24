import Link from 'next/link'
import PrintButton from '@/components/home/PrintButton'
import { DEGREE } from '@/components/about/AboutContent'
import { cleanEmail } from '@/lib/email'
import type { Locale } from '@/lib/i18n'
import { getSettings } from '@/lib/settings'
import { OWNER, SITE_NAME, SITE_URL } from '@/lib/site'
import s from './resume.module.css'

type Text = Record<Locale, string>
const same = (v: string): Text => ({ ko: v, en: v })
const bare = (url: string) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

const UI = {
  ko: { back: '홈으로', pdf: 'PDF로 저장', role: 'AI 에이전트·LLM 서비스 개발', intro: 'LLM과 AI 에이전트를 활용한 서비스를 만들고, 직접 서버에 올려 운영합니다.', blog: '블로그', edu: '학력', skills: '기술', main: '대표 프로젝트', other: '그 외 프로젝트', awards: '수상', research: '연구와 교육', problem: '목표', did: '한 일', result: '결과', tech: '기술', all: '수상 전체 보기' },
  en: { back: 'Home', pdf: 'Save as PDF', role: 'AI agents and LLM services', intro: 'I build services with LLMs and AI agents, and host them on my own server.', blog: 'Blog (Korean)', edu: 'Education', skills: 'Skills', main: 'Selected projects', other: 'More projects', awards: 'Awards', research: 'Research and training', problem: 'Goal', did: 'Work', result: 'Result', tech: 'Tech', all: 'All awards' },
}

// 아래 프로젝트에서 실제로 쓴 것만 적는다
const SKILLS: [Text, string][] = [
  [same('AI · LLM'), 'Python, PyTorch, Transformers, RAG, LangChain, MCP, ChromaDB'],
  [{ ko: '백엔드 · 웹', en: 'Backend · Web' }, 'FastAPI, Celery, Spring Boot, PostgreSQL, Redis, Next.js, React, TypeScript'],
  [{ ko: '배포', en: 'Deployment' }, 'Docker, Nginx, GitHub Actions, AWS, Oracle Cloud'],
  [{ ko: 'AI 도구', en: 'AI tools' }, 'Claude Code, OpenAI API, Claude API, Gemini API'],
]

type Project = { slug: string; name: Text; when: Text; problem: Text; did: Text; result: Text; tech: string; image: string; live?: string }

export const MAIN: Project[] = [
  {
    slug: 'contalk',
    name: { ko: '계약똑똑', en: 'Contalk' },
    when: { ko: '2026.04~11, 5인 팀 팀장', en: '2026.04–11, lead of a team of five' },
    problem: { ko: '임대차 계약서에서 불리한 조항을 찾아 근거 법령과 함께 알려 주기', en: 'Find unfavorable clauses in a lease and show the law behind them' },
    did: { ko: '계약서 글자 추출(OCR), 위험 등급 분류(KLUE-RoBERTa 재학습), 법령 검색(RAG)과 웹 화면을 Claude Code로 개발하고 배포', en: 'Built OCR, risk grading (retrained KLUE-RoBERTa), statute search (RAG) and the web app with Claude Code' },
    result: { ko: '직접 만든 테스트 계약서 19종 등급 모두 일치, 실제 사례 31건 중 20건에서 법령 조문 적중', en: 'Right grade on all 19 of our own test contracts, right statute in 20 of 31 real cases' },
    tech: 'FastAPI, Celery, PostgreSQL, ChromaDB, React, Docker',
    image: '/home/shot-contalk.webp',
    live: 'https://contalk.co.kr',
  },
  {
    slug: 'gachi-haebom',
    name: { ko: '가치해봄', en: 'Gachi Haebom' },
    when: { ko: '2026.10, 5인 팀 개발 전담', en: '2026.10, sole developer in a team of five' },
    problem: { ko: '공모전에 처음 나가는 사람도 팀을 구할 수 있게 하기', en: 'Help first-time contestants find a team' },
    did: { ko: '대기열, 10분 익명 대화방, 팀 확정까지 이틀 만에 Claude Code로 개발하고 발표', en: 'Built the queue, anonymous chats and team matching in two days with Claude Code, and gave the pitch' },
    result: { ko: 'SUMTECH 해커톤 우수상, 지금도 운영 중', en: 'SUMTECH Hackathon Excellence Award, still running' },
    tech: 'Next.js, TypeScript, Prisma, PostgreSQL, Docker',
    image: '/home/shot-loop.webp',
    live: '/loop',
  },
  {
    slug: 'ai-pilot',
    name: same('Check-Six'),
    when: { ko: '2026.06~09, 2인 팀 팀장', en: '2026.06–09, lead of a team of two' },
    problem: { ko: '1:1 공중전에서 스스로 싸우는 AI 조종사 만들기', en: 'Build an AI pilot that dogfights on its own' },
    did: { ko: 'AI는 어디로 날지만 정하고 조종은 제어기가 맡게 구조를 바꾸고, 코드와 평가 오류 17건을 찾아 수정', en: 'Had the AI pick only where to fly and a controller do the flying; fixed 17 code and evaluation errors' },
    result: { ko: '290팀 중 8강, 장려상(KAI 사장상)', en: 'Top 8 of 290 teams, Honorable Mention (KAI President’s Award)' },
    tech: 'Python, RLlib(PPO), Behavior Tree, Claude Code',
    image: '/home/shot-six.webp',
  },
  {
    slug: 'chosun-insight',
    name: same('ChosunInsight'),
    when: { ko: '2026.03~06, 5인 팀 RAG 엔진 담당', en: '2026.03–06, RAG engine in a team of five' },
    problem: { ko: '학번마다 다른 졸업 규정을 맞게 답하는 학사 챗봇 만들기', en: 'Build a chatbot that gets graduation rules right for each admission year' },
    did: { ko: '질문 의도에 따라 정해 둔 답, 문서 검색, 학교 사이트 검색으로 나누고 테스트 질문 35개를 만들어 점검', en: 'Routed questions by intent to prepared answers, document search or the university site, and wrote 35 test questions' },
    result: { ko: '테스트 질문 통과 35개 중 6개 → 31개(89%), 2026년 5월 공개', en: 'Test questions passed: 6 to 31 of 35 (89%), launched in May 2026' },
    tech: 'Python, FastAPI, LangChain, ChromaDB, BM25',
    image: '/home/shot-insight.webp',
  },
]

type Row = { when: string; name: Text; note: Text; href?: string; slug?: string }

export const OTHER: Row[] = [
  { when: '2026.12', name: { ko: '한국어 LLM 만들기', en: 'A Korean LLM from scratch' }, note: { ko: '맥북으로 직접 학습, 계산·단위 변환 80문항 2.5% → 75%', en: 'Trained on a MacBook, 2.5% → 75% on 80 arithmetic and unit questions' }, href: '/blog?tag=MLX' },
  { when: '2026.11', name: { ko: '자이카 자율주행', en: 'Xycar Autonomous Driving' }, note: { ko: '영상 처리와 AI 모델로 5바퀴 완주, 3인 팀 팀장', en: 'Five laps with image processing and an AI model, lead of three' }, slug: 'xycar-autonomous' },
  { when: '2026.10~', name: { ko: '청년주택 지도', en: 'Youth Housing Map' }, note: { ko: '전국 공고를 매일 자동 수집, 운영 중', en: 'Collects listings daily, still running' }, href: '/house' },
  { when: '2026.09', name: same('VOCAB CURATOR'), note: { ko: 'LLM 단어장 서비스, MABC 2026 결선', en: 'LLM vocabulary service, MABC 2026 finalist' }, slug: 'vocab-curator' },
  { when: '2025.09~11', name: same('CTF-Solver'), note: { ko: '보안 도구 MCP 서버, GitHub 스타 85개 이상', en: 'MCP server for security tools, 85+ GitHub stars' }, slug: 'ctf-solver' },
  { when: '2024.07~08', name: same('PALLOW'), note: { ko: '친구 추천 서비스, Spring Boot 백엔드, 5인 팀 팀장', en: 'Friend recommendation, Spring Boot backend, lead of five' }, slug: 'pallow' },
]

const GOLD: Text = { ko: '금상', en: 'Gold Award' }
const TOP: Text = { ko: '최우수상', en: 'Top Excellence Award' }
const EXCELLENCE: Text = { ko: '우수상', en: 'Excellence Award' }
const HONORABLE: Text = { ko: '장려상', en: 'Honorable Mention' }

// 한 장에 들어가게 큰 상만 두고 나머지는 소개 페이지로 보낸다
const AWARDS: Row[] = [
  { when: '2026.11', name: { ko: 'METAmobility 자율주행 자동차 경진대회', en: 'METAmobility Autonomous Vehicle Competition' }, note: GOLD },
  { when: '2026.10', name: { ko: 'SUMTECH 해커톤', en: 'SUMTECH Hackathon' }, note: EXCELLENCE },
  { when: '2026.09', name: { ko: '호남권 SW 창업 아이디어 경진대회', en: 'Honam SW Startup Idea Competition' }, note: TOP },
  { when: '2026.09', name: { ko: 'AI Pilot Top Gun Challenge (KAI 사장상)', en: 'AI Pilot Top Gun Challenge (KAI President’s Award)' }, note: HONORABLE },
  { when: '2026.08', name: { ko: '호남권 SW중심대학 LLM 해커톤', en: 'Honam SW Universities LLM Hackathon' }, note: EXCELLENCE },
  { when: '2025.10~11', name: { ko: 'SW중심대학 AI 챌린지', en: 'SW University AI Challenge' }, note: TOP },
  { when: '2025.04', name: { ko: '제5회 미래와 소프트웨어 정보보안 공모전', en: '5th Future & Software Information Security Contest' }, note: EXCELLENCE },
]

const RESEARCH: Row[] = [
  { when: '2026.06', name: { ko: 'KCC 2026 논문, FinBERT와 LLM 성능 비교', en: 'KCC 2026 paper comparing FinBERT and LLMs' }, note: { ko: '저자 6명 중 2저자', en: 'Second of six authors' }, slug: 'finbert-vs-llm' },
  { when: '2026.01~02', name: { ko: 'UC 샌디에이고 퀄컴연구소 AI 연구 프로그램', en: 'AI research program, Qualcomm Institute, UC San Diego' }, note: { ko: '교내 선발, 6주 과정 수료', en: 'Selected by my university, six weeks' } },
  { when: '2026.04~06', name: { ko: '인공지능 중급과정(AWS 클라우드 아키텍처)', en: 'AI Intermediate Course (AWS Cloud Architecture)' }, note: { ko: '160시간 수료', en: '160 hours' } },
  { when: '2025.03~09', name: { ko: '화이트햇 스쿨 3기', en: 'Whitehat School, cohort 3' }, note: { ko: '정보보안 교육 수료', en: 'Security training, completed' } },
]

/** 한 장짜리 이력서. 화면에서는 그림과 함께, 인쇄하면 A4 한 쪽으로 나온다. */
export default function Resume({ locale }: { locale: Locale }) {
  const { profile } = getSettings()
  const ui = UI[locale]
  const en = locale === 'en'
  const base = en ? '/en' : ''
  const mail = cleanEmail(profile.email)

  const rows = (list: Row[]) =>
    list.map((r) => {
      const href = r.href ?? (r.slug && `${base}/work/${r.slug}`)
      return (
        <li key={r.name.en} className={s.row}>
          <time>{r.when}</time>
          {href ? <a href={href}>{r.name[locale]}</a> : <span>{r.name[locale]}</span>}
          <em>{r.note[locale]}</em>
        </li>
      )
    })

  return (
    <div className={`bare-page ${s.root}`}>
      <main id="main" tabIndex={-1} className={s.page}>
        <Link className={s.back} href={base || '/'}>
          {ui.back}
        </Link>
        <header className={s.head}>
          <div>
            <h1>
              {OWNER[locale]} ({SITE_NAME})
            </h1>
            <p>{ui.role}</p>
            <p>{ui.intro}</p>
          </div>
          <div className={s.links}>
            <PrintButton label={ui.pdf} fileName={en ? `${OWNER.en} Resume` : `${OWNER.ko} 이력서`} className={s.pdf} />
            {mail && <a href={`mailto:${mail}`}>{mail}</a>}
            {profile.github && <a href={profile.github}>{bare(profile.github)}</a>}
            {/* 인쇄한 종이에서도 사이트를 찾아올 수 있게 주소를 적는다 */}
            <a className={s.paper} href={SITE_URL}>
              {bare(SITE_URL)}
            </a>
            <Link className={s.screen} href="/blog">
              {ui.blog}
            </Link>
            <Link className={s.screen} href={en ? '/resume' : '/en/resume'} hrefLang={en ? 'ko' : 'en'}>
              {en ? '한국어' : 'English'}
            </Link>
          </div>
        </header>

        <h2>{ui.edu}</h2>
        <ul>
          <li className={s.row}>
            <time>{DEGREE[locale].when}</time>
            <span>{DEGREE[locale].title}</span>
          </li>
        </ul>

        <h2>{ui.skills}</h2>
        <ul>
          {SKILLS.map(([label, list]) => (
            <li key={label.en} className={`${s.row} ${s.skill}`}>
              <span>{label[locale]}</span>
              <span>{list}</span>
            </li>
          ))}
        </ul>

        <h2>{ui.main}</h2>
        {MAIN.map((p) => (
          <article key={p.slug} className={s.project}>
            <img src={p.image} alt="" />
            <div>
              <h3>
                <Link href={`${base}/work/${p.slug}`}>{p.name[locale]}</Link> <span>{p.when[locale]}</span>
                {p.live && (
                  <a className={s.live} href={p.live}>
                    {bare(p.live.startsWith('/') ? SITE_URL + p.live : p.live)}
                  </a>
                )}
              </h3>
              <dl>
                <dt>{ui.problem}</dt>
                <dd>{p.problem[locale]}</dd>
                <dt>{ui.did}</dt>
                <dd>{p.did[locale]}</dd>
                <dt>{ui.result}</dt>
                <dd>
                  <b>{p.result[locale]}</b>
                </dd>
                <dt>{ui.tech}</dt>
                <dd>{p.tech}</dd>
              </dl>
            </div>
          </article>
        ))}

        <h2>{ui.other}</h2>
        <ul>{rows(OTHER)}</ul>
        <h2>{ui.research}</h2>
        <ul>{rows(RESEARCH)}</ul>
        <h2>{ui.awards}</h2>
        <ul>{rows(AWARDS)}</ul>
        <p className={s.more}>
          <Link href={`${base}/about#awards`}>{ui.all}</Link>
        </p>
      </main>
    </div>
  )
}
