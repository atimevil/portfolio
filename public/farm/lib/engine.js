// 설계 엔진 — 자료 로드, 부지 분석, 배치 생성, 비용·점수 산정, 작물 추천
// 계산 로직은 web/app.js에서 이식했다. DOM 접근 없이 순수 함수로 재구성.
"use strict";

import { parseCSV, toNumber } from "./csv.js";
import {
  getBounds, polygonArea, polygonPerimeter,
  geoPointsToMeters, normalizeBoundaryMeters, sortByAngle,
  longestEdgeAngle, rotatePoints, largestRectInPolygon, bandInterval, round1, round2,
} from "./geo.js";

const DATA_PATH = "data/processed/";
const PROFILE_PATH = "data/design_profiles.json";

export const GRADES = ["기본형", "표준형", "고급형"];
export const GRADE_SCORE = { "기본형": 1, "표준형": 2, "고급형": 3 };

export const LAYOUT_PARAMS = {
  marginM: 1.5,
  utilityStripM: 5,
  minGreenhouseSideM: 6,
  growEfficiency: 0.7,
  equipmentMinAreaM2: 15,
  // 단동 하우스 표준 규격 — 폭(스팬) 8m, 동 사이 이격 1.5m, 최소 길이 12m
  singleSpanM: 8,
  singleGapM: 1.5,
  singleMinLengthM: 12,
};

// UI 작물명 + 재배방식 → crop_economics.csv 작물명
export const CROP_MAP = {
  "상추|토경": "시설상추",
  "상추|수경": "시설상추",
  "토마토|토경": "시설토마토(토경)",
  "토마토|수경": "시설토마토(수경)",
  "방울토마토|토경": "시설방울토마토(토경)",
  "방울토마토|수경": "시설방울토마토(수경)",
  "딸기|토경": "시설딸기(토경)",
  "딸기|수경": "시설딸기(수경)",
  "오이|토경": "시설오이",
  "오이|수경": "시설오이",
  "파프리카|토경": "시설파프리카(착색단고추)",
  "파프리카|수경": "시설파프리카(착색단고추)",
};

// 자동화 등급별 ICT 구축 항목 (equipment_cost.csv 품목명, 산정 방식)
const ICT_BUILD = {
  "기본형": [
    ["단순환경관리 ICT패키지(표준사업비)", "area_per_0.33ha"],
    ["스마트팜 사전컨설팅(2시간1회)", "fixed"],
  ],
  "표준형": [
    ["복합환경관리 ICT패키지(표준사업비)", "area_per_0.33ha"],
    ["스마트팜 사전컨설팅(2시간1회)", "fixed"],
  ],
  "고급형": [
    ["복합환경관리 ICT패키지(표준사업비)", "area_per_0.33ha"],
    ["다겹보온커튼(수평권취식)", "per_m2"],
    ["풍향가변형 공기순환팬", "per_1980m2"],
    ["스마트팜 원격제어시스템 1식(ICT장비+개폐·관수 원격제어+CCTV)", "fixed"],
    ["스마트팜 사전컨설팅(2시간1회)", "fixed"],
  ],
};

let tables = {};
let designProfiles = [];
let designProfileById = {};

// ── 자료 로드 ──────────────────────────────────────────────

export async function loadData() {
  const files = [
    "greenhouse_cost.csv",
    "equipment_cost.csv",
    "crop_economics.csv",
    "crop_economics_regional.csv",
    "crop_layout.csv",
    "subsidy_programs.csv",
    "smartfarm_effects.csv",
  ];
  const errors = [];
  const entries = await Promise.all(files.map(async (file) => {
    try {
      const response = await fetch(DATA_PATH + file);
      if (!response.ok) throw new Error(`${file} 읽기 실패`);
      return [file, parseCSV(await response.text())];
    } catch (error) {
      console.warn(error);
      errors.push(file);
      return [file, []];
    }
  }));
  tables = Object.fromEntries(entries);

  try {
    const response = await fetch(PROFILE_PATH);
    if (!response.ok) throw new Error("design_profiles.json 읽기 실패");
    const data = await response.json();
    designProfiles = Array.isArray(data.profiles) && data.profiles.length ? data.profiles : [];
  } catch (error) {
    console.warn(error);
    errors.push("design_profiles.json");
    designProfiles = [];
  }
  designProfileById = Object.fromEntries(designProfiles.map((p) => [p.id, p]));

  if (!tables["greenhouse_cost.csv"].length) {
    throw new Error("핵심 단가 자료(greenhouse_cost.csv)를 읽지 못해 설계를 진행할 수 없습니다.");
  }
  return { errors };
}

export function getDesignProfiles() {
  return designProfiles;
}

export function getDesignProfile(profileId) {
  return designProfileById[profileId] || designProfiles[0] || null;
}

// 온실 구조 + 작물 조건에 맞는 기본 프로필을 고른다
export function suggestProfileId(greenhouse, crop, method) {
  const ids = designProfiles.map((p) => p.id);
  if (greenhouse === "철골유리온실") {
    if (["토마토", "방울토마토", "오이", "파프리카"].includes(crop) && ids.includes("high-wire-vegetable")) return "high-wire-vegetable";
    if (ids.includes("venlo-glass-premium")) return "venlo-glass-premium";
  }
  if (method === "수경" && crop === "상추" && ids.includes("nft-leafy-production")) return "nft-leafy-production";
  if (ids.includes("korean-rigid-panel")) return "korean-rigid-panel";
  return ids[0] || "";
}

// 온실 유형의 정부기준단가 정보 — 선택 카드에 근거로 노출
export function greenhouseUnitInfo(type) {
  const row = (tables["greenhouse_cost.csv"] || []).find((r) => r["온실유형"] === type && r["단가구분"] === "정부기준단가");
  if (!row) return null;
  return {
    unitWonPerM2: toNumber(row["단가_원_per_m2"]),
    year: row["기준연도"] || "",
    confidence: row["신뢰도"] || "",
    source: row["출처URL"] || "",
    basis: row["비고"] || "",
  };
}

// 자동화 등급별 포함 ICT 항목 라벨 — 선택 카드에 노출
export function gradeItems(grade) {
  return (ICT_BUILD[grade] || []).map(([name]) => name);
}

// ── AI 작물 추천 — 2024년 소득 통계(10a 기준) 순이익 상위 ──────

export function recommendCrops(limit = 3) {
  const rows = (tables["crop_economics.csv"] || []).filter((r) => r["조사연도"] === "2024");
  // csv 작물명 → UI 작물 역매핑. 통계가 방식을 구분할 때만 method를 채운다
  // (시설오이처럼 구분 없는 자료에 방식을 단정해 붙이지 않는다 — 자료에 없는 값 금지)
  const reverse = {};
  Object.entries(CROP_MAP).forEach(([key, csvName]) => {
    if (!reverse[csvName]) {
      const [crop] = key.split("|");
      const method = csvName.includes("(수경)") ? "수경" : csvName.includes("(토경)") ? "토경" : null;
      reverse[csvName] = { crop, method };
    }
  });
  return rows
    .filter((r) => reverse[r["작물명"]])
    .map((r) => ({
      ...reverse[r["작물명"]],
      csvName: r["작물명"],
      unit: r["단위"] || "10a",
      year: 2024,
      revenueWon: toNumber(r["총수입(원)"]),
      operatingWon: toNumber(r["경영비(원)"]),
      profitWon: toNumber(r["소득(원)"]),
      profitRatePct: toNumber(r["소득률(%)"]),
      source: r["출처URL"] || "",
    }))
    .sort((a, b) => b.profitWon - a.profitWon)
    .slice(0, limit);
}

// 지역별 통계 — 추천 카드의 참고 정보로 노출
export function regionalStats(csvName) {
  return (tables["crop_economics_regional.csv"] || [])
    .filter((r) => r["작물명"] === csvName && r["조사연도"] === "2024")
    .map((r) => ({
      region: r["지역"],
      profitWon: toNumber(r["소득(원)"]),
      profitRatePct: toNumber(r["소득률(%)"]),
      source: r["출처"] || "",
    }))
    .sort((a, b) => b.profitWon - a.profitWon);
}

// 스마트팜 도입 효과 통계 — 리포트 근거용
export function smartfarmEffects() {
  return tables["smartfarm_effects.csv"] || [];
}

// ── 부지 ──────────────────────────────────────────────────

export function boundaryFromMapPoints(mapPoints) {
  if (mapPoints.length < 3) throw new Error("지도에서 경계점을 3개 이상 찍어주세요.");
  // 각도 정렬로 자기 교차(모래시계) 다각형을 방지한다
  let points = sortByAngle(geoPointsToMeters(mapPoints));
  // 가장 긴 변이 수평이 되도록 회전 — 기울어진 부지도 땅 방향에 맞춰 온실을 배치한다
  points = rotatePoints(points, -longestEdgeAngle(points));
  return normalizeBoundaryMeters(points);
}

export function analyzeSite(boundary) {
  const bbox = getBounds(boundary);
  const area = polygonArea(boundary);
  const bboxArea = bbox.width * bbox.height;
  const compactness = bboxArea > 0 ? area / bboxArea : 0;
  const usableWidth = Math.max(0, bbox.width - LAYOUT_PARAMS.marginM * 2);
  const usableLength = Math.max(0, bbox.height - LAYOUT_PARAMS.marginM * 2);
  return {
    boundary,
    areaM2: round1(area),
    perimeterM: round1(polygonPerimeter(boundary)),
    bounds: bbox,
    shapeEfficiencyPct: round1(compactness * 100),
    usableAreaM2: round1(usableWidth * usableLength * Math.min(1, compactness)),
  };
}

// ── 배치 생성 ──────────────────────────────────────────────

// input.arrangement: "연동"(베이 양자화된 최대 내접 1동) | "단동"(주차장식 줄 배치 여러 동)
export function buildLayout(site, input) {
  const profile = getDesignProfile(input.profileId);
  const layoutRules = profile?.layout || {};
  const roofRules = profile?.roof || {};
  const bedRules = profile?.bed || {};
  const bbox = site.bounds;
  const margin = LAYOUT_PARAMS.marginM;
  const strip = layoutRules.utilityStripM ?? LAYOUT_PARAMS.utilityStripM;
  // 철골 유리온실은 구조 특성상 연동 1동으로 고정한다
  const arrangement = input.arrangement === "단동" && input.greenhouse !== "철골유리온실" ? "단동" : "연동";

  const greenhouses = [];
  const unit = { mode: arrangement, count: 1, bays: null };
  let utility = null;

  const roads = [];
  const roadW = 5;   // 블록 사이 관리도로 폭
  const maxBlock = Math.max(30, input.maxBlockM || 60);

  if (arrangement === "연동") {
    // 최대 내접 직사각형을 찾고, 임계 크기를 넘으면 관리도로를 사이에 두고 블록으로 나눈다
    const rect = largestRectInPolygon(site.boundary, bbox);
    if (!rect) throw new Error("부지 안에서 온실을 배치할 공간을 찾지 못했습니다. 부지를 더 넓게 그려주세요.");
    const inner = {
      x: rect.x + margin,
      y: rect.y + margin,
      w: rect.w - margin * 2,
      h: rect.h - margin * 2 - strip,
    };
    if (inner.w < LAYOUT_PARAMS.minGreenhouseSideM || inner.h < LAYOUT_PARAMS.minGreenhouseSideM) {
      throw new Error("경계 이격과 부대시설 공간을 제외하면 온실 배치가 어렵습니다. 부지를 더 넓게 그려주세요.");
    }
    // 블록 분할 수 계산 — 각 블록 한 변이 maxBlock 이하가 되도록
    let kx = Math.max(1, Math.ceil(inner.w / maxBlock));
    let blockW = (inner.w - (kx - 1) * roadW) / kx;
    while (kx > 1 && blockW < LAYOUT_PARAMS.minGreenhouseSideM * 2) {
      kx -= 1;
      blockW = (inner.w - (kx - 1) * roadW) / kx;
    }
    let ky = Math.max(1, Math.ceil(inner.h / maxBlock));
    let blockH = (inner.h - (ky - 1) * roadW) / ky;
    while (ky > 1 && blockH < LAYOUT_PARAMS.minGreenhouseSideM * 2) {
      ky -= 1;
      blockH = (inner.h - (ky - 1) * roadW) / ky;
    }

    const bayM = roofRules.bayTargetM || 6.4;
    let firstBays = null;
    for (let j = 0; j < ky; j += 1) {
      for (let i = 0; i < kx; i += 1) {
        const bx = inner.x + i * (blockW + roadW);
        const by = inner.y + j * (blockH + roadW);
        const bays = Math.floor(blockW / bayM);
        const w = bays >= 2 ? bays * bayM : blockW;
        if (firstBays === null) firstBays = bays >= 2 ? bays : null;
        greenhouses.push(normalizeRect({ x: bx + (blockW - w) / 2, y: by, w, h: blockH }));
      }
    }
    // 관리도로 — 세로/가로 각각
    for (let i = 1; i < kx; i += 1) {
      roads.push(normalizeRect({ x: inner.x + i * blockW + (i - 1) * roadW, y: inner.y, w: roadW, h: inner.h }));
    }
    for (let j = 1; j < ky; j += 1) {
      roads.push(normalizeRect({ x: inner.x, y: inner.y + j * blockH + (j - 1) * roadW, w: inner.w, h: roadW }));
    }
    unit.count = greenhouses.length;
    unit.bays = greenhouses.length === 1 ? firstBays : null;
    utility = {
      x: inner.x,
      y: inner.y + inner.h + 0.5,
      w: inner.w,
      h: Math.max(3, Math.min(strip - 0.5, bbox.maxY - (inner.y + inner.h + 0.5) - margin)),
    };
  } else {
    // 단동 주차장식 패킹: span 폭 밴드를 위에서부터 쓸어내리며, 각 줄에 들어가는 최대 길이의 하우스를 놓는다
    const span = input.singleSpanM || LAYOUT_PARAMS.singleSpanM;
    const gap = input.singleGapM ?? LAYOUT_PARAMS.singleGapM;
    const yStart = bbox.minY + margin;
    const yEnd = bbox.maxY - margin - strip;
    for (let y = yStart; y + span <= yEnd + 0.01; y += span + gap) {
      const band = bandInterval(site.boundary, y, y + span);
      if (!band) continue;
      const w = band.x1 - band.x0 - 1;
      if (w < LAYOUT_PARAMS.singleMinLengthM) continue;
      // 한 동이 maxBlock보다 길면 통행 브레이크(3m)를 넣어 분할한다
      const k = Math.max(1, Math.ceil(w / maxBlock));
      const segW = (w - (k - 1) * 3) / k;
      if (segW < LAYOUT_PARAMS.singleMinLengthM) {
        greenhouses.push(normalizeRect({ x: band.x0 + 0.5, y, w, h: span }));
        continue;
      }
      for (let s = 0; s < k; s += 1) {
        greenhouses.push(normalizeRect({ x: band.x0 + 0.5 + s * (segW + 3), y, w: segW, h: span }));
      }
    }
    if (!greenhouses.length) {
      throw new Error("단동 하우스(8×12m 이상)를 배치할 공간이 없습니다. 부지를 더 넓게 그리거나 연동 방식을 선택하세요.");
    }
    unit.count = greenhouses.length;
    const utilY = yEnd + 0.5;
    const utilBand = bandInterval(site.boundary, utilY, utilY + Math.max(3, strip - 1));
    if (utilBand && utilBand.x1 - utilBand.x0 > 8) {
      utility = { x: utilBand.x0 + 0.5, y: utilY, w: utilBand.x1 - utilBand.x0 - 1, h: Math.max(3, strip - 1) };
    }
  }

  const objects = [];
  objects.push(makeObj("site-boundary", "부지 경계", "boundary", 0, 0, 0, 0, { points: site.boundary, heightM: 0.02 }));
  roads.forEach((road, idx) => {
    objects.push(makeObj(`road-${idx + 1}`, "관리도로", "road", road.x, road.y, road.w, road.h, { heightM: 0.05 }));
  });
  const greenhouseHeight = (roofRules.sideHeightM ?? (input.greenhouse === "철골유리온실" ? 3.2 : 2.9))
    + (roofRules.roofRiseM ?? (input.greenhouse === "철골유리온실" ? 1.5 : 1.25));

  const cropSpec = getCropLayoutSpec(input.crop, input.method);
  const interiorSpec = {
    bedWidth: cropSpec.bedWidthM * (layoutRules.bedWidthMultiplier ?? 1),
    aisleWidth: cropSpec.aisleWidthM * (layoutRules.aisleWidthMultiplier ?? 1),
    sidePath: layoutRules.sidePathM ?? 1.0,
    headerPath: layoutRules.headerPathM ?? 1.4,
    bedHeightM: input.method === "수경" ? 0.75 : 0.35,
    levels: Math.max(1, bedRules.levels || 1),
    channelRows: Math.max(1, bedRules.channelRows || 2),
    support: bedRules.support || "bench",
  };

  let bedSeq = 0;
  greenhouses.forEach((gh, idx) => {
    const prefix = greenhouses.length > 1 ? `gh${idx + 1}-` : "";
    const label = greenhouses.length > 1 ? `온실 ${idx + 1}동` : "온실";
    objects.push(makeObj(`${prefix}greenhouse`, label, "greenhouse", gh.x, gh.y, gh.w, gh.h, {
      heightM: greenhouseHeight,
      designProfileId: profile?.id || "",
    }));
    bedSeq = arrangement === "단동"
      ? addInteriorAlong(objects, gh, prefix, interiorSpec, bedSeq)
      : addInteriorAcross(objects, gh, prefix, interiorSpec, bedSeq);
  });

  // 부대시설(설비실·저장·양액탱크)은 공용 1개소 — 부지 폭이 아니라 한 블록 폭 기준으로
  // 크기를 잡아, 부지가 넓어져도 좌우로 무한정 늘어나지 않게 한다
  const main = greenhouses.reduce((a, b) => (b.w * b.h > a.w * a.h ? b : a));
  if (utility && utility.h >= 3) {
    const utilRef = Math.min(utility.w, maxBlock);
    const roomW = Math.max(5, utilRef * (layoutRules.serviceRoomRatio ?? 0.28));
    const storageW = Math.max(4, utilRef * (layoutRules.storageRatio ?? 0.2));
    objects.push(makeObj("equipment-room", "설비실", "equipment", utility.x, utility.y, roomW, utility.h, { heightM: 2.8 }));
    objects.push(makeObj("storage-room", "저장공간", "storage", utility.x + roomW + 0.6, utility.y, storageW, utility.h, { heightM: 2.4 }));
    objects.push(makeObj("nutrient-tank", "양액탱크", "irrigation", utility.x + roomW + storageW + 1.2, utility.y + 0.4, Math.min(5.4, utilRef * (layoutRules.nutrientTankRatio ?? 0.16)), Math.max(2.2, utility.h - 0.8), { heightM: 1.6 }));
  }

  // 센서·동별 설비는 모든 동에 넣는다 — TestFit처럼 각 동이 자립적인 단위가 되도록.
  // 외부기상대는 부지당 1대라 온실 반복문 밖에서 가장 오른쪽 동 옆에 세운다
  const mergedFeatures = { ...(profile?.features || {}), ...(input.featureOverrides || {}) };
  greenhouses.forEach((gh, idx) => {
    const prefix = greenhouses.length > 1 ? `gh${idx + 1}-` : "";
    if (utility && utility.h >= 3) {
      objects.push(makeObj(`${prefix}irrigation-line`, "관수·양액 라인", "irrigation", gh.x + gh.w - 0.6, gh.y + 0.8, 0.35, gh.h - 1.6, { heightM: 0.2 }));
    }
    addSensors(objects, gh, input.grade, prefix);
    addProfileFeatures(objects, gh, profile, mergedFeatures, prefix);
  });
  if (mergedFeatures.weatherStation) {
    const east = greenhouses.reduce((a, b) => (b.x + b.w > a.x + a.w ? b : a));
    objects.push(makeObj("weather-station", "외부기상대", "sensor", east.x + east.w + 0.5, east.y + 1.0, 0.4, 0.4, {
      heightM: 2.4,
      profileFeature: "weatherStation",
    }));
  }

  // 드래그로 옮긴 시설 위치 반영 (KPI 계산 전에 적용해야 한다)
  if (input.movedObjects) {
    objects.forEach((obj) => {
      const moved = input.movedObjects[obj.id];
      if (moved) {
        obj.x = moved.x;
        obj.y = moved.y;
      }
    });
  }
  // TestFit식 리플로우 — 온실 안으로 들어온 시설과 겹치는 베드를 자동 분할한다
  resolveBedCollisions(objects);

  const growArea = objects.filter((obj) => obj.type === "bed").reduce((sum, obj) => sum + obj.areaM2, 0);
  const serviceArea = objects.filter((obj) => ["equipment", "storage", "irrigation"].includes(obj.type)).reduce((sum, obj) => sum + obj.areaM2, 0);
  const greenhouseArea = greenhouses.reduce((sum, gh) => sum + gh.w * gh.h, 0);
  const bedCount = objects.filter((obj) => obj.type === "bed").length;

  return {
    greenhouse: main,
    greenhouses,
    unit,
    growAreaM2: round1(growArea),
    serviceAreaM2: round1(serviceArea),
    greenhouseAreaM2: round1(greenhouseArea),
    objects,
    cropSpec,
    bedCount,
    spaceUtilizationPct: round1((growArea / site.areaM2) * 100),
    greenhouseOccupancyPct: round1((greenhouseArea / site.areaM2) * 100),
  };
}

// 연동형 내부: 베드가 세로(깊이) 방향으로 늘어선 기존 배치
function addInteriorAcross(objects, gh, prefix, spec, bedSeq) {
  objects.push(makeObj(`${prefix}work-path-front`, "주 작업로", "aisle", gh.x + 0.6, gh.y + 0.4, gh.w - 1.2, 0.9, { heightM: 0.03 }));
  objects.push(makeObj(`${prefix}work-path-back`, "후면 점검로", "aisle", gh.x + 0.6, gh.y + gh.h - 1.3, gh.w - 1.2, 0.9, { heightM: 0.03 }));

  const availableW = Math.max(0, gh.w - spec.sidePath * 2);
  const count = Math.max(1, Math.floor((availableW + spec.aisleWidth) / (spec.bedWidth + spec.aisleWidth)));
  const usedW = count * spec.bedWidth + (count - 1) * spec.aisleWidth;
  const startX = gh.x + (gh.w - usedW) / 2;
  const bedY = gh.y + spec.headerPath;
  const bedH = Math.max(2, gh.h - spec.headerPath * 2);

  for (let i = 0; i < count; i += 1) {
    const x = startX + i * (spec.bedWidth + spec.aisleWidth);
    bedSeq += 1;
    objects.push(makeObj(`${prefix}bed-${i + 1}`, `재배베드 ${bedSeq}`, "bed", x, bedY, spec.bedWidth, bedH, {
      heightM: spec.bedHeightM,
      levels: spec.levels,
      channelRows: spec.channelRows,
      support: spec.support,
    }));
    if (i < count - 1) {
      objects.push(makeObj(`${prefix}aisle-${i + 1}`, "작업 통로", "aisle", x + spec.bedWidth, bedY, spec.aisleWidth, bedH, { heightM: 0.03 }));
    }
  }
  return bedSeq;
}

// 시설(설비실·저장공간·양액탱크)이 베드 위로 이동하면, 겹치는 베드를 장애물 앞뒤로 잘라 분할한다.
// 남는 조각이 2m 미만이면 제거 — 재배면적 KPI가 정직하게 줄어든다.
function resolveBedCollisions(objects) {
  const CLEAR = 0.5;      // 시설 주변 작업 여유
  const MIN_SEG = 2;      // 살릴 최소 베드 길이
  const obstacles = objects.filter((o) => o.type === "equipment" || o.type === "storage" || o.id === "nutrient-tank");
  if (!obstacles.length) return;

  const result = [];
  objects.forEach((bed) => {
    if (bed.type !== "bed") {
      result.push(bed);
      return;
    }
    const vertical = bed.lengthM >= bed.widthM;   // 긴 축 방향
    const start = vertical ? bed.y : bed.x;
    const end = vertical ? bed.y + bed.lengthM : bed.x + bed.widthM;
    let segments = [[start, end]];

    obstacles.forEach((ob) => {
      // 짧은 축(교차 방향)에서 겹치는 장애물만 본다
      const crossHit = vertical
        ? ob.x < bed.x + bed.widthM + 0.2 && ob.x + ob.widthM > bed.x - 0.2
        : ob.y < bed.y + bed.lengthM + 0.2 && ob.y + ob.lengthM > bed.y - 0.2;
      if (!crossHit) return;
      const o0 = (vertical ? ob.y : ob.x) - CLEAR;
      const o1 = (vertical ? ob.y + ob.lengthM : ob.x + ob.widthM) + CLEAR;
      segments = segments.flatMap(([s0, s1]) => {
        if (o1 <= s0 || o0 >= s1) return [[s0, s1]];
        const kept = [];
        if (o0 - s0 >= MIN_SEG) kept.push([s0, o0]);
        if (s1 - o1 >= MIN_SEG) kept.push([o1, s1]);
        return kept;
      });
    });

    const untouched = segments.length === 1 && segments[0][0] === start && segments[0][1] === end;
    if (untouched) {
      result.push(bed);
      return;
    }
    segments.forEach(([s0, s1], idx) => {
      const clone = { ...bed, id: idx === 0 ? bed.id : `${bed.id}-s${idx + 1}` };
      if (vertical) {
        clone.y = round2(s0);
        clone.lengthM = round2(s1 - s0);
      } else {
        clone.x = round2(s0);
        clone.widthM = round2(s1 - s0);
      }
      clone.areaM2 = round1(clone.widthM * clone.lengthM);
      result.push(clone);
    });
  });

  objects.length = 0;
  objects.push(...result);
}

// 단동형 내부: 좁고 긴 하우스 — 베드가 길이 방향으로 길게 눕는다
function addInteriorAlong(objects, gh, prefix, spec, bedSeq) {
  objects.push(makeObj(`${prefix}work-path-front`, "출입 통로", "aisle", gh.x + 0.3, gh.y + 0.3, 0.9, gh.h - 0.6, { heightM: 0.03 }));

  const availableH = Math.max(0, gh.h - 0.8);
  const rows = Math.max(1, Math.floor((availableH + spec.aisleWidth) / (spec.bedWidth + spec.aisleWidth)));
  const usedH = rows * spec.bedWidth + (rows - 1) * spec.aisleWidth;
  const startY = gh.y + (gh.h - usedH) / 2;
  const bedX = gh.x + 1.4;
  const bedW = Math.max(2, gh.w - 2.2);

  for (let r = 0; r < rows; r += 1) {
    const y = startY + r * (spec.bedWidth + spec.aisleWidth);
    bedSeq += 1;
    objects.push(makeObj(`${prefix}bed-${r + 1}`, `재배베드 ${bedSeq}`, "bed", bedX, y, bedW, spec.bedWidth, {
      heightM: spec.bedHeightM,
      levels: spec.levels,
      channelRows: spec.channelRows,
      support: spec.support,
    }));
    if (r < rows - 1) {
      objects.push(makeObj(`${prefix}aisle-${r + 1}`, "작업 통로", "aisle", bedX, y + spec.bedWidth, bedW, spec.aisleWidth, { heightM: 0.03 }));
    }
  }
  return bedSeq;
}

function normalizeRect(rect) {
  return { x: round2(rect.x), y: round2(rect.y), w: round2(rect.w), h: round2(rect.h) };
}

function makeObj(id, label, type, x, y, w, h, extra = {}) {
  return {
    id,
    label,
    type,
    x: round2(x),
    y: round2(y),
    widthM: round2(w),
    lengthM: round2(h),
    areaM2: round1(Math.max(0, w * h)),
    rotationDeg: extra.rotationDeg || 0,
    heightM: extra.heightM || 0.2,
    points: extra.points || null,
    levels: extra.levels || 1,
    channelRows: extra.channelRows || 1,
    support: extra.support || null,
    designProfileId: extra.designProfileId || null,
    profileFeature: extra.profileFeature || null,
  };
}

function getCropLayoutSpec(crop, method) {
  const rows = (tables["crop_layout.csv"] || []).filter((row) => row["작물"] && row["작물"].includes(crop) && row["재배방식"].includes(method));
  const row = rows[0] || {};
  return {
    source: row["출처URL"] || "기본 배치 파라미터",
    note: row["비고"] || "작물별 자료가 부족해 기본 베드 폭과 통로 폭을 적용",
    bedWidthM: cmRangeToM(row["베드폭_cm"], method === "수경" ? 120 : 100),
    aisleWidthM: cmRangeToM(row["통로폭_cm"], method === "수경" ? 80 : 90),
  };
}

function addSensors(objects, greenhouse, grade, prefix = "") {
  const sensorDefs = [
    ["sensor-temp", "온습도", 0.25, 0.25],
    ["sensor-light", "조도", 0.75, 0.25],
  ];
  if (GRADE_SCORE[grade] >= 2) {
    sensorDefs.push(["sensor-co2", "CO2", 0.5, 0.5], ["sensor-ph", "pH/EC", 0.25, 0.75]);
  }
  if (GRADE_SCORE[grade] >= 3) {
    sensorDefs.push(["sensor-cctv", "CCTV", 0.75, 0.75], ["sensor-energy", "에너지", 0.5, 0.15]);
  }
  sensorDefs.forEach(([id, label, px, py]) => {
    objects.push(makeObj(`${prefix}${id}`, label, "sensor", greenhouse.x + greenhouse.w * px - 0.2, greenhouse.y + greenhouse.h * py - 0.2, 0.4, 0.4, { heightM: 1.8 }));
  });
}

function addProfileFeatures(objects, greenhouse, profile, features = profile?.features || {}, prefix = "") {
  const roof = profile?.roof || {};
  const greenhouseTop = (roof.sideHeightM ?? 3.0) + (roof.roofRiseM ?? 1.2);

  if (features.shadeCurtain) {
    objects.push(makeObj(`${prefix}shade-curtain`, "차광·보온 커튼", "curtain", greenhouse.x + 0.8, greenhouse.y + greenhouse.h * 0.48, greenhouse.w - 1.6, 0.28, {
      heightM: Math.max(2.6, greenhouseTop - 0.8),
      profileFeature: "shadeCurtain",
    }));
  }

  if (roof.gutter) {
    objects.push(makeObj(`${prefix}gutter-left`, "좌측 배수거터", "gutter", greenhouse.x + 0.2, greenhouse.y, 0.16, greenhouse.h, {
      heightM: roof.sideHeightM ?? 3,
      profileFeature: "gutter",
    }));
    objects.push(makeObj(`${prefix}gutter-right`, "우측 배수거터", "gutter", greenhouse.x + greenhouse.w - 0.36, greenhouse.y, 0.16, greenhouse.h, {
      heightM: roof.sideHeightM ?? 3,
      profileFeature: "gutter",
    }));
  }

  if (features.circulationFans) {
    const fanCount = greenhouse.h > 42 ? 4 : 2;
    for (let i = 0; i < fanCount; i += 1) {
      const y = greenhouse.y + greenhouse.h * ((i + 1) / (fanCount + 1));
      objects.push(makeObj(`${prefix}circulation-fan-${i + 1}`, `순환팬 ${i + 1}`, "fan", greenhouse.x + greenhouse.w - 0.75, y - 0.3, 0.55, 0.55, {
        heightM: Math.max(2.0, (roof.sideHeightM ?? 3) - 0.5),
        profileFeature: "circulationFans",
      }));
    }
  }

  if (features.climateUnit) {
    objects.push(makeObj(`${prefix}climate-unit`, "복합환경제어기", "climate", greenhouse.x + 0.7, greenhouse.y + 0.7, 1.4, 0.8, {
      heightM: 1.2,
      profileFeature: "climateUnit",
    }));
  }

  if (features.returnPipe) {
    objects.push(makeObj(`${prefix}nutrient-return-line`, "양액 회수 라인", "irrigation", greenhouse.x + 0.25, greenhouse.y + 0.9, 0.28, greenhouse.h - 1.8, {
      heightM: 0.18,
      profileFeature: "returnPipe",
    }));
  }

  // 외부기상대는 부지당 1대 — buildLayout에서 온실 반복문 밖에 배치한다

  if (features.trellis) {
    objects.push(makeObj(`${prefix}trellis-wire`, "고선식 지지 와이어", "support", greenhouse.x + 1.0, greenhouse.y + greenhouse.h * 0.5 - 0.12, greenhouse.w - 2.0, 0.24, {
      heightM: Math.max(3.2, greenhouseTop - 0.9),
      profileFeature: "trellis",
    }));
  }
}

// ── 비용·점수 평가 ─────────────────────────────────────────

export function evaluatePlan(input, site, layout, grade) {
  const ghItem = greenhouseCost(layout.greenhouseAreaM2, input.greenhouse);
  const ictItems = ictCost(layout.greenhouseAreaM2, grade);
  const costItems = [ghItem, ...ictItems];
  const totalCost = costItems.reduce((sum, item) => sum + item.amountWon, 0);
  const op = operatingCost(input.crop, input.method, layout.growAreaM2);
  if (op.annualProfitWon > 0) {
    op.paybackYears = round1(totalCost / op.annualProfitWon);
    op.paybackNote = "총구축비 ÷ 연간소득 단순 계산, 보조금·융자·금리·판로 변동 미반영";
  }
  const budgetDiff = input.budget - totalCost;
  const budgetFitScore = budgetDiff >= 0 ? 36 : Math.max(0, 36 + budgetDiff / input.budget * 36);
  const utilizationScore = Math.min(24, layout.spaceUtilizationPct / 60 * 24);
  const automationScore = GRADE_SCORE[grade] * 8;
  const accessScore = Math.min(16, 8 + layout.bedCount * 0.35 + (layout.serviceAreaM2 > 0 ? 4 : 0));
  const score = Math.round(budgetFitScore + utilizationScore + automationScore + accessScore);
  const budgetFit = budgetDiff >= 0 ? "예산 내" : "예산 초과";
  const maxArea = totalCost > input.budget ? estimateBudgetFitArea(input.budget, layout.greenhouseAreaM2, costItems) : null;
  return {
    grade,
    site,
    layout,
    objects: layout.objects,
    greenhouseAreaM2: layout.greenhouseAreaM2,
    growAreaM2: layout.growAreaM2,
    spaceUtilizationPct: layout.spaceUtilizationPct,
    greenhouseOccupancyPct: layout.greenhouseOccupancyPct,
    bedCount: layout.bedCount,
    cropSpec: layout.cropSpec,
    costItems,
    totalCostWon: Math.round(totalCost),
    operating: op,
    budget: {
      inputBudgetWon: input.budget,
      diffWon: Math.round(budgetDiff),
      status: budgetFit,
      maxGreenhouseAreaM2: maxArea ? round1(maxArea) : null,
      reductionPct: maxArea ? round1((1 - maxArea / layout.greenhouseAreaM2) * 100) : 0,
    },
    score,
    warnings: buildWarnings(input, grade),
  };
}

function greenhouseCost(areaM2, greenhouseType) {
  const row = tables["greenhouse_cost.csv"].find((r) => r["온실유형"] === greenhouseType && r["단가구분"] === "정부기준단가");
  const unit = toNumber(row?.["단가_원_per_m2"]);
  const displayName = greenhouseType === "철골유리온실" ? "고급형 유리온실 구조물" : "보급형 스마트온실 구조물";
  return {
    category: "온실 구조물",
    label: displayName,
    amountWon: Math.round(areaM2 * unit),
    calculation: `${formatArea(areaM2)}㎡ × ${formatMoney(unit)}원/㎡`,
    source: row?.["출처URL"] || "",
    basis: row?.["비고"] || "",
    confidence: row?.["신뢰도"] || "",
    variable: true,
  };
}

function ictCost(areaM2, grade) {
  return ICT_BUILD[grade].map(([name, scale]) => {
    const row = latestByYear((tables["equipment_cost.csv"] || []).filter((r) => r["품목명"] === name));
    const unit = toNumber(row?.["단가_원"]);
    let amount = unit;
    let calculation = "1식";
    let variable = false;
    if (scale === "area_per_0.33ha") {
      amount = unit * areaM2 / 3300;
      calculation = `${formatMoney(unit)}원/0.33ha × ${formatArea(areaM2)}㎡`;
      variable = true;
    } else if (scale === "per_m2") {
      amount = unit * areaM2;
      calculation = `${formatMoney(unit)}원/㎡ × ${formatArea(areaM2)}㎡`;
      variable = true;
    } else if (scale === "per_1980m2") {
      amount = unit * areaM2 / 1980;
      calculation = `${formatMoney(unit)}원/1,980㎡ × ${formatArea(areaM2)}㎡`;
      variable = true;
    }
    return {
      category: row?.["품목분류"] || "ICT 장비",
      label: name,
      amountWon: Math.round(amount),
      calculation,
      source: row?.["출처URL"] || "",
      basis: row?.["비고"] || "",
      confidence: row?.["신뢰도"] || "",
      variable,
    };
  });
}

function operatingCost(crop, method, growAreaM2) {
  const cropName = CROP_MAP[`${crop}|${method}`];
  const row = (tables["crop_economics.csv"] || []).find((r) => r["작물명"] === cropName && r["조사연도"] === "2024");
  if (!row) {
    return { cropName, note: "작물 경영비 데이터가 없어 운영비를 산출하지 못했습니다." };
  }
  const scale = growAreaM2 / 1000;
  const income = toNumber(row["총수입(원)"]) * scale;
  const cost = toNumber(row["경영비(원)"]) * scale;
  const profit = toNumber(row["소득(원)"]) * scale;
  const detailCols = ["수도광열비(원)", "고용노동비(원)", "종자종묘비(원)", "기타재료비(원)", "영농시설상각비(원)", "대농구상각비(원)", "무기질비료비(원)", "농약비(원)"];
  return {
    cropName,
    year: 2024,
    annualRevenueWon: Math.round(income),
    annualOperatingCostWon: Math.round(cost),
    annualProfitWon: Math.round(profit),
    profitRatePct: toNumber(row["소득률(%)"]),
    details: detailCols
      .map((col) => ({ label: col.replace("(원)", ""), amountWon: Math.round(toNumber(row[col]) * scale) }))
      .filter((item) => item.amountWon > 0)
      .sort((a, b) => b.amountWon - a.amountWon)
      .slice(0, 5),
    source: row["출처URL"],
  };
}

function estimateBudgetFitArea(budget, currentArea, costItems) {
  let fixed = 0;
  let perM2 = 0;
  costItems.forEach((item) => {
    if (item.variable) perM2 += item.amountWon / currentArea;
    else fixed += item.amountWon;
  });
  return perM2 > 0 ? Math.max(0, (budget - fixed) / perM2) : 0;
}

export function pickRecommendation(alternatives, selectedGrade) {
  const affordable = alternatives.filter((alt) => alt.budget.diffWon >= 0);
  if (affordable.length) {
    return affordable.sort((a, b) => b.score - a.score || GRADE_SCORE[b.grade] - GRADE_SCORE[a.grade])[0];
  }
  const selected = alternatives.find((alt) => alt.grade === selectedGrade);
  return selected || alternatives.sort((a, b) => b.score - a.score)[0];
}

function buildWarnings(input, grade) {
  const warnings = [
    "전기 인입, 토목, 인허가, 시공 조건별 편차는 견적 단계에서 별도 확인이 필요합니다.",
    "정부 기준단가는 계획 수립용 예시 기준이며 실제 시공 단가는 현장 조건에 따라 달라질 수 있습니다.",
  ];
  if (input.method === "수경" && grade === "기본형") {
    warnings.unshift("수경재배는 양액 자동공급 설비가 중요하므로 표준형 이상이 더 안정적입니다.");
  }
  return warnings;
}

// ── 보조사업 시나리오 ──────────────────────────────────────

export function subsidyScenario(plan) {
  const rows = tables["subsidy_programs.csv"] || [];
  const ghProgram = latestByYear(rows.filter((row) => row["사업명"].includes("온실신축") && row["신뢰도"] === "상"));
  const ictProgram = latestByYear(rows.filter((row) => row["사업명"].includes("시설보급") && row["신뢰도"] === "상"));
  if (!ghProgram || !ictProgram) return { summary: "보조사업 기준 데이터가 없어 시나리오를 만들지 못했습니다.", totalWon: null };
  const ghCost = plan.costItems.find((item) => item.category === "온실 구조물")?.amountWon || 0;
  const ictCostTotal = plan.costItems.filter((item) => item.category !== "온실 구조물").reduce((sum, item) => sum + item.amountWon, 0);
  const ghEligible = plan.greenhouseAreaM2 >= 3000 && plan.greenhouseAreaM2 <= 20000;
  const ghSubsidy = ghEligible ? ghCost * (toNumber(ghProgram["국고_pct"]) + toNumber(ghProgram["지방비_pct"])) / 100 : 0;
  const ictSubsidy = ictCostTotal * (toNumber(ictProgram["국고_pct"]) + toNumber(ictProgram["지방비_pct"])) / 100;
  const total = Math.round(ghSubsidy + ictSubsidy);
  const ghText = ghEligible
    ? "온실 구조물도 온실신축 사업 규모 요건에 들어갑니다"
    : `온실 면적 ${formatArea(plan.greenhouseAreaM2)}㎡는 온실신축 사업의 0.3ha 이상 요건에 미달할 수 있습니다`;
  return {
    totalWon: total,
    summary: `공모 선정 시나리오 기준으로 ${ghText}. ICT 장비는 시설보급 사업 기준을 적용할 수 있어 보조 예상액은 약 ${formatMoney(total)}원입니다. 선정은 보장되지 않으며 융자분은 상환 의무가 있습니다.`,
  };
}

// ── 전체 실행 ──────────────────────────────────────────────

// input = { mapPoints, budget(원), crop, method, grade, greenhouse, profileId }
export function runDesign(input) {
  const boundary = boundaryFromMapPoints(input.mapPoints);
  const site = analyzeSite(boundary);
  const alternatives = GRADES.map((grade) => evaluatePlan(input, site, buildLayout(site, { ...input, grade }), grade));
  const selected = alternatives.find((alt) => alt.grade === input.grade) || alternatives[1];
  const recommended = pickRecommendation(alternatives, input.grade);
  return {
    generatedAt: new Date().toISOString(),
    input,
    designProfile: compactProfile(getDesignProfile(input.profileId)),
    site,
    selected,
    recommended,
    alternatives,
    layoutData: {
      coordinateSystem: "meters; x/y are 2D plan coordinates; rotationDeg clockwise; USDA export maps x/y to X/Y and uses Z as height",
      boundary,
      objects: selected.objects,
    },
  };
}

function compactProfile(profile) {
  if (!profile) return null;
  return {
    id: profile.id,
    name: profile.name,
    summary: profile.summary,
    costGreenhouseType: profile.costGreenhouseType,
    roof: profile.roof,
    layout: profile.layout,
    bed: profile.bed,
    features: profile.features,
    sources: profile.sources || [],
  };
}

// ── 공용 헬퍼 ──────────────────────────────────────────────

export function latestByYear(rows) {
  return rows.slice().sort((a, b) => toNumber(b["기준연도"]) - toNumber(a["기준연도"]))[0];
}

function cmRangeToM(value, fallbackCm) {
  if (!value) return fallbackCm / 100;
  const nums = String(value).match(/\d+(\.\d+)?/g)?.map(Number) || [];
  if (!nums.length) return fallbackCm / 100;
  return nums.reduce((sum, n) => sum + n, 0) / nums.length / 100;
}

const MONEY = new Intl.NumberFormat("ko-KR");
const AREA_FMT = new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 1 });

export function formatMoney(value) {
  return MONEY.format(Math.round(value ?? 0));
}

export function formatArea(value) {
  return AREA_FMT.format(value ?? 0);
}

// 큰 금액을 "3억 2,000만원" 형태로 축약
export function formatMoneyKo(won) {
  const abs = Math.abs(won);
  const sign = won < 0 ? "-" : "";
  const eok = Math.floor(abs / 100000000);
  const man = Math.round((abs % 100000000) / 10000);
  if (eok > 0 && man > 0) return `${sign}${MONEY.format(eok)}억 ${MONEY.format(man)}만원`;
  if (eok > 0) return `${sign}${MONEY.format(eok)}억원`;
  if (man > 0) return `${sign}${MONEY.format(man)}만원`;
  return `${sign}${MONEY.format(abs)}원`;
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}
