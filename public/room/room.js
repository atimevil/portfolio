// 홈의 3D 방. 모양과 빛은 블렌더에서 구워 온 것(room.bin.gz, *.webp)이라 여기서는 그리기와 카메라만 한다.
// 장면 순서와 글은 HTML([data-scene])이 정한다. 3D를 못 쓰면 mount가 던지고 Room.tsx가 글만 있는 모양으로 접는다.
import * as THREE from './three.module.min.js'

const DIR = '/room/'
// 파일이 바뀌면 주소도 바뀌게 room.js에 붙은 판 번호(?v=)를 그림과 모형에도 붙인다
const V = new URL(import.meta.url).search
// 자리는 블렌더 좌표(x, y, z=위)로 적는다
const P = (x, y, z) => new THREE.Vector3(x, z, -y)
const SHOTS = {
  hero: { eye: P(9.6, -10.6, 7.4), at: P(0, 0.1, 1.3) },
  floor: { eye: P(4.4, -6.0, 3.0), at: P(0.45, -1.15, 0.15) },
  left: { eye: P(0.95, -1.0, 3.1), at: P(0.45, 2.5, 1.92) },
  right: { eye: P(2.9, -0.75, 2.75), at: P(1.95, 2.4, 1.6) },
  wall: { eye: P(2.5, -1.3, 2.7), at: P(-2.9, -0.35, 2.0) },
  fox: { eye: P(2.0, -2.7, 1.95), at: P(0.25, 1.05, 1.15) },
}
// 누를 자리: 이름, 상자(최소 x y z, 최대 x y z)
const SPOTS = [
  ['floor', [-2.2, -2.9, 0, 2.9, 0.55, 0.45]],
  ['left', [-0.35, 2.2, 1.25, 1.15, 2.75, 2.5]],
  ['jet', [1.0, 2.5, 2.95, 1.85, 2.9, 3.6]],
  ['right', [1.2, 2.42, 1.25, 2.75, 2.75, 2.5]],
  ['right', [1.2, 1.8, 1.25, 2.75, 2.42, 1.45]],
  ['wall', [-3, -1.4, 1.3, -2.8, 0.7, 2.95]],
  ['fox', [-0.45, 0.5, 0, 0.95, 1.5, 2.0]],
  ['go', [-2.6, 1.8, 0, -1.8, 2.6, 0.45]],
  ['ipod', [-0.25, 1.75, 1.25, 0.12, 2.2, 1.4]],
  ['list', [-0.1, 2.5, 2.95, 0.85, 2.9, 3.6]],
  ['list', [-3, 1.25, 1.55, -2.8, 2.5, 3.0]],
]
// 화면 사진이 걸리는 판: 모형 안의 이름과 자리, 가로세로 비율
const SCREENS = { screen_six: ['left', 1.7], screen_contalk: ['right', 1.7], board: ['wall', 1.33] }

/** 모형 파일을 푼다. 머리말(JSON) 뒤에 16비트 숫자가 축끼리 모여 있다. */
async function read(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(url)
  const buf = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const head = 4 + new Uint32Array(buf, 0, 1)[0]
  const group = new THREE.Group()
  for (const m of JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, head - 4)))) {
    const weave = (src, k) => {
      const out = new src.constructor(m.n * k)
      for (let a = 0; a < k; a++) for (let i = 0; i < m.n; i++) out[i * k + a] = src[a * m.n + i]
      return new THREE.BufferAttribute(out, k, true)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', weave(new Int16Array(buf, head + m.pos, m.n * 3), 3))
    g.setAttribute('uv', weave(new Uint16Array(buf, head + m.uv, m.n * 2), 2))
    g.setIndex(new THREE.BufferAttribute(new (m.wide ? Uint32Array : Uint16Array)(buf, head + m.idx, m.i), 1))
    const o = new THREE.Mesh(g)
    o.name = m.name
    o.position.fromArray(m.at)
    o.quaternion.fromArray(m.turn)
    o.scale.setScalar(m.scale)
    group.add(o)
  }
  return group
}

// 바닥 트랙의 가운데 줄(둥근 네모)을 같은 간격으로 달리게 미리 재 둔다
const TRACK = Array.from({ length: 401 }, (_, i) => {
  const t = (-i / 400) * Math.PI * 2
  const [c, s, k] = [Math.cos(t), Math.sin(t), 2 / 2.7]
  return [0.35 + 1.975 * Math.sign(c) * Math.abs(c) ** k, -1.15 + 1.175 * Math.sign(s) * Math.abs(s) ** k]
})
const RUN = [0]
for (let i = 1; i <= 400; i++) RUN.push(RUN[i - 1] + Math.hypot(TRACK[i][0] - TRACK[i - 1][0], TRACK[i][1] - TRACK[i - 1][1]))
function onTrack(d) {
  d %= RUN[400]
  const i = RUN.findIndex((x) => x > d)
  const f = (d - RUN[i - 1]) / (RUN[i] - RUN[i - 1])
  return [0, 1].map((k) => TRACK[i - 1][k] + (TRACK[i][k] - TRACK[i - 1][k]) * f)
}

function shadow() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const x = c.getContext('2d')
  const g = x.createRadialGradient(32, 32, 6, 32, 32, 32)
  g.addColorStop(0, 'rgba(0,0,0,.6)')
  g.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 64, 64)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.42), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }))
  m.rotation.order = 'YXZ'
  m.rotation.x = -Math.PI / 2
  return m
}

export function mount({ root, canvas, tip, spots }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const off = new AbortController()
  const on = (el, type, fn) => el.addEventListener(type, fn, { signal: off.signal })
  const narrow = matchMedia('(max-width: 800px) and (orientation: portrait)') // room.module.css와 같은 조건
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const scene = new THREE.Scene()
  const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 60)
  const loader = new THREE.TextureLoader()
  const sections = [...root.querySelectorAll('[data-scene]')]
  const shots = sections.map((s) => SHOTS[s.dataset.scene])
  const list = root.querySelector('[data-list]')
  let [w, h, small, stops, listTop] = [1, 1, false, [], 0]
  let [car, under, head, video, raf] = []
  let fox = []
  let [slow, rough] = [0, false] // 계속 느린 기기면 그림을 덜 촘촘하게 그린다
  let failed = false
  let begun = 0
  let still = 0 // 움직임 줄이기일 때 화면이 바뀐 뒤 몇 장만 더 그린다

  const coming = [] // 받는 중인 그림들
  const picture = (src, ratio) => {
    let done
    coming.push(new Promise((r) => (done = r)))
    const t = loader.load(
      src,
      ({ image }) => {
        still = 0
        // 비율이 다른 사진은 찌그러뜨리지 않고 넘치는 쪽을 자른다(세로는 위쪽을 남긴다)
        const k = ratio ? image.width / image.height / ratio : 1
        if (k > 1) t.offset.x = (1 - (t.repeat.x = 1 / k)) / 2
        else t.repeat.y = k
        done()
      },
      undefined,
      () => done((failed ||= !ratio)), // 화면 사진은 없어도 되지만 구운 그림이 없으면 방을 접는다
    )
    t.colorSpace = THREE.SRGBColorSpace
    t.flipY = false
    t.anisotropy = 8
    return t
  }

  // 가장 큰 그림은 모형을 푸는 동안 함께 받는다. 차례로 받으면 방이 그만큼 늦게 뜬다
  const walls = picture(`${DIR}room${canvas.clientWidth <= 800 ? '-s' : ''}.webp${V}`)

  function measure() {
    w = canvas.clientWidth
    h = canvas.clientHeight
    small = narrow.matches
    renderer.setPixelRatio(Math.min(devicePixelRatio, rough ? 1 : 1.75))
    renderer.setSize(w, h, false)
    cam.aspect = w / h
    const top = root.getBoundingClientRect().top + scrollY
    // 넓은 화면은 카드가 가운데 올 때, 좁은 화면은 카드가 아래에 붙을 때 그 장면에 멈춘다
    stops = sections.map((s, i) => (i ? top + s.offsetTop + (s.offsetHeight - innerHeight) * (small ? 1 : 0.5) : 0))
    listTop = top + list.offsetTop
    still = 0
  }

  // 몇 번째 장면과 다음 장면 사이인지
  function progress() {
    const y = scrollY
    for (let i = 1; i < stops.length; i++) if (y < stops[i]) return i - 1 + Math.max(0, (y - stops[i - 1]) / (stops[i] - stops[i - 1]))
    return stops.length - 1
  }

  function go(id) {
    if (id === 'list') list.querySelector('details[data-all]').open = true
    const i = sections.findIndex((s) => s.dataset.scene === id)
    scrollTo({
      top: id === 'list' ? scrollY + list.querySelector('details[data-all]').getBoundingClientRect().top - 80 : stops[i],
      behavior: motion.matches ? 'instant' : 'smooth',
    })
  }

  // 영상은 그 모니터에 가까이 갈 때만 받는다. 그 전에는 화면 사진이 보인다.
  let monitor
  function play(near) {
    if (!near || !spots.left?.video || motion.matches || navigator.connection?.saveData) return video?.pause()
    if (!video) {
      video = Object.assign(document.createElement('video'), {
        src: small ? spots.left.video.replace('.mp4', '-s.mp4') : spots.left.video,
        muted: true,
        loop: true,
        playsInline: true,
      })
      // 재생 신호만 보고 바꾸면 첫 장이 늦을 때 모니터가 까맣게 남는다(아이폰). 실제로 한 장이 온 뒤에 바꾼다
      const swap = () => {
        if (gone) return
        const t = new THREE.VideoTexture(video)
        t.colorSpace = THREE.SRGBColorSpace
        t.flipY = false
        t.needsUpdate = true
        monitor.material.map = t
        monitor.material.needsUpdate = true // 영상은 색을 푸는 식이 달라서 다시 준비해야 뿌옇지 않다
      }
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(swap)
      else video.addEventListener('timeupdate', swap, { once: true })
    }
    if (video.paused) video.play().catch(() => {})
  }

  const ray = new THREE.Raycaster()
  const mouse = new THREE.Vector2()
  const look = new THREE.Vector2()
  const boxes = SPOTS.filter(([id]) => spots[id]).map(([id, [a, b, c, d, e, f]]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(d - a, f - c, e - b))
    m.position.copy(P((a + d) / 2, (b + e) / 2, (c + f) / 2))
    m.updateMatrixWorld()
    m.name = id
    return m
  })
  const hit = (e) => {
    if (e.target.closest('[data-solid]')) return
    const r = canvas.getBoundingClientRect()
    mouse.set(((e.clientX - r.left) / w) * 2 - 1, 1 - ((e.clientY - r.top) / h) * 2)
    ray.setFromCamera(mouse, cam)
    const [first, next] = ray.intersectObjects(boxes)
    // 여우는 상자가 몸보다 넓다. 상자 뒤에 다른 물건이 보이면 실제 모형에 닿았을 때만 여우로 본다
    const behind = first?.object.name === 'fox' && next && !ray.intersectObjects(fox).length
    return (behind ? next : first)?.object.name
  }
  on(root, 'pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    look.set((e.clientX / w) * 2 - 1, (e.clientY / h) * 2 - 1)
    const id = hit(e)
    root.style.cursor = id ? 'pointer' : ''
    tip.dataset.on = id ? '1' : ''
    if (!id) return
    tip.textContent = spots[id].name
    tip.style.transform = `translate(${Math.min(e.clientX + 16, w - tip.offsetWidth - 12)}px, ${Math.min(e.clientY + 18, h - 44)}px)`
  })
  on(root, 'pointerleave', () => (tip.dataset.on = ''))
  on(root, 'click', (e) => {
    const id = hit(e)
    if (!id) return
    if (spots[id].href) location.assign(spots[id].href)
    else go(spots[id].scene ?? id)
  })
  on(window, 'scroll', () => {
    tip.dataset.on = ''
    root.toggleAttribute('data-reading', scrollY > listTop - 70)
    still = 0
  })
  on(motion, 'change', () => (still = 0))

  const eye = shots[0].eye.clone()
  const at = shots[0].at.clone()
  const [e1, a1] = [new THREE.Vector3(), new THREE.Vector3()]
  let [last, run, first, turn] = [0, 0, true, 0]
  function frame(now) {
    raf = requestAnimationFrame(frame)
    const dt = Math.min((now - last) / 1000, 0.05)
    // 처음 3초(그림 올리기)는 빼고, 30장 내리 초당 25장에 못 미칠 때만 느리다고 본다
    slow = dt > 0.04 && now - begun > 3000 ? slow + 1 : 0
    if (slow > 30 && !rough) {
      rough = true
      measure()
    }
    last = now
    if (scrollY > listTop - 60) return play(false)
    const calm = motion.matches
    if (calm && still++ > 30) return
    const p = calm ? Math.round(progress()) : progress()
    const i = Math.min(Math.floor(p), shots.length - 2)
    const f = p - i
    const k = f * f * (3 - 2 * f)
    const wide = 1 - Math.min(p, 1) // 첫 화면일수록 1
    e1.lerpVectors(shots[i].eye, shots[i + 1].eye, k)
    a1.lerpVectors(shots[i].at, shots[i + 1].at, k)
    e1.sub(a1)
      .multiplyScalar(small ? 1.5 + 0.75 * wide : Math.max(1, 1.5 / cam.aspect) * (1 + 0.3 * wide))
      .add(a1)
    const d = first || calm ? 1 : 1 - Math.exp(-dt * 6)
    eye.lerp(e1, d)
    at.lerp(a1, d)
    first = false
    cam.position.copy(eye)
    if (!calm && !small) {
      cam.position.x += look.x * 0.25
      cam.position.y -= look.y * 0.15
    }
    cam.lookAt(at)
    if (small) cam.setViewOffset(w, h, 0, h * (0.2 - 0.35 * wide), w, h)
    else cam.setViewOffset(w, h, -w * (0.16 + 0.04 * wide), 0, w, h)

    if (!calm) run += dt * 0.85
    const [a, b] = [onTrack(run), onTrack(run + 0.12)]
    car.position.copy(P(a[0], a[1], 0.047))
    car.rotation.y = Math.atan2(b[1] - a[1], b[0] - a[0])
    under.position.copy(P(a[0], a[1], 0.053))
    under.rotation.y = car.rotation.y
    head.rotation.y += (turn + (calm ? 0 : (look.x - 0.35) * 0.45) - head.rotation.y) * 0.08
    head.rotation.x += ((calm ? 0 : look.y * 0.18) - head.rotation.x) * 0.08

    const near = shots.indexOf(SHOTS.left)
    play(near > 0 && Math.abs(p - near) < 0.7)
    renderer.render(scene, cam)
  }
  on(document, 'visibilitychange', () => document.hidden && video?.pause())

  const resize = new ResizeObserver(measure)
  let gone = false
  const ready = read(`${DIR}room.bin.gz${V}`).then(async (group) => {
    if (gone) return
    for (const o of group.children) {
      const [slot, ratio] = SCREENS[o.name] ?? []
      const src = slot ? spots[slot]?.image : `${DIR}${o.name}.webp${V}`
      o.material = new THREE.MeshBasicMaterial(src ? { map: o.name === 'room' ? walls : picture(src, ratio) } : { color: '#20242b' })
    }
    scene.add(group)
    ;[car, head, monitor] = ['car', 'head', 'screen_six'].map((n) => group.getObjectByName(n))
    fox = [head, group.getObjectByName('body')]
    turn = head.rotation.y
    scene.add((under = shadow()))
    // 그림이 하나라도 덜 오면 그 물건이 검게 보인다. 그동안은 사진이 보이니 다 받은 뒤에 드러낸다
    await Promise.race([Promise.all(coming), new Promise((r) => setTimeout(r, 15000))])
    if (!gone && (failed || !walls.image)) throw new Error('방 그림을 받지 못했습니다')
    if (gone) return
    resize.observe(canvas)
    resize.observe(root)
    measure()
    begun = performance.now()
    raf = requestAnimationFrame(frame)
    // 첫 장을 그린 다음에 드러낸다(그림을 그래픽 카드에 올리느라 첫 장이 오래 걸리는 기기가 있다)
    requestAnimationFrame(() => gone || (root.dataset.room = 'on'))
  })

  const stop = () => {
    gone = true
    off.abort()
    resize.disconnect()
    cancelAnimationFrame(raf)
    video?.pause()
    video?.removeAttribute('src')
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
    })
    renderer.dispose()
  }
  return { ready, stop }
}
