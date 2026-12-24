'use client'

import { useEffect } from 'react'

/**
 * 브라우저의 인쇄 창을 연다. 거기서 "PDF로 저장"을 고르면 된다.
 * 저장 파일 이름은 탭 제목을 따르므로 인쇄하는 동안만 fileName으로 바꾼다.
 * 단추 대신 Cmd+P로 인쇄해도 같은 이름이 된다.
 */
export default function PrintButton({ label, fileName, className }: { label: string; fileName: string; className?: string }) {
  useEffect(() => {
    let title: string | null = null
    const before = () => {
      title ??= document.title
      document.title = fileName
    }
    const after = () => {
      if (title !== null) document.title = title
      title = null
    }
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      after()
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [fileName])
  return (
    <button type="button" className={className} onClick={() => window.print()}>
      {label}
    </button>
  )
}
