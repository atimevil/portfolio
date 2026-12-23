import type { Metadata } from 'next'

export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://foxibu.is-a.dev'
export const SITE_NAME = 'foxibu'
/** 지원서를 보고 온 사람이 같은 사람인지 알 수 있게 이름을 함께 적는다 */
export const OWNER = { ko: '김지환', en: 'Jihwan Kim' }
/** 메신저·링크드인에 주소를 붙이면 보이는 카드(1200×630). 홈의 소개 카드와 같은 말을 쓴다. */
export const ogImage = (en: boolean) => ({ url: en ? '/home/og-en.jpg' : '/home/og.jpg', width: 1200, height: 630 })

/**
 * Build per-page metadata: title/description, canonical URL, and matching
 * OpenGraph + Twitter card fields.
 *
 * @param path absolute path beginning with '/', or '' for the home page
 */
export function buildPageMetadata({
  path,
  title,
  description,
  absoluteTitle = false,
  languages,
  noindex = false,
}: {
  path: string
  title: string
  description: string
  /** 루트 템플릿(`%s · foxibu`)을 건너뛴다. 제목이 사이트명과 같아 "foxibu · foxibu"가 되는 홈에서 쓴다. */
  absoluteTitle?: boolean
  /** hreflang 짝. 같은 내용의 ko/en 경로가 둘 다 있는 페이지에서만 넘긴다. */
  languages?: Record<string, string>
  /** 검색엔진 색인 제외. 설정에서 메뉴를 끈 페이지는 사이트맵처럼 색인에서도 뺀다(주소로 들어오면 보이긴 한다). */
  noindex?: boolean
}): Metadata {
  const url = `${SITE_URL}${path || '/'}`
  const isEn = path === '/en' || path.startsWith('/en/')
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
    // types까지 여기서 같이 넣는 이유: Next 메타데이터는 최상위 필드 단위로 교체돼서,
    // 페이지가 alternates를 정의하면 루트 레이아웃의 alternates(RSS 링크)가 통째로 사라진다.
    alternates: {
      canonical: url,
      types: { 'application/rss+xml': `${SITE_URL}/rss.xml` },
      ...(languages ? { languages } : {}),
    },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      locale: isEn ? 'en_US' : 'ko_KR',
      // 영문 짝이 없는 한국어 전용 페이지에는 en_US를 알리지 않는다.
      ...(isEn ? { alternateLocale: ['ko_KR'] } : languages ? { alternateLocale: ['en_US'] } : {}),
      type: 'website',
      images: [ogImage(isEn)],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage(isEn)],
    },
  }
}
