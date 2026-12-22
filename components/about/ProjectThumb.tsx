import type { DesktopApp } from '@/lib/desktop'
import type { Locale } from '@/lib/i18n'

interface Props {
  /** 홈에 있는 작업이면 홈 창의 그림과 아이콘을 쓴다 */
  app?: DesktopApp
  thumbnail?: string
  name: string
  locale: Locale
  /** 첫 줄은 열자마자 보이므로 바로 불러온다 */
  eager?: boolean
}

const TILE = 'grid h-20 w-20 place-items-center rounded-2xl text-xl font-extrabold text-white'

/** 소개 카드 위쪽 그림. 화면 사진을 쓰고, 구조도(svg)뿐인 작업은 줄이면 글자가 안 읽혀 아이콘을 놓는다. */
export default function ProjectThumb({ app, thumbnail, name, locale, eager }: Props) {
  const photo = [app?.video?.poster, app?.image?.src, thumbnail].find((src) => src && !src.endsWith('.svg'))
  const icon = app?.icon
  const loading = eager ? 'eager' : 'lazy'
  return (
    <div aria-hidden="true" className="flex aspect-[16/9] items-center justify-center overflow-hidden border-b border-border bg-surface">
      {photo ? (
        <img src={photo} alt="" loading={loading} className="h-full w-full object-cover object-top" />
      ) : icon && 'src' in icon ? (
        <img src={icon.src} alt="" loading={loading} className={`h-20 w-20 rounded-2xl object-contain ${icon.fit === 'raw' ? '' : 'bg-white'}`} />
      ) : icon ? (
        <span className={TILE} style={{ background: icon.color }}>
          {icon.word[locale]}
        </span>
      ) : (
        <span className={`${TILE} bg-[#3f3f46]`}>{name.slice(0, 2)}</span>
      )}
    </div>
  )
}
