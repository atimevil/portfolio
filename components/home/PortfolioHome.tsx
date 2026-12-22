import DesktopHome from '@/components/home/DesktopHome'
import { cleanEmail } from '@/lib/email'
import { DESKTOP_ICONS, DESKTOP_WINDOWS, type DesktopApp } from '@/lib/desktop'
import { getOrderedProjects, getProjectBySlug, getTimeline, projectSlug } from '@/lib/items'
import { localized, type Locale } from '@/lib/i18n'
import { outcome, splitTitle } from '@/lib/projectCard'
import { getAdminSession } from '@/lib/session'
import { getSettings } from '@/lib/settings'
import type { PortfolioItem } from '@/types'

/** lib/desktop.ts에 문구를 아직 안 적은 작업(관리자 화면에서 새로 등록한 것)도 등록된 내용으로 아이콘을 만든다. */
function fromItem(p: PortfolioItem): DesktopApp {
  const both = (f: (l: Locale) => string) => ({ ko: f('ko'), en: f('en') })
  const name = both((l) => splitTitle(p, l).name)
  return {
    id: `item-${projectSlug(p)}`,
    slug: projectSlug(p),
    name,
    when: { ko: p.year, en: p.year },
    headline: both((l) => outcome(p, l).highlight || splitTitle(p, l).line || splitTitle(p, l).name),
    role: both((l) => outcome(p, l).role),
    say: both((l) => localized(p, 'description', l)),
    icon: { word: both((l) => Array.from(name[l]).slice(0, 2).join('')), color: '#334155' },
  }
}

// 홈은 바탕화면이다: 왼쪽에 소개와 아이콘, 오른쪽에 겹친 창. 맨 앞 창 하나만 크게 보이고 뒤 창은 이름표만 남는다.
// 문구와 그림은 lib/desktop.ts, 자세한 내용은 /work/<slug>에 있다.
export default async function PortfolioHome({ locale = 'ko' }: { locale?: Locale }) {
  const { profile, navVisibility } = getSettings()
  const isAdmin = !!(await getAdminSession())
  const en = locale === 'en'
  const shown = (app: DesktopApp) => !app.slug || !!getProjectBySlug(app.slug)?.visible

  const known = new Set([...DESKTOP_WINDOWS, ...DESKTOP_ICONS].map((a) => a.slug))
  const added = getOrderedProjects().filter((p) => !known.has(projectSlug(p))).map(fromItem)
  // 관리자 화면에서 홈에 올리기로 한 활동(본선 진출 등)은 상장 창 아래에 적는다
  const activities = getTimeline().filter((i) => i.type === 'activity' && i.onHome).map((i) => localized(i, 'title', locale).trim()).filter(Boolean)

  // 영어판에는 이력서와 소개만 있다. 글·갤러리·음악·책은 한국어로만 쓴다.
  const links = en
    ? [
        { href: '/en/resume', label: 'Resume' },
        { href: '/en/about', label: 'About' },
        { href: '/blog', label: 'Blog (Korean)' },
      ]
    : [
        { href: '/resume', label: '이력서' },
        { href: '/about', label: '소개' },
        { href: '/blog', label: '글' },
        ...(navVisibility.gallery ? [{ href: '/gallery', label: '갤러리' }] : []),
        ...(navVisibility.books ? [{ href: '/books', label: '책' }] : []),
        ...(navVisibility.music ? [{ href: '/music', label: '음악' }] : []),
        ...(isAdmin ? [{ href: '/admin', label: '관리' }] : []),
      ]

  return (
    <DesktopHome
      locale={locale}
      name={profile.name?.trim() || 'foxibu'}
      mail={cleanEmail(profile.email)}
      github={profile.github || null}
      links={links}
      windows={DESKTOP_WINDOWS.filter(shown)}
      icons={[...added, ...DESKTOP_ICONS.filter(shown)]}
      activities={activities}
    />
  )
}
