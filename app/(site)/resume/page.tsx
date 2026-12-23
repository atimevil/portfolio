export const dynamic = 'force-dynamic'

import Resume from '@/components/home/Resume'
import { buildPageMetadata, OWNER } from '@/lib/site'

export function generateMetadata() {
  return buildPageMetadata({
    path: '/resume',
    title: `${OWNER.ko} 이력서`,
    description: 'AI 에이전트·LLM 서비스 개발. 학력, 기술, 대표 프로젝트, 연구, 수상을 한 장에 정리했습니다.',
    languages: { ko: '/resume', en: '/en/resume' },
  })
}

export default function ResumePage() {
  return <Resume locale="ko" />
}
