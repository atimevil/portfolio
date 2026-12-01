export const dynamic = 'force-dynamic'

import WorkIndex from '@/components/work/WorkIndex'
import { buildPageMetadata } from '@/lib/site'

export function generateMetadata() {
  return buildPageMetadata({
    path: '/en/work',
    title: 'Projects',
    description: 'All projects',
    languages: { ko: '/work', en: '/en/work' },
  })
}

export default function EnWorkIndexPage() {
  return <WorkIndex locale="en" />
}
