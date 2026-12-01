export const dynamic = 'force-dynamic'

import WorkIndex from '@/components/work/WorkIndex'
import { buildPageMetadata } from '@/lib/site'

export function generateMetadata() {
  return buildPageMetadata({
    path: '/work',
    title: '프로젝트',
    description: '프로젝트 전체 목록',
    languages: { ko: '/work', en: '/en/work' },
  })
}

export default function WorkIndexPage() {
  return <WorkIndex locale="ko" />
}
