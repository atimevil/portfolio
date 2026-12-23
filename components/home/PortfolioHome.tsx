import Link from 'next/link'
import LiveFrame from '@/components/home/LiveFrame'
import Room, { type Spot } from '@/components/home/Room'
import ProjectThumb from '@/components/about/ProjectThumb'
import LoopVideo from '@/components/work/LoopVideo'
import { appCard } from '@/lib/apps'
import { cleanEmail } from '@/lib/email'
import { localized, t, type Locale } from '@/lib/i18n'
import { getOrderedProjects, getProjectBySlug, getTimeline, projectSlug } from '@/lib/items'
import { byYear, JOURNEY, monthLabel, SIDE, type Entry } from '@/lib/journey'
import { MORE, PROPS, SCENES } from '@/lib/scenes'
import { splitTitle } from '@/lib/projectCard'
import { getSettings } from '@/lib/settings'
import { OWNER, SITE_NAME } from '@/lib/site'
import s from './journey.module.css'
import r from './room.module.css'

const UI = {
  ko: {
    student: '컴퓨터공학과 4학년',
    intro: 'AI로 움직이는 서비스를 만들고, 직접 서버에 올려 운영합니다.',
    touch: ['만든 작품을 방에 넣어 두었습니다.', '방 안의 물건을 눌러 보세요.'],
    skip: '프로젝트 목록 보기',
    room: '여우가 앉아 있는 방. 바닥 트랙을 모형차가 돌고, 책상에는 모니터 두 대가, 벽에는 화면판과 상장이 있습니다.',
    awards: '상장과 상패',
    me: '소개와 이력서',
    about: ['컴퓨터공학과 4학년입니다', '2027년 2월에 졸업합니다. 이론보다 실제로 해보며 이해하는 것을 좋아합니다.'],
    more: '소개 보기',
    mail: '메일 보내기',
    live: '직접 써 보기',
    running: '운영 중',
    mains: '대표 프로젝트',
    others: '그 밖의 프로젝트',
    all: '모두 보기',
    allHint: '수상과 활동까지 연도별로 적어 두었습니다.',
    resume: '이력서 보기',
    stuck: '막힌 점',
    did: '한 일',
    result: '결과',
    detail: '자세히 읽기',
    side: '따로 만든 것',
    open: '여기서 써 보기',
    close: '닫기',
    tab: '새 탭에서 열기',
  },
  en: {
    student: 'Senior in computer engineering',
    intro: 'I build services that run on AI and host them on my own server.',
    touch: ['My projects are in this room.', 'Pick anything in the room to open it.'],
    skip: 'See all projects',
    room: 'A room with a fox on a chair. A model car laps a track on the floor, two monitors sit on the desk, and a picture board and certificates hang on the wall.',
    awards: 'Awards',
    me: 'About me and resume',
    about: ['I’m a fourth-year computer engineering student', 'I graduate in February 2027. I learn by doing, more than by reading theory.'],
    more: 'More about me',
    mail: 'Email me',
    live: 'Try it (Korean)',
    running: 'live',
    mains: 'Main projects',
    others: 'More projects',
    all: 'Show everything',
    allHint: 'Every project, award and activity, year by year.',
    resume: 'View resume',
    stuck: 'Problem',
    did: 'What I did',
    result: 'Result',
    detail: 'Read more',
    side: 'Side projects',
    open: 'Try it here (Korean)',
    close: 'Close',
    tab: 'Open in a new tab',
  },
}

/**
 * 홈은 3D 방(장면 글은 lib/scenes.ts)이고, 끝에 연표(lib/journey.ts)가 이어진다.
 * 연표 한 줄의 제목이 '내가 한 일'이고, 상은 그 일 옆에 붙는다.
 */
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
  // 관리자 화면에서 숨긴 작업은 방에서도 장면과 이름표가 함께 빠진다
  const scenes = SCENES.filter((x) => shown(x.entry))
  const more = MORE.flatMap((name) => {
    const e: Pick<Entry, 'slug' | 'name' | 'what' | 'line' | 'team' | 'prize' | 'image' | 'live' | 'href'> | undefined = [...JOURNEY, ...SIDE].find((x) => x.name.ko === name)
    return e && shown(e) && !scenes.some((x) => x.entry === e) ? [e] : []
  })
  const spots: Record<string, Spot> = {
    ...Object.fromEntries(scenes.map((x) => [x.slot, { name: x.entry.name[locale], image: x.image ?? x.entry.image, video: x.entry.video }])),
    ...Object.fromEntries(
      PROPS.filter(shown).map((p) => {
        const scene = scenes.find((x) => x.entry.slug === p.slug)?.slot
        return [p.id, { name: p.name[locale], ...(scene ? { scene } : { href: `${base}/work/${p.slug}` }) }]
      }),
    ),
    fox: { name: ui.me },
    list: { name: ui.awards },
  }

  return (
    <main id="main" tabIndex={-1} className={`room-page ${r.room}`}>
      <Room spots={spots} label={ui.room} />

      <section data-scene="hero" className={r.hero}>
        <h1>{SITE_NAME}</h1>
        <p className={r.name}>
          <b>{OWNER[locale]}</b> {ui.student}
        </p>
        <p>{ui.intro}</p>
        <p className={r.touch}>
          <span>{ui.touch[0]}</span> {ui.touch[1]}
        </p>
        <div className={r.links} data-solid>
          <Link className={s.solid} href={`${base}/resume`}>
            {ui.resume}
          </Link>
          <a className={s.link} href="#projects">
            {ui.skip}
          </a>
        </div>
      </section>

      {scenes.map(({ slot, entry, running, ...text }) => (
        <section key={slot} data-scene={slot} className={r.stop}>
          <article className={r.card} data-solid>
            <h2>{text.title[locale]}</h2>
            <p className={r.who}>
              <b>{entry.name[locale]}</b> {[entry.team?.[locale], running && ui.running].filter(Boolean).join(', ')}
              {entry.prize && (
                <span className={s.prize}>
                  <b>{entry.prize.name[locale]}</b>
                </span>
              )}
            </p>
            <dl>
              {(
                [
                  [ui.stuck, text.stuck],
                  [ui.did, text.did],
                  [ui.result, text.result],
                ] as const
              ).map(([label, body]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{body[locale]}</dd>
                </div>
              ))}
            </dl>
            <p className={r.links}>
              {entry.slug && (
                <Link className={s.link} href={`${base}/work/${entry.slug}`}>
                  {ui.detail}
                </Link>
              )}
              {entry.live && (
                <a className={s.link} href={entry.live} target="_blank" rel="noopener noreferrer">
                  {ui.live}
                </a>
              )}
            </p>
          </article>
        </section>
      ))}

      <section data-scene="fox" className={r.stop}>
        <article className={r.card} data-solid>
          <h2>{ui.about[0]}</h2>
          <p className={r.who}>{ui.about[1]}</p>
          <p className={r.links}>
            <Link className={s.link} href={`${base}/resume`}>
              {ui.resume}
            </Link>
            <Link className={s.link} href={`${base}/about`}>
              {ui.more}
            </Link>
            {mail && (
              <a className={s.link} href={`mailto:${mail}`}>
                {ui.mail}
              </a>
            )}
          </p>
        </article>
      </section>

      <div id="projects" data-list data-solid className={r.list}>
        <div className={`${s.page} ${locale === 'en' ? s.en : ''}`}>
          {/* 방을 건너뛰고 바로 온 사람도 대표 작품을 볼 수 있게 이름만 다시 모은다 */}
          {scenes.length > 0 && (
            <>
              <h2 className={s.title}>{ui.mains}</h2>
              <ul className={s.mains}>
                {scenes.map(({ slot, entry, title }) => (
                  <li key={slot}>
                    <Link href={`${base}/work/${entry.slug}`}>{entry.name[locale]}</Link>
                    <p>{title[locale]}</p>
                    {entry.prize && (
                      <span className={s.prize}>
                        <b>{entry.prize.name[locale]}</b>
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2 className={s.title}>{ui.others}</h2>
          <ul className={s.cards}>
            {more.map((e) => {
              const card = (
                <>
                  <ProjectThumb app={e.slug ? appCard(e.slug) : undefined} thumbnail={e.image} name={e.name[locale]} locale={locale} />
                  <h3>{e.name[locale]}</h3>
                  <p>{(e.line ?? e.what)?.[locale]}</p>
                  {(e.team || e.prize) && (
                    <small>
                      {e.team?.[locale]}
                      {e.prize && (
                        <span className={s.prize}>
                          <b>{e.prize.name[locale]}</b>
                        </span>
                      )}
                    </small>
                  )}
                </>
              )
              return (
                <li key={e.name.en}>
                  {/* 상세 페이지가 없는 작업은 실제 화면으로 보낸다 */}
                  {e.slug ? <Link href={`${base}/work/${e.slug}`}>{card}</Link> : <a href={e.href ?? e.live}>{card}</a>}
                </li>
              )
            })}
          </ul>

          <details data-all className={s.all}>
            <summary>
              <span className={s.button}>
                {ui.all}
                <Arrow />
              </span>
              <span>{ui.allHint}</span>
            </summary>
            {byYear([...JOURNEY.filter(shown), ...extra]).map(({ year, entries }) => (
              <section key={year} className={s.year}>
                <h3>{year}</h3>
                <ul>
                  {entries.map((e) => (
                    <li key={e.slug ?? e.item ?? e.name.en}>
                      <Row e={e} locale={locale} base={base} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section className={s.year}>
              <h3>{ui.side}</h3>
              <ul className={s.side}>
                {side.map((p) => (
                  <li key={p.name.en}>
                    <a href={p.href ?? `${base}/work/${p.slug}`}>{p.name[locale]}</a>
                    <span>{p.what[locale]}</span>
                  </li>
                ))}
              </ul>
            </section>
          </details>
        </div>
      </div>
    </main>
  )
}

function Arrow() {
  return (
    <svg className={s.arrow} width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M3 6l5 5 5-5" />
    </svg>
  )
}

function Row({ e, locale, base }: { e: Entry; locale: Locale; base: string }) {
  const ui = UI[locale]
  const name = e.name[locale]
  const title = e.line?.[locale] ?? name
  const meta = [e.team?.[locale], e.prize?.contest[locale]].filter(Boolean)
  const main = !!e.story
  const href = e.slug ? `${base}/work/${e.slug}` : e.href

  const head = (
    <>
      <time dateTime={e.from.replace('.', '-')}>{monthLabel(e, locale)}</time>
      <span className={s.text}>
        <strong>{!main && href ? <Link href={href}>{title}</Link> : title}</strong>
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
    <details className={s.main}>
      <summary className={s.line}>
        {head}
        {!figure && <img className={s.thumb} src={src} alt="" loading="lazy" />}
        <Arrow />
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
