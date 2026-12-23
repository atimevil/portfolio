export const dynamic = 'force-dynamic'

import { redirect } from 'next/navigation'
import PortfolioHome from '@/components/home/PortfolioHome'
import { getSettings } from '@/lib/settings'
import { buildPageMetadata, OWNER } from '@/lib/site'

export function generateMetadata() {
  const { profile } = getSettings()
  const name = profile.name?.trim() || '포트폴리오'
  return buildPageMetadata({
    path: '',
    title: `${OWNER.ko} (${name}), AI 에이전트·LLM 서비스 개발`,
    description: '컴퓨터공학과 4학년입니다. 만든 서비스는 직접 서버에 올려 운영합니다. 프로젝트와 수상, 이력서를 볼 수 있습니다.',
    // 제목이 사이트명과 같아 템플릿을 태우면 "foxibu · foxibu"가 된다
    absoluteTitle: true,
    languages: { ko: '/', en: '/en' },
  })
}


/** 글 목록이 /에 있던 시절의 링크(/?category=…, /?tag=…, /?q=…, /?page=2)를 살린다. */
const BLOG_PARAMS = ['category', 'tag', 'q', 'page', 'perPage'] as const

function legacyBlogQuery(searchParams: Record<string, string | string[] | undefined>): string | null {
  const params = new URLSearchParams()
  for (const key of BLOG_PARAMS) {
    const value = searchParams[key]
    if (typeof value === 'string' && value) params.set(key, value)
  }
  const qs = params.toString()
  return qs ? qs : null
}

export default async function HomePage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const searchParams = await props.searchParams
  const qs = legacyBlogQuery(searchParams)
  if (qs) redirect(`/blog?${qs}`)
  return <PortfolioHome locale="ko" />
}
