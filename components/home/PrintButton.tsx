'use client'

/**
 * 브라우저의 인쇄 창을 연다. 거기서 "PDF로 저장"을 고르면 된다.
 * 저장 파일 이름은 탭 제목을 따르므로 인쇄하는 동안만 fileName으로 바꾼다.
 */
export default function PrintButton({ label, fileName, className }: { label: string; fileName: string; className?: string }) {
  function print() {
    const title = document.title
    window.addEventListener('afterprint', () => (document.title = title), { once: true })
    document.title = fileName
    window.print()
  }
  return (
    <button type="button" className={className} onClick={print}>
      {label}
    </button>
  )
}
