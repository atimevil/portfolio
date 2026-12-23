// atimevil/Ithmb-Converter(Python)의 해석·변환 부분을 브라우저용으로 옮긴 것.
// F1019(720×480)는 색을 저장하는 방식이 달라서(UYVY) 넣지 않았다.
export const TYPES = {
  1024: { width: 320, height: 240 },
  1015: { width: 130, height: 88 },
  1036: { width: 50, height: 41 },
}

/** Photo Database에서 사진마다 어느 파일의 어디에 있는지 읽는다. → { 1024: [{ offset, size, width, height }] } */
export function parseDatabase(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const found = {}
  let pos = 0
  while (pos < bytes.length - 4) {
    // 'mhni' = 그림 한 장의 위치 정보
    if (bytes[pos] !== 0x6d || bytes[pos + 1] !== 0x68 || bytes[pos + 2] !== 0x6e || bytes[pos + 3] !== 0x69 || pos + 76 > bytes.length) {
      pos += 1
      continue
    }
    const type = view.getUint32(pos + 16, true)
    const size = view.getUint32(pos + 24, true)
    const height = view.getUint16(pos + 32, true)
    const width = height ? Math.floor(size / (2 * height)) : 0
    if (TYPES[type] && size && width) (found[type] ??= []).push({ offset: view.getUint32(pos + 20, true), size, width, height })
    pos += Math.max(view.getUint32(pos + 8, true), 76)
  }
  return found
}

/** 파일 이름이 F1024_1.ithmb 꼴이면 1024를 돌려준다. */
export const typeOf = (name) => Number(/^F(\d{4})_\d+\.ithmb$/i.exec(name)?.[1]) || null

/** 목차(Photo Database)가 없을 때: 크기가 정해져 있으니 앞에서부터 한 장씩 자른다. */
export function sliceEvenly(type, total) {
  const { width, height } = TYPES[type]
  const size = width * height * 2
  return Array.from({ length: Math.floor(total / size) }, (_, i) => ({ offset: i * size, size, width, height }))
}

/** 여러 개로 나뉜 .ithmb를 이어진 하나로 보고 필요한 만큼만 읽는다. */
export async function readBytes(parts, offset, size) {
  for (const part of parts) {
    if (offset < part.size) {
      const raw = new Uint8Array(await part.slice(offset, offset + size).arrayBuffer())
      return raw.length === size ? raw : null
    }
    offset -= part.size
  }
  return null
}

/** 리틀엔디언 RGB565(한 점에 2바이트) → RGBA. 빈 칸(전부 0)이면 null. */
export function decodeRgb565(raw, width, height) {
  const rgba = new Uint8ClampedArray(width * height * 4)
  let empty = true
  for (let i = 0, o = 0; i < width * height; i++, o += 4) {
    const v = raw[i * 2] | (raw[i * 2 + 1] << 8)
    if (v) empty = false
    rgba[o] = Math.floor(((v >> 11) * 255) / 31)
    rgba[o + 1] = Math.floor((((v >> 5) & 63) * 255) / 63)
    rgba[o + 2] = Math.floor(((v & 31) * 255) / 31)
    rgba[o + 3] = 255
  }
  return empty ? null : rgba
}

const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? (n >>> 1) ^ 0xedb88320 : n >>> 1
  return n >>> 0
})
const crc32 = (bytes) => {
  let c = 0xffffffff
  for (const b of bytes) c = CRC[(c ^ b) & 255] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

/** 압축 없이 묶기만 하는 ZIP(사진은 이미 압축돼 있다). files: [{ name, bytes }], 이름은 영문자·숫자만 쓴다. */
export function zip(files) {
  const encoder = new TextEncoder()
  const now = new Date()
  const body = []
  const index = []
  let at = 0
  for (const { name, bytes } of files) {
    const label = encoder.encode(name)
    const common = new DataView(new ArrayBuffer(26))
    common.setUint16(0, 20, true)
    common.setUint16(6, (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1), true)
    common.setUint16(8, ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate(), true)
    common.setUint32(10, crc32(bytes), true)
    common.setUint32(14, bytes.length, true)
    common.setUint32(18, bytes.length, true)
    common.setUint16(22, label.length, true)
    const info = new Uint8Array(common.buffer)
    body.push(Uint8Array.of(0x50, 0x4b, 3, 4), info, label, bytes)
    const tail = new DataView(new ArrayBuffer(14))
    tail.setUint32(10, at, true)
    index.push(Uint8Array.of(0x50, 0x4b, 1, 2, 20, 0), info, new Uint8Array(tail.buffer), label)
    at += 30 + label.length + bytes.length
  }
  const size = index.reduce((n, p) => n + p.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true)
  end.setUint16(8, files.length, true)
  end.setUint16(10, files.length, true)
  end.setUint32(12, size, true)
  end.setUint32(16, at, true)
  return new Blob([...body, ...index, end], { type: 'application/zip' })
}
