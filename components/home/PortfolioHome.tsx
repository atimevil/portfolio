import Link from 'next/link'
import LiveFrame from '@/components/home/LiveFrame'
import LoopVideo from '@/components/work/LoopVideo'
import { cleanEmail } from '@/lib/email'
import { localized, t, type Locale } from '@/lib/i18n'
import { getOrderedProjects, getProjectBySlug, getTimeline, projectSlug } from '@/lib/items'
import { byYear, JOURNEY, monthLabel, SIDE, type Entry } from '@/lib/journey'
import { splitTitle } from '@/lib/projectCard'
import { getSettings } from '@/lib/settings'
import s from './journey.module.css'

const UI = {
  ko: {
    title: '언제 무엇을 맡아 어떻게 풀었는지 적어 둡니다',
    intro: '컴퓨터공학과 4학년 foxibu입니다. AI로 움직이는 서비스를 만들고, 직접 서버에 올려 운영합니다.',
    hint: '화살표가 있는 줄을 누르면 화면과 과정이 열립니다.',
    resume: '이력서 보기',
    stuck: '막힌 점',
    did: '한 일',
    result: '결과',
    detail: '자세히 읽기',
    side: '그 밖에 만든 것',
    open: '여기서 써 보기',
    close: '닫기',
    tab: '새 탭에서 열기',
  },
  en: {
    title: 'What I took on, where it got stuck, and how I solved it',
    intro: 'I’m foxibu, a fourth-year computer engineering student. I build services that run on AI and host them on my own server.',
    hint: 'Lines with an arrow open to show the result and how it was made.',
    resume: 'View resume',
    stuck: 'Problem',
    did: 'What I did',
    result: 'Result',
    detail: 'Read more',
    side: 'Other projects',
    open: 'Try it here (Korean)',
    close: 'Close',
    tab: 'Open in a new tab',
  },
}

/** 홈은 연표다. 한 줄의 제목이 '내가 한 일'이고, 상은 그 일 옆에 붙는다. 문구는 lib/journey.ts. */
export default function PortfolioHome({ locale = 'ko' }: { locale?: Locale }) {
  const { profile } = getSettings()
  const ui = UI[locale]
  const base = locale === 'en' ? '/en' : ''
  const mail = cleanEmail(profile.email)
  const registered = new Map(getTimeline().map((i) => [i.id, i]))
  const shown = (e: Pick<Entry, 'slug' | 'item' | 'toggle'>) => {
    if (e.slug) return !!getProjectBySlug(e.slug)?.visible
    if (!e.item) return true
    const item = registered.get(e.item)
    return !!item && (!e.toggle || !!item.onHome)
  }

  // 관리자 화면에서 새로 올린 활동과 작업도 빠지지 않게 등록된 내용으로 채운다
  const items = new Set(JOURNEY.map((e) => e.item))
  const extra: Entry[] = getTimeline()
    .filter((i) => i.type === 'activity' && i.onHome && !items.has(i.id) && /^\d{4}/.test(i.year ?? ''))
    .map((i) => {
      const text = { ko: localized(i, 'title', 'ko').trim(), en: localized(i, 'title', 'en').trim() }
      return { item: i.id, from: i.year.match(/^\d{4}(\.\d{2})?/)![0], name: text, line: text }
    })
  const known = new Set([...JOURNEY, ...SIDE].map((e) => e.slug))
  const side = [
    ...getOrderedProjects()
      .filter((p) => !known.has(projectSlug(p)))
      .map((p) => {
        const [ko, en] = [splitTitle(p, 'ko'), splitTitle(p, 'en')]
        return { slug: projectSlug(p), href: undefined, name: { ko: ko.name, en: en.name }, what: { ko: ko.line ?? '', en: en.line ?? '' } }
      }),
    ...SIDE.filter(shown),
  ]
  const first = JOURNEY.find((e) => e.story && shown(e))

  return (
    <main id="main" tabIndex={-1} className={`${s.page} ${locale === 'en' ? s.en : ''}`}>
      <header className={s.head}>
        <div>
          <h1>{ui.title}</h1>
          <p>
            {ui.intro} <span>{ui.hint}</span>
          </p>
        </div>
        <div className={s.contact}>
          <Link className={s.solid} href={`${base}/resume`}>
            {ui.resume}
          </Link>
          {mail && <a href={`mailto:${mail}`}>{mail}</a>}
          {profile.github && <a href={profile.github}>GitHub</a>}
        </div>
      </header>

      {byYear([...JOURNEY.filter(shown), ...extra]).map(({ year, entries }) => (
        <section key={year} className={s.year}>
          <h2>{year}</h2>
          <ul>
            {entries.map((e) => (
              <li key={e.slug ?? e.item ?? e.name.en}>
                <Row e={e} locale={locale} open={e === first} base={base} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <section className={s.year}>
        <h2>{ui.side}</h2>
        <ul className={s.side}>
          {side.map((p) => (
            <li key={p.name.en}>
              <a href={p.href ?? `${base}/work/${p.slug}`}>{p.name[locale]}</a>
              <span>{p.what[locale]}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}

function Row({ e, locale, open, base }: { e: Entry; locale: Locale; open: boolean; base: string }) {
  const ui = UI[locale]
  const name = e.name[locale]
  const title = e.line?.[locale] ?? name
  const meta = [e.team?.[locale], e.prize?.contest[locale]].filter(Boolean)
  const main = !!e.story

  const head = (
    <>
      <time dateTime={e.from.replace('.', '-')}>{monthLabel(e, locale)}</time>
      <span className={s.text}>
        <strong>{!main && e.slug ? <Link href={`${base}/work/${e.slug}`}>{title}</Link> : title}</strong>
        {/* 활동 줄은 제목에 이름이 들어 있어 되풀이하지 않는다 */}
        {e.what && (
          <small>
            <b>{name}</b> {e.what[locale]}
          </small>
        )}
        {meta.length > 0 && (
          <small className={s.meta}>
            {meta.map((m) => (
              <span key={m}>{m}</span>
            ))}
          </small>
        )}
      </span>
      <span className={s.prize}>{e.prize && <b>{e.prize.name[locale]}</b>}</span>
    </>
  )
  if (!main) return <div className={s.line}>{head}</div>

  const figure = e.image!.endsWith('.svg')
  const src = figure && locale === 'en' ? e.image!.replace('.svg', '.en.svg') : e.image!
  const alt = locale === 'en' ? `${name} screen` : `${name} 화면`
  const steps = [
    [ui.stuck, e.story?.stuck],
    [ui.did, e.story?.did],
    [ui.result, e.story?.result],
  ] as const
  return (
    <details open={open} className={s.main}>
      <summary className={s.line}>
        {head}
        {!figure && <img className={s.thumb} src={src} alt="" loading="lazy" />}
        <svg className={s.arrow} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <path d="M3 6l5 5 5-5" />
        </svg>
      </summary>
      <div className={s.body}>
        {e.video ? (
          <LoopVideo src={e.video} poster={e.image} title={alt} labels={{ pause: t(locale, 'pause'), play: t(locale, 'play') }} className={s.shot} />
        ) : (
          <img className={`${s.shot} ${figure ? s.figure : ''}`} src={src} alt={alt} loading="lazy" />
        )}
        <div>
          <dl className={s.steps}>
            {steps.map(
              ([label, text]) =>
                text && (
                  <div key={label} className={label === ui.result ? s.result : undefined}>
                    <dt>{label}</dt>
                    <dd>{text[locale]}</dd>
                  </div>
                ),
            )}
          </dl>
          {e.slug && (
            <Link className={s.link} href={`${base}/work/${e.slug}`}>
              {ui.detail}
            </Link>
          )}
        </div>
        {e.live && (
          <div className={s.live}>
            <LiveFrame src={e.live} title={name} labels={{ open: ui.open, close: ui.close, tab: ui.tab }} />
          </div>
        )}
      </div>
    </details>
  )
}
