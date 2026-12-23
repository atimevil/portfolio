import type { PortfolioItem } from '@/types'
import { t, type Locale } from '@/lib/i18n'

export interface ProjectLink {
  label: string
  href: string
  /** 사이트 안 글로 가는 링크 — 같은 탭에서 열고 바깥 링크 표시(↗)를 달지 않는다 */
  internal?: boolean
}

/** 저장해 둔 결과나 일부 기능만 보여 주는 예시판. 운영 중인 사이트로 읽히지 않게 이름을 달리한다. */
const DEMOS = ['/vocab', '/insight']

/**
 * 프로젝트의 바깥 목적지를 라벨과 함께 모은다.
 *
 * 연구 프로젝트는 결과물이 저장소가 아니라 논문이라 paper를 먼저 둔다.
 * 링크가 하나뿐이면 제목에 걸고, 둘 이상이면 아래에 나란히 둔다(호출부 판단).
 */
export function projectLinks(item: PortfolioItem, locale: Locale): ProjectLink[] {
  const post = item.post?.trim()
  return [
    ...(post ? [{ label: t(locale, 'linkPost'), href: `/blog/${encodeURIComponent(post)}`, internal: true }] : []),
    { label: t(locale, 'linkPaper'), href: item.paper },
    { label: 'GitHub', href: item.github },
    { label: t(locale, DEMOS.includes(item.link ?? '') ? 'linkDemo' : 'linkSite'), href: item.link },
  ].filter((l): l is ProjectLink => Boolean(l.href?.trim()))
}
