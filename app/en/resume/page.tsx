export const dynamic = 'force-dynamic'

import Resume from '@/components/home/Resume'
import { buildPageMetadata } from '@/lib/site'

export function generateMetadata() {
  return buildPageMetadata({
    path: '/en/resume',
    title: 'Resume',
    description: 'AI agents and LLM services. Selected projects, awards and research on one page.',
    languages: { ko: '/resume', en: '/en/resume' },
  })
}

export default function EnResumePage() {
  return <Resume locale="en" />
}
