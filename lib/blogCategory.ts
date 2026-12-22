/** 이름만 다른 같은 분류를 화면에서 하나로 보여 준다(글 자료는 그대로 둔다). 예전 분류 주소도 새 이름으로 열린다. */
const SAME = new Map([
  ['Security', '보안'],
  ['Backend/Java', 'Backend'],
  ['Github', '트러블슈팅'],
])

export function mergedCategory(name: string): string
export function mergedCategory(name: string | undefined): string | undefined
export function mergedCategory(name: string | undefined) {
  return name && (SAME.get(name) ?? name)
}
