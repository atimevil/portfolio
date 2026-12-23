import type { Metadata } from 'next'
import { headers } from 'next/headers'
import './globals.css'
import { getSettings } from '@/lib/settings'
import { ogImage, SITE_NAME, SITE_URL } from '@/lib/site'
import { IBM_Plex_Mono } from 'next/font/google'

// 수치·날짜는 Plex Mono — 라틴 글자뿐이라 빌드 때 받아 자체 호스팅한다.
// 본문 IBM Plex Sans KR은 아래 <link>로 Google Fonts에서 직접 받는다. 한글 글꼴은
// next/font로 받으면 전 글자를 빌드 때 내려받다 시간 초과로 대체 글꼴로 조용히 넘어간다.
// 브라우저가 받으면 페이지에 쓰인 글자 조각(unicode-range)만 내려받는다.
const mono = IBM_Plex_Mono({ weight: ['400', '500'], subsets: ['latin'], variable: '--font-mono', display: 'swap' })
// 굵기는 400·600 두 개만 받는다. 굵기마다 한글 조각 파일을 따로 받아서 4개면 페이지 무게의 60~75%(200~580KB)였다.
// font-medium은 tailwind 설정에서 600으로 합쳤고, 700 이상(font-bold, 제목 800)은 브라우저가 600으로 그린다.
const SANS_CSS = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;600&display=swap'

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = getSettings()
  const isEn = (await headers()).get('x-locale') === 'en'
  const name = profile.name?.trim() || '포트폴리오'
  const description = profile.bio?.trim() || profile.aboutText?.trim() || '개발자 포트폴리오'

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: name,
      template: `%s · ${SITE_NAME}`,
    },
    description,
    applicationName: SITE_NAME,
    openGraph: {
      siteName: SITE_NAME,
      type: 'website',
      locale: isEn ? 'en_US' : 'ko_KR',
      alternateLocale: isEn ? ['ko_KR'] : ['en_US'],
      title: name,
      description,
      images: [ogImage(isEn)],
    },
    twitter: {
      card: 'summary_large_image',
      title: name,
      description,
      images: [ogImage(isEn)],
    },
    robots: { index: true, follow: true },
    icons: { icon: '/icon.svg' },
    alternates: {
      types: { 'application/rss+xml': '/rss.xml' },
    },
  }
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // 미들웨어가 /en 요청에만 x-locale을 붙인다. 나머지는 기본값 ko.
  const requestHeaders = await headers()
  const locale = requestHeaders.get('x-locale') === 'en' ? 'en' : 'ko'
  // proxy.ts가 요청마다 만든 CSP nonce. 인라인 테마 스크립트가 이 값을 달아야 실행된다.
  const nonce = requestHeaders.get('x-nonce') ?? undefined

  return (
    <html lang={locale} className={mono.variable} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <noscript>
          <link rel="stylesheet" href={SANS_CSS} />
        </noscript>
        <script
          nonce={nonce}
          dangerouslySetInnerHTML={{
            __html: `
              // <link>를 HTML에 바로 적으면 구글 글꼴이 늦을 때 화면 전체가 그만큼 안 뜬다. 스크립트로 붙이면 기다리지 않는다
              const font = document.createElement('link')
              font.rel = 'stylesheet'
              font.href = '${SANS_CSS}'
              document.head.append(font)
              try {
                const theme = localStorage.getItem('theme')
                // 홈이 밝은 창이라 처음엔 밝게 보여 준다. 스위치로 어둡게 고른 사람만 어둡게
                if (theme === 'dark') document.documentElement.classList.add('dark')
              } catch (_) {}
            `,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  )
}
