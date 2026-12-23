'use client'

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import Link from 'next/link'
import { CERTIFICATES, WALLPAPERS, type DesktopApp, type DesktopIcon } from '@/lib/desktop'
import type { Locale } from '@/lib/i18n'
import s from './desktop.module.css'

const UI = {
  ko: {
    role: 'AI 에이전트·LLM 서비스 개발',
    intro: '컴퓨터공학과 4학년입니다. 만든 서비스는 직접 서버에 올려 운영합니다.',
    resume: '이력서 보기',
    icons: '프로젝트',
    awards: '상장',
    awardsSum: '금상 1, 최우수상 2, 우수상 3',
    awardsNote: '팀원 이름은 가렸습니다.',
    awardsAll: '수상과 활동 전체 보기',
    wallpaper: '배경',
    tidy: '창 정리하기',
    open: '사이트 열기',
    how: '만든 과정',
    loading: '사이트 여는 중',
    pause: '일시정지',
    play: '재생',
    menu: '메뉴',
    skip: '본문으로 건너뛰기',
  },
  en: {
    role: 'AI agents and LLM services',
    intro: 'Fourth-year computer engineering student. I host what I build on my own server.',
    resume: 'View resume',
    icons: 'Projects',
    awards: 'Awards',
    awardsSum: '1 Gold, 2 Top Excellence, 3 Excellence',
    awardsNote: 'Teammates’ names are hidden.',
    awardsAll: 'All awards and activities',
    wallpaper: 'Wallpaper',
    tidy: 'Tidy windows',
    open: 'Open site (Korean)',
    how: 'How I built it',
    loading: 'Opening the site',
    pause: 'Pause',
    play: 'Play',
    menu: 'Menu',
    skip: 'Skip to content',
  },
}

/** 아이콘을 누를 때마다 내용이 바뀌는 창. 창 수가 늘지 않게 이 칸 하나를 돌려 쓴다. */
const SLOT = 'slot'
const AWARDS = 'awards'

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max)

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (notify) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', notify)
      return () => list.removeEventListener('change', notify)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

function useClock(locale: Locale): string {
  return useSyncExternalStore(
    (notify) => {
      const timer = setInterval(notify, 10_000)
      return () => clearInterval(timer)
    },
    () =>
      new Date().toLocaleString(locale === 'en' ? 'en-US' : 'ko-KR', {
        month: locale === 'en' ? 'short' : 'long',
        day: 'numeric',
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
      }),
    () => '',
  )
}

interface Props {
  locale: Locale
  name: string
  mail: string | null
  github: string | null
  links: { href: string; label: string }[]
  windows: DesktopApp[]
  icons: DesktopApp[]
  /** 상장은 없지만 홈에 올리기로 한 활동 */
  activities: string[]
}

export default function DesktopHome({ locale, name, mail, github, links, windows, icons, activities }: Props) {
  const ui = UI[locale]
  const en = locale === 'en'
  const big = useMedia('(min-width: 861px)')
  const still = useMedia('(prefers-reduced-motion: reduce)')
  const clock = useClock(locale)

  const tidyOrder = [SLOT, ...windows.map((w) => w.id).reverse()]
  /** 뒤에서 앞 순서. 마지막이 맨 앞 창이다. */
  const [order, setOrder] = useState(tidyOrder)
  const [picked, setPicked] = useState(AWARDS)
  /** 한 번이라도 앞으로 꺼낸 창 — 그때부터 실제 사이트를 띄운다 */
  const [opened, setOpened] = useState<string[]>([])
  const [moved, setMoved] = useState<Record<string, { x: number; y: number }>>({})
  const [dragging, setDragging] = useState<string | null>(null)
  const [wallpaper, setWallpaper] = useState(0)
  const [playChoice, setPlayChoice] = useState<boolean | null>(null)

  const slotRef = useRef<HTMLElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const drag = useRef<{ x: number; y: number; ox: number; oy: number; min: { x: number; y: number }; max: { x: number; y: number }; far: boolean } | null>(null)
  const justDragged = useRef(false)

  const front = order[order.length - 1]
  const playing = playChoice ?? !still
  const videoShown = !big || !!windows.find((w) => w.id === front)?.video

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (playing && videoShown) void video.play().catch(() => {})
    else video.pause()
  }, [playing, videoShown])

  function bringFront(id: string) {
    setOrder((o) => [...o.filter((x) => x !== id), id])
    setOpened((o) => (o.includes(id) ? o : [...o, id]))
  }

  function pick(id: string) {
    setPicked(id)
    bringFront(SLOT)
    if (!big) requestAnimationFrame(() => slotRef.current?.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' }))
  }

  const bar = (id: string, title: string, note: string) => (
    <button
      type="button"
      className={s.bar}
      onClick={() => {
        if (justDragged.current) justDragged.current = false
        else if (big && id !== front) bringFront(id)
      }}
      onPointerDown={(e: ReactPointerEvent<HTMLButtonElement>) => {
        justDragged.current = false
        if (!big || id !== front || e.button !== 0) return
        const at = moved[id] ?? { x: 0, y: 0 }
        e.currentTarget.setPointerCapture(e.pointerId)
        // 이름표가 메뉴에 가리거나 화면 밖으로 다 나가지 않게, 옮길 수 있는 범위를 미리 정한다
        const box = e.currentTarget.getBoundingClientRect()
        drag.current = {
          x: e.clientX,
          y: e.clientY,
          ox: at.x,
          oy: at.y,
          min: { x: at.x + 160 - box.right, y: at.y + 40 - box.top },
          max: { x: at.x + window.innerWidth - 160 - box.left, y: at.y + window.innerHeight - box.bottom },
          far: false,
        }
      }}
      onPointerMove={(e) => {
        const d = drag.current
        if (!d) return
        const dx = e.clientX - d.x
        const dy = e.clientY - d.y
        if (!d.far && Math.hypot(dx, dy) < 5) return
        d.far = true
        setDragging(id)
        setMoved((m) => ({ ...m, [id]: { x: clamp(d.ox + dx, d.min.x, d.max.x), y: clamp(d.oy + dy, d.min.y, d.max.y) } }))
      }}
      onPointerUp={() => {
        justDragged.current = !!drag.current?.far
        drag.current = null
        setDragging(null)
      }}
      onPointerCancel={() => {
        drag.current = null
        setDragging(null)
      }}
    >
      {title}
      {note && <span>{note}</span>}
    </button>
  )

  const frame = (id: string) => {
    const depth = order.indexOf(id)
    const at = moved[id]
    return {
      className: [s.w, id === front && s.front, id === dragging && s.drag, id === SLOT && s.slot].filter(Boolean).join(' '),
      style: { '--d': depth, '--x': `${at?.x ?? 0}px`, '--y': `${at?.y ?? 0}px`, zIndex: depth + 1 } as CSSProperties,
    }
  }
  /** 가려진 창 안의 링크에는 키보드 포커스가 가지 않게 한다 */
  const hidden = (id: string) => big && id !== front

  const actions = (app: DesktopApp) => {
    const main = app.live ? { label: app.liveLabel?.[locale] ?? ui.open, href: app.live } : app.action && { label: app.action.label[locale], href: app.action.href }
    return (
      <div className={s.act}>
        {main && (
          <a className={s.go} href={main.href}>
            {main.label}
          </a>
        )}
        {app.slug && (
          <Link className={main ? undefined : s.go} href={`${en ? '/en' : ''}/work/${app.slug}`}>
            {ui.how}
          </Link>
        )}
      </div>
    )
  }

  const showcase = (app: DesktopApp, id: string) => (
    <>
      <div className={s.media} inert={hidden(id)}>
        {app.image && (
          <img src={app.image.src} alt={app.image.alt[locale]} />
        )}
        {app.video && (
          <>
            <video ref={videoRef} src={app.video.src} poster={app.video.poster} muted loop playsInline preload="metadata" aria-hidden="true" tabIndex={-1} />
            <button type="button" onClick={() => setPlayChoice(!playing)}>
              {playing ? ui.pause : ui.play}
            </button>
          </>
        )}
        {app.live && big && opened.includes(id) && <LiveSite key={app.id} src={app.live} title={app.name[locale]} loading={ui.loading} />}
      </div>
      <div className={s.txt} inert={hidden(id)}>
        <div>
          <h2>{app.headline[locale]}</h2>
          <p>{app.role[locale]}</p>
        </div>
        <p>{app.say[locale]}</p>
        {actions(app)}
      </div>
    </>
  )

  const app = icons.find((a) => a.id === picked)
  const paper = WALLPAPERS[wallpaper]

  return (
    <div
      className={`bare-page ${s.root}`}
      style={{ '--paper': `${paper.dim ? 'linear-gradient(#0d183266,#0d183266),' : ''}url(${paper.src})` } as CSSProperties}
    >
      <a href="#main" className={s.skip}>
        {ui.skip}
      </a>
      <nav className={s.menu} aria-label={ui.menu}>
        <b>{name}</b>
        {links.map((l) => (
          <Link key={l.href} href={l.href}>
            {l.label}
          </Link>
        ))}
        {github && (
          <a href={github} className={s.wide}>
            GitHub
          </a>
        )}
        <span className={s.papers} role="group" aria-label={ui.wallpaper}>
          <span aria-hidden="true">{ui.wallpaper}</span>
          {WALLPAPERS.map((w, i) => (
            <button key={w.src} type="button" aria-pressed={i === wallpaper} onClick={() => setWallpaper(i)}>
              {w.name[locale]}
            </button>
          ))}
        </span>
        {big && Object.keys(moved).length > 0 && (
          <button
            type="button"
            className={s.tidy}
            onClick={() => {
              setMoved({})
              setOrder(tidyOrder)
            }}
          >
            {ui.tidy}
          </button>
        )}
        <Link href={en ? '/' : '/en'} hrefLang={en ? 'ko' : 'en'} className={s.lang}>
          {en ? '한국어' : 'English'}
        </Link>
        <time className={s.clock}>{clock}</time>
      </nav>

      <main id="main" tabIndex={-1} className={s.desk} style={{ '--n': windows.length + 1 } as CSSProperties}>
        <div className={s.side}>
          <section className={`${s.w} ${s.me}`}>
            <h1>{name}</h1>
            <p className={s.role}>{ui.role}</p>
            <p>{ui.intro}</p>
            <Link className={s.go} href={en ? '/en/resume' : '/resume'}>
              {ui.resume}
            </Link>
            <p className={s.contact}>
              {mail && <a href={`mailto:${mail}`}>{mail}</a>}
              {github && <a href={github}>GitHub</a>}
            </p>
          </section>
          <section className={`${s.w} ${s.apps}`}>
            <h2 className={s.bar}>{ui.icons}</h2>
            <ul className={s.icons}>
              <li>
                <button type="button" aria-current={(front === SLOT && picked === AWARDS) || undefined} onClick={() => pick(AWARDS)}>
                  <span className={s.pile}>
                    {['startup', 'sumtech', 'meta'].map((c) => (
                      <img key={c} src={`/home/cert-${c}.webp`} alt="" />
                    ))}
                  </span>
                  <span className={s.label}>{ui.awards}</span>
                </button>
              </li>
              {icons.map((a) => (
                <li key={a.id}>
                  <button type="button" aria-current={(front === SLOT && picked === a.id) || undefined} onClick={() => pick(a.id)}>
                    {a.icon && <Icon icon={a.icon} locale={locale} />}
                    <span className={s.label}>{(a.short ?? a.name)[locale]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className={s.stack}>
          {windows.map((w) => (
            <section key={w.id} aria-label={w.name[locale]} {...frame(w.id)}>
              {/* 앞 창은 바로 아래에 같은 말이 크게 나오니 이름만 적는다 */}
              {bar(w.id, w.name[locale], hidden(w.id) ? w.headline[locale] : '')}
              {showcase(w, w.id)}
            </section>
          ))}
          <section ref={slotRef} aria-label={app ? app.name[locale] : ui.awards} {...frame(SLOT)}>
            {bar(SLOT, app ? app.name[locale] : ui.awards, app ? (app.when ?? app.headline)[locale] : ui.awardsSum)}
            {!app && (
              <div className={s.certs} inert={hidden(SLOT)}>
                <ul>
                  {CERTIFICATES.map((c) => (
                    <li key={c.src}>
                      <img src={c.src} alt="" loading="lazy" />
                      <b>{c.prize[locale]}</b>
                      {c.field[locale]}
                    </li>
                  ))}
                </ul>
                <p>
                  {activities.length > 0 && <b>{activities.join(', ')}</b>}
                  <Link href={`${en ? '/en' : ''}/about#awards`}>{ui.awardsAll}</Link>
                  <span>{ui.awardsNote}</span>
                </p>
              </div>
            )}
            {app && app.live && big && showcase(app, SLOT)}
            {app && !(app.live && big) && (
              <div className={s.view} inert={hidden(SLOT)}>
                {/* 보여 줄 그림이 없으면 아이콘을 제목 위에 둔다 */}
                {!app.image && app.icon && <Icon icon={app.icon} locale={locale} />}
                <div>
                  <h2>{app.headline[locale]}</h2>
                  <p>{app.role[locale]}</p>
                  <p>{app.say[locale]}</p>
                  {actions(app)}
                </div>
                {app.image && (
                  <img className={s.picture} src={(en && app.image.en) || app.image.src} alt={app.image.alt[locale]} />
                )}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  )
}

function Icon({ icon, locale }: { icon: DesktopIcon; locale: Locale }) {
  if ('word' in icon) {
    return (
      <span className={s.icon} aria-hidden="true" style={{ background: icon.color }}>
        {icon.word[locale]}
      </span>
    )
  }
  return <img className={`${s.icon} ${icon.fit ? s[icon.fit] : ''}`} src={icon.src} alt="" />
}

/** 실제 사이트. 다 뜰 때까지는 밑에 깔린 그림이 보인다. */
function LiveSite({ src, title, loading }: { src: string; title: string; loading: string }) {
  const [ready, setReady] = useState(false)
  return (
    <>
      <iframe src={src} title={title} className={ready ? s.ready : undefined} onLoad={() => setReady(true)} />
      {!ready && <span className={s.wait}>{loading}</span>}
    </>
  )
}
