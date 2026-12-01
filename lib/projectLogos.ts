/**
 * 프로젝트 카드 커버에 얹는 서비스 로고. 파일은 public/projects/logos/<slug>.(png|svg).
 * 로고가 없는 작업은 지어내지 않고 기술 이름 칸으로 둔다. bg는 로고가 놓이는 타일 색.
 */
export const PROJECT_LOGOS: Record<string, { file: string; bg: string }> = {
  'gachi-haebom': { file: 'gachi-haebom.png', bg: '#ffffff' },
  dari: { file: 'dari.png', bg: '#ffffff' },
  'online-go': { file: 'online-go.png', bg: '#111111' },
  ansmartfarm: { file: 'ansmartfarm-leaf.svg', bg: '#e8f7ee' },
  pallow: { file: 'pallow.png', bg: '#ffffff' },
  wallflow: { file: 'wallflow.png', bg: '#2a2a2e' },
  'portfolio-site': { file: 'portfolio-site.svg', bg: '#1f1f23' },
}
