export const dynamic = 'force-dynamic'

import BlogHome, { type BlogHomeSearchParams } from '@/components/blog/BlogHome'
import { buildPageMetadata } from '@/lib/site'

export function generateMetadata() {
  return buildPageMetadata({
    path: '/blog',
    title: '블로그',
    description: '프로젝트와 대회에서 문제를 해결한 기록과 공부 노트',
  })
}

export default async function BlogIndexPage(props: { searchParams: Promise<BlogHomeSearchParams> }) {
  const searchParams = await props.searchParams
  return <BlogHome searchParams={searchParams} locale="ko" />
}
