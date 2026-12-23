import Link from 'next/link'
import PrintButton from '@/components/home/PrintButton'
import { cleanEmail } from '@/lib/email'
import type { Locale } from '@/lib/i18n'
import { getSettings } from '@/lib/settings'
import s from './resume.module.css'

type Text = Record<Locale, string>
const same = (v: string): Text => ({ ko: v, en: v })

const UI = {
  ko: { name: '김지환 (foxibu)',
    back: '홈으로', pdf: 'PDF로 저장', role: 'AI 에이전트·LLM 서비스 개발, 컴퓨터공학과 4학년', intro: 'LLM과 AI 에이전트를 활용한 서비스를 만들고, 직접 서버에 올려 운영합니다.', blog: '블로그', main: '대표 프로젝트', other: '다른 프로젝트', awards: '수상', research: '연구', problem: '과제', did: '한 일', result: '결과', all: '수상과 활동 전체 보기' },
  en: { name: 'Jihwan Kim (foxibu)',
    back: 'Home', pdf: 'Save as PDF', role: 'AI agents and LLM services, fourth-year computer engineering student', intro: 'I build services with LLMs and AI agents, and host them on my own server.', blog: 'Blog (Korean)', main: 'Selected projects', other: 'More projects', awards: 'Awards', research: 'Research', problem: 'Goal', did: 'Work', result: 'Result', all: 'All awards and activities' },
}

const MAIN: { slug: string; name: Text; when: Text; problem: Text; did: Text; result: Text; image: string }[] = [
  {
    slug: 'ai-pilot',
    name: same('Check-Six'),
    when: { ko: '2026.09, 2인 팀 팀장', en: '2026.09, lead of a team of two' },
    problem: { ko: '1:1 공중전에서 스스로 싸우는 AI 조종사 만들기', en: 'Build an AI pilot that dogfights on its own' },
    did: { ko: 'AI는 어디로 날지만 정하고 조종은 제어기가 맡게 구조를 바꿈', en: 'Restructured it so the AI picks where to fly and a controller handles the flying' },
    result: { ko: '290팀 중 8강, 장려상(KAI 사장상)', en: 'Top 8 of 290 teams, Honorable Mention (KAI President’s Award)' },
    image: '/home/shot-six.webp',
  },
  {
    slug: 'gachi-haebom',
    name: { ko: '가치해봄', en: 'Gachi Haebom' },
    when: { ko: '2026.10, 5인 팀 개발 전담', en: '2026.10, sole developer in a team of five' },
    problem: { ko: '공모전에 처음 나가는 사람도 팀을 구할 수 있게 하기', en: 'Help first-time contestants find a team' },
    did: { ko: '10분 익명 대화로 팀을 만드는 서비스를 이틀 만에 개발', en: 'Built a service in two days that forms teams through ten-minute anonymous chats' },
    result: { ko: 'SUMTECH 해커톤 우수상, 지금도 운영 중', en: 'SUMTECH Hackathon Excellence Award, still running' },
    image: '/home/shot-loop.webp',
  },
  {
    slug: 'xycar-autonomous',
    name: { ko: '자이카 자율주행', en: 'Xycar Autonomous Driving' },
    when: { ko: '2026.11, 3인 팀 팀장', en: '2026.11, lead of a team of three' },
    problem: { ko: '신호등과 장애물이 있는 트랙을 모형차가 스스로 완주하게 하기', en: 'Get a model car around a track with traffic lights and obstacles, unaided' },
    did: { ko: '1~3바퀴는 영상 처리로, 4~5바퀴는 직접 학습시킨 AI 모델(E2E)로 주행', en: 'Image processing for laps 1–3, an end-to-end model we trained for laps 4–5' },
    result: { ko: '감점 포함 146초에 5바퀴 완주, 2위(금상)', en: 'Five laps in 146 seconds with penalties, second place (Gold Award)' },
    image: '/home/shot-xycar.webp',
  },
]

type Row = { when: string; name: Text; note: Text; href?: string; slug?: string }

const OTHER: Row[] = [
  { when: '2026.04~11', name: { ko: '계약똑똑', en: 'Contalk' }, note: { ko: '임대차 계약서 위험 분석, 5인 팀 팀장', en: 'Lease risk analysis, lead of a team of five' }, slug: 'contalk' },
  { when: '2026.10~', name: { ko: '청년주택 지도', en: 'Youth Housing Map' }, note: { ko: '전국 공고를 매일 자동 수집, 운영 중', en: 'Collects listings daily, still running' }, href: '/house' },
  { when: '2026.09', name: same('VOCAB CURATOR'), note: { ko: 'MABC 2026 결선', en: 'MABC 2026 finalist' }, slug: 'vocab-curator' },
  { when: '2026.09', name: same('Wallflow'), note: { ko: '움직이는 맥 배경화면 앱, 공개 배포', en: 'Live wallpaper app for macOS, released' }, slug: 'wallflow' },
  { when: '2026.03~06', name: same('ChosunInsight'), note: { ko: '학사 정보 RAG 챗봇', en: 'RAG chatbot for university rules' }, slug: 'chosun-insight' },
  { when: '2025.09~11', name: same('CTF-Solver'), note: { ko: '보안 도구 MCP 서버, GitHub 스타 80개 이상', en: 'MCP server for security tools, 80+ GitHub stars' }, slug: 'ctf-solver' },
]

const GOLD: Text = { ko: '금상', en: 'Gold Award' }
const TOP: Text = { ko: '최우수상', en: 'Top Excellence Award' }
const EXCELLENCE: Text = { ko: '우수상', en: 'Excellence Award' }
const HONORABLE: Text = { ko: '장려상', en: 'Honorable Mention' }

const AWARDS: Row[] = [
  { when: '2026.11', name: { ko: 'METAmobility 자율주행 자동차 경진대회', en: 'METAmobility Autonomous Vehicle Competition' }, note: GOLD },
  { when: '2026.10', name: { ko: 'SUMTECH 해커톤', en: 'SUMTECH Hackathon' }, note: EXCELLENCE },
  { when: '2026.09', name: { ko: '호남권 SW 창업 아이디어 경진대회', en: 'Honam SW Startup Idea Competition' }, note: TOP },
  { when: '2026.09', name: { ko: 'AI Pilot Top Gun Challenge (KAI 사장상)', en: 'AI Pilot Top Gun Challenge (KAI President’s Award)' }, note: HONORABLE },
  { when: '2026.09', name: { ko: 'SW멤버십 추계 집중캠프', en: 'SW Membership Autumn Camp' }, note: HONORABLE },
  { when: '2026.08', name: { ko: '호남권 SW중심대학 LLM 해커톤', en: 'Honam SW Universities LLM Hackathon' }, note: EXCELLENCE },
  { when: '2026.07', name: { ko: '호남 IS 해커톤', en: 'Honam IS Hackathon' }, note: HONORABLE },
  { when: '2025.11', name: { ko: 'IT Festival 아이디어 공모전', en: 'IT Festival Idea Contest' }, note: { ko: '동상', en: 'Bronze Award' } },
  { when: '2025.10~11', name: { ko: 'SW중심대학 AI 챌린지', en: 'SW University AI Challenge' }, note: TOP },
  { when: '2025.04', name: { ko: '제5회 미래와 소프트웨어 공모전', en: '5th Future and Software Contest' }, note: EXCELLENCE },
]

const RESEARCH: Row[] = [
  { when: '2026.06', name: { ko: 'KCC 2026 논문, FinBERT와 LLM 성능 비교', en: 'KCC 2026 paper comparing FinBERT and LLMs' }, note: { ko: '저자 6명 중 2저자', en: 'Second of six authors' } },
  { when: '2026.01~02', name: { ko: 'UC 샌디에이고 퀄컴연구소 AI 연구 프로그램', en: 'AI research program, Qualcomm Institute, UC San Diego' }, note: { ko: '수료', en: 'Completed' } },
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
            <h1>{ui.name}</h1>
            <p>{ui.role}</p>
            <p>{ui.intro}</p>
            {profile.skills.length > 0 && <p>{profile.skills.slice(0, 5).join(', ')}</p>}
          </div>
          <div className={s.links}>
            <PrintButton label={ui.pdf} className={s.pdf} />
            {mail && <a href={`mailto:${mail}`}>{mail}</a>}
            {profile.github && <a href={profile.github}>GitHub</a>}
            <Link href="/blog">{ui.blog}</Link>
            <Link href={en ? '/resume' : '/en/resume'} hrefLang={en ? 'ko' : 'en'}>
              {en ? '한국어' : 'English'}
            </Link>
          </div>
        </header>

        <h2>{ui.main}</h2>
        {MAIN.map((p) => (
          <article key={p.slug} className={s.project}>
            <img src={p.image} alt="" />
            <div>
              <h3>
                <Link href={`${base}/work/${p.slug}`}>{p.name[locale]}</Link> <span>{p.when[locale]}</span>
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
              </dl>
            </div>
          </article>
        ))}

        <h2>{ui.other}</h2>
        <ul>{rows(OTHER)}</ul>
        <h2>{ui.awards}</h2>
        <ul>{rows(AWARDS)}</ul>
        <h2>{ui.research}</h2>
        <ul>{rows(RESEARCH)}</ul>
        <p className={s.more}>
          <Link href={`${base}/about#awards`}>{ui.all}</Link>
        </p>
      </main>
    </div>
  )
}
