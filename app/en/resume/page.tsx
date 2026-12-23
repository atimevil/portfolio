export const dynamic = 'force-dynamic'

import Resume from '@/components/home/Resume'
import { buildPageMetadata, OWNER } from '@/lib/site'

export function generateMetadata() {
  return buildPageMetadata({
    path: '/en/resume',
    title: `${OWNER.en}, Resume`,
    description: 'AI agents and LLM services. Education, skills, selected projects, research and awards on one page.',
    languages: { ko: '/resume', en: '/en/resume' },
  })
}

export default function EnResumePage() {
  return <Resume locale="en" />
}
