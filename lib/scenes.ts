import type { Text } from '@/lib/apps'
import { JOURNEY, SIDE, type Entry } from '@/lib/journey'

/** 방에서 작품을 놓는 자리. 이름은 public/room/room.js의 카메라 자리(SHOTS)와 같아야 한다. */
export type Slot = 'floor' | 'left' | 'right' | 'wall'

/**
 * 홈의 3D 방에 놓은 작품. 순서가 곧 스크롤 순서다.
 * 모니터 두 대와 벽(left, right, wall)에는 그 작품의 화면 사진이 걸리므로, 작품을 바꾸려면 이 목록만 고치면 된다.
 * 바닥(floor)은 트랙과 모형차라 자이카 자리다.
 * 역할·상·주소·그림은 lib/journey.ts의 것을 쓰고, 여기에는 화면 옆에 놓을 짧은 글만 적는다.
 */
export interface Scene {
  slot: Slot
  entry: Entry
  title: Text
  stuck: Text
  did: Text
  result: Text
}

const of = (ko: string) => JOURNEY.find((e) => e.name.ko === ko)!

export const SCENES: Scene[] = [
  {
    slot: 'floor',
    entry: of('자이카 자율주행'),
    title: { ko: '차가 스스로 트랙을 돕니다', en: 'A car that drives itself around the track' },
    stuck: { ko: '거리 센서가 장애물을 잡는데도 차가 부딪혔습니다.', en: 'The sensors picked up obstacles, yet the car still hit them.' },
    did: {
      ko: '앞뒤 센서를 번갈아 기다리느라 멈추는 것이 원인이었습니다. 앞뒤를 따로 읽게 바꿨습니다.',
      en: 'The program stalled while waiting on the front and rear sensors in turn. I made it read them separately.',
    },
    result: { ko: '감점을 포함해 146초에 5바퀴를 완주하고 2위를 했습니다.', en: 'Five laps in 146 seconds including penalties, second place.' },
  },
  {
    slot: 'left',
    entry: of('Check-Six'),
    title: { ko: 'AI가 전투기를 몹니다', en: 'An AI flies the fighter jet' },
    stuck: { ko: 'AI에게 비행기 날개까지 직접 움직이게 했더니 성능이 나오지 않았습니다.', en: 'Letting the AI move the control surfaces directly did not work well.' },
    did: {
      ko: 'AI는 어디로 날지만 정하고, 조종은 별도 제어기가 맡도록 바꿨습니다.',
      en: 'I changed it so the AI only decides where to fly, and a separate controller does the flying.',
    },
    result: { ko: '290팀 중 8강에 들었습니다.', en: 'We reached the top 8 of 290 teams.' },
  },
  {
    slot: 'right',
    entry: of('계약똑똑'),
    title: { ko: '계약서에서 위험한 조항을 찾습니다', en: 'Finds the risky clauses in a lease' },
    stuck: { ko: '학습 자료의 85%가 한 가지 등급으로 쏠려 정확도가 33%에 그쳤습니다.', en: '85% of the training data fell into one risk level, and accuracy was only 33%.' },
    did: {
      ko: '7,471건의 등급을 다시 붙여 학습시키고, 시험용 계약서 19종으로 답을 확인했습니다.',
      en: 'I had 7,471 examples relabeled, retrained the model, and checked it against 19 test contracts I wrote.',
    },
    result: { ko: '시험용 계약서 19종의 종류와 위험 등급을 모두 맞혔습니다.', en: 'It got the type and risk level right on all 19 test contracts.' },
  },
  {
    slot: 'wall',
    entry: of('청년주택 지도'),
    title: { ko: '흩어진 청년주택을 지도 하나에 모읍니다', en: 'Scattered youth housing, on one map' },
    stuck: { ko: '공고가 기관마다 엑셀, PDF, 게시판으로 따로 올라옵니다.', en: 'Each agency posts notices its own way: spreadsheets, PDFs or web boards.' },
    did: { ko: '형식이 다른 공고를 읽어 한 지도에 모으고, 매일 자동으로 갱신되게 했습니다.', en: 'I read all those formats into one map and made it update itself every day.' },
    result: { ko: '지금도 운영하고 있습니다.', en: 'It is still running.' },
  },
]

/** 방 다음에 카드로 먼저 보여 줄 작품. 나머지는 '모두 보기' 안의 연표에 있다. */
export const MORE = ['gachi-haebom', 'chosun-insight', 'ansmartfarm', 'vocab-curator', 'finbert-vs-llm', 'wallflow']

/** 장면은 아니지만 누르면 작업 페이지로 가는 물건 */
const side = (slug: string) => SIDE.find((p) => p.slug === slug)!
export const PROPS = [
  { id: 'jet', ...of('Check-Six') },
  { id: 'go', ...side('online-go') },
  { id: 'ipod', ...side('ithmb-converter') },
]
