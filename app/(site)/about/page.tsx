export const dynamic = 'force-dynamic'

import AboutContent from '@/components/about/AboutContent'
import { getSettings } from '@/lib/settings'
import { buildPageMetadata } from '@/lib/site'

export function generateMetadata() {
  const { profile } = getSettings()
  const name = profile.name?.trim() || '포트폴리오'
  return buildPageMetadata({
    path: '/about',
    title: '소개',
    description: `${name}의 학력, 연구, 수상과 활동`,
    languages: { ko: '/about', en: '/en/about' },
  })
}

export default async function AboutPage() {
  return <AboutContent locale="ko" />
}
