// 2D 배치도 — SVG DOM API로 그린다 (문자열 조립 금지)
"use strict";

import { getBounds } from "./geo.js";
import { FACILITY_ICONS } from "./icons.js";

const COLORS = {
  site: "#eef7ee",
  greenhouse: "#dcefe2",
  bed: "#4d9960",
  aisle: "#f3ecd8",
  road: "#e8d9ae",
  equipment: "#d7e7f5",
  storage: "#e6e0f4",
  irrigation: "#cfe3f5",
  sensor: "#c6841d",
  fan: "#7f8b8d",
  curtain: "#b8a1d0",
  gutter: "#8aa0a6",
  climate: "#9fb7cf",
  support: "#6e6257",
};

const LEGEND_ITEMS = [
  ["온실", "#e3f4e9", "rect"],
  ["재배베드", COLORS.bed, "rect"],
  ["작업 통로", COLORS.aisle, "rect"],
  ["관리도로", COLORS.road, "rect"],
  ["설비실", COLORS.equipment, "rect"],
  ["저장공간", COLORS.storage, "rect"],
  ["양액·관수", COLORS.irrigation, "rect"],
  ["차광·지지", COLORS.curtain, "rect"],
  ["센서", COLORS.sensor, "dot"],
  ["순환팬", COLORS.fan, "dot"],
];

// 드래그로 옮길 수 있는 시설 — 지반·동선 사정으로 위치 조정이 필요한 것들
function isMovable(obj) {
  return ["sensor", "fan", "equipment", "storage"].includes(obj.type) || obj.id === "nutrient-tank";
}

// 축소 배율에서 접히는 디테일 — 온실 외곽·도로·부대시설(구조 요소)은 항상 보인다
function isLodDetail(obj) {
  if (["bed", "aisle", "curtain", "gutter", "support", "climate", "fan", "sensor"].includes(obj.type)) return true;
  return obj.type === "irrigation" && obj.id !== "nutrient-tank";
}

// 시설 팔레트 아이콘을 플랜 좌표에 심는다 — 파싱은 키당 1회, 이후 복제.
// 아이콘 문자열에 xmlns가 없어 XML 파서는 실패한다 — HTML 파서가 svg 네임스페이스를 채워준다
const iconCache = {};
function facilityIcon(key, cx, cy, size) {
  const markup = FACILITY_ICONS[key];
  if (!markup) return null;
  if (!iconCache[key]) {
    iconCache[key] = new DOMParser().parseFromString(markup, "text/html").querySelector("svg");
  }
  const node = document.importNode(iconCache[key], true);
  node.setAttribute("x", cx - size / 2);
  node.setAttribute("y", cy - size / 2);
  node.setAttribute("width", size);
  node.setAttribute("height", size);
  return node;
}

// 아이콘 마커로 그리는 객체 — 점·사각형 대신 팔레트와 같은 그림을 쓴다
function markerIconKey(obj) {
  if (obj.id === "weather-station") return "weatherStation";
  if (obj.type === "fan") return "circulationFans";
  if (obj.type === "climate") return "climateUnit";
  return null;
}

// opts = { greenhouse: 온실유형(비닐/유리 시각 구분), highlightFeature: 방금 추가한 시설 키(펄스 강조) }
export function render2D(svg, site, objects, opts = {}) {
  const bbox = getBounds(site.boundary);
  const pad = Math.max(3, Math.max(bbox.width, bbox.height) * 0.08);
  const view = {
    minX: bbox.minX - pad,
    minY: bbox.minY - pad,
    width: bbox.width + pad * 2,
    height: bbox.height + pad * 2,
  };
  const W = 860;
  const H = 540;
  const scale = Math.min(W / view.width, H / view.height);
  const tx = -view.minX * scale + (W - view.width * scale) / 2;
  const ty = -view.minY * scale + (H - view.height * scale) / 2;
  const toSvgX = (x) => x * scale + tx;
  const toSvgY = (y) => y * scale + ty;
  const toSvgW = (w) => Math.max(1, w * scale);

  svg.replaceChildren();
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  drawGrid(svg, view, toSvgX, toSvgY);

  const boundary = svgEl("polygon", {
    points: site.boundary.map((p) => `${toSvgX(p.x)},${toSvgY(p.y)}`).join(" "),
    fill: COLORS.site,
    stroke: "#5b7a5f",
    "stroke-width": 2,
  });
  svg.appendChild(boundary);

  const drawOrder = ["road", "greenhouse", "curtain", "support", "gutter", "aisle", "bed", "equipment", "storage", "irrigation", "climate", "fan", "sensor"];
  const badges = [];   // 띠 시설 아이콘 배지 — 나중에 그려지는 베드에 덮이지 않게 루프 뒤에 얹는다
  drawOrder.forEach((type) => {
    objects.filter((obj) => obj.type === type).forEach((obj) => {
      // TestFit식: 지오메트리만 그리고 정보는 호버/클릭 인스펙터로 — data 속성에 담는다
      const dim = `${obj.widthM}×${obj.lengthM}m · ${obj.areaM2}㎡`;
      const movable = isMovable(obj);
      const classes = `plan-obj${movable ? " movable" : ""}${isLodDetail(obj) ? " lod-detail" : ""}`;
      const cx = toSvgX(obj.x + obj.widthM / 2);
      const cy = toSvgY(obj.y + obj.lengthM / 2);

      // 팬·제어기·기상대는 시설 팔레트와 같은 아이콘으로 — 점보다 뭔지 바로 보인다
      const markerKey = markerIconKey(obj);
      if (markerKey) {
        const group = svgEl("g", { class: classes });
        group.appendChild(facilityIcon(markerKey, cx, cy, Math.max(14, toSvgW(obj.type === "climate" ? 2 : 1.6))));
        group.dataset.label = obj.label;
        group.dataset.dim = movable ? `${dim} · 드래그로 이동` : dim;
        group.dataset.id = obj.id;
        svg.appendChild(group);
        return;
      }
      if (type === "sensor" || type === "fan") {
        const dot = svgEl("circle", {
          cx,
          cy,
          r: Math.max(4, toSvgW(0.35)),
          fill: COLORS[type] || COLORS.sensor,
          stroke: type === "fan" ? "#555f60" : "#7f4d0f",
          "stroke-width": 1,
          class: classes,
        });
        dot.dataset.label = obj.label;
        dot.dataset.dim = type === "sensor" ? "센서 · 드래그로 이동" : "환기 설비 · 드래그로 이동";
        dot.dataset.id = obj.id;
        svg.appendChild(dot);
        return;
      }
      const isGlass = opts.greenhouse === "철골유리온실";
      const rect = svgEl("rect", {
        x: toSvgX(obj.x),
        y: toSvgY(obj.y),
        width: toSvgW(obj.widthM),
        height: toSvgW(obj.lengthM),
        fill: type === "greenhouse" ? (isGlass ? "#e9f1fa" : "#e3f4e9") : (COLORS[type] || "#ddd"),
        stroke: type === "greenhouse" ? (isGlass ? "#5b6b7d" : "#3f6d4c") : "#3f5545",
        "stroke-width": type === "greenhouse" ? 2 : 1,
        rx: 2,
        opacity: type === "bed" ? 0.92 : 1,
        class: classes,
      });
      rect.dataset.label = obj.label;
      rect.dataset.dim = movable ? `${dim} · 드래그로 이동` : dim;
      rect.dataset.id = obj.id;
      svg.appendChild(rect);
      // 커튼·지지와이어·회수라인 같은 긴 띠에는 끝쪽에 아이콘 배지 — 띠가 뭔지 알려준다
      if (obj.profileFeature && FACILITY_ICONS[obj.profileFeature]) {
        const size = Math.max(12, toSvgW(1.4));
        const horizontal = obj.widthM >= obj.lengthM;
        // 커튼은 왼쪽, 지지와이어는 오른쪽 끝 — 온실 중앙에서 겹치는 두 띠를 나눠 앉힌다
        const bx = !horizontal ? cx : obj.profileFeature === "trellis"
          ? toSvgX(obj.x + obj.widthM) - size * 0.7
          : toSvgX(obj.x) + size * 0.7;
        const by = horizontal ? cy : toSvgY(obj.y) + size * 0.7;
        const badge = facilityIcon(obj.profileFeature, bx, by, size);
        badge.setAttribute("class", "icon-badge lod-detail");
        badge.setAttribute("pointer-events", "none");
        badges.push(badge);
      }
      // 온실 유형별 텍스처 — 비닐: 아치 후프, 유리: 유리 격자
      if (type === "greenhouse") {
        drawGreenhouseTexture(svg, obj, isGlass, toSvgX, toSvgY);
        // 온실 이름만 표시 (충분히 넓을 때)
        if (toSvgW(obj.widthM) > 70 && toSvgW(obj.lengthM) > 22) {
          svg.appendChild(svgText(obj.label, cx, cy, "plan-label", "middle"));
        }
      }
    });
  });
  badges.forEach((badge) => svg.appendChild(badge));

  // LOD 요약 레이어 — 축소 배율에서 베드·센서 대신 동별 집계만 보여준다 (TestFit식)
  objects.filter((obj) => obj.type === "greenhouse").forEach((gh) => {
    const inside = (o) => {
      const ox = o.x + o.widthM / 2;
      const oy = o.y + o.lengthM / 2;
      return ox >= gh.x && ox <= gh.x + gh.widthM && oy >= gh.y && oy <= gh.y + gh.lengthM;
    };
    const beds = objects.filter((o) => o.type === "bed" && inside(o));
    const sensors = objects.filter((o) => o.type === "sensor" && o.id !== "weather-station" && inside(o));
    const growArea = Math.round(beds.reduce((sum, o) => sum + o.areaM2, 0));
    const group = svgEl("g", { class: "lod-summary" });
    const inset = Math.min(1.2, gh.widthM * 0.06);
    group.appendChild(svgEl("rect", {
      x: toSvgX(gh.x + inset),
      y: toSvgY(gh.y + inset),
      width: toSvgW(gh.widthM - inset * 2),
      height: toSvgW(gh.lengthM - inset * 2),
      fill: COLORS.bed,
      "fill-opacity": 0.16,
      stroke: COLORS.bed,
      "stroke-opacity": 0.55,
      "stroke-dasharray": "6 4",
      rx: 4,
    }));
    // 요약 칩은 두 줄이 들어갈 높이가 있을 때만 — 단동 낮은 줄에선 구역 사각형만
    if (toSvgW(gh.lengthM) > 46 && toSvgW(gh.widthM) > 90) {
      const cx = toSvgX(gh.x + gh.widthM / 2);
      const cy = toSvgY(gh.y + gh.lengthM / 2);
      group.appendChild(svgText(`베드 ${beds.length} · 센서 ${sensors.length}`, cx, cy + 16, "plan-chip"));
      group.appendChild(svgText(`재배 ${growArea.toLocaleString("ko-KR")}㎡`, cx, cy + 31, "plan-chip"));
    }
    svg.appendChild(group);
  });

  // 방금 추가한 시설을 펄스로 강조
  if (opts.highlightFeature) {
    objects.filter((obj) => obj.profileFeature === opts.highlightFeature).forEach((obj) => {
      svg.appendChild(svgEl("rect", {
        x: toSvgX(obj.x - 0.6),
        y: toSvgY(obj.y - 0.6),
        width: toSvgW(obj.widthM + 1.2),
        height: toSvgW(obj.lengthM + 1.2),
        class: "pulse-ring",
        fill: "none",
        stroke: "#a16207",
        "stroke-width": 3,
        rx: 8,
      }));
    });
  }

  // 드래그 이동에 필요한 화면↔미터 변환 계수
  return { scale, tx, ty };
}

// 온실 지붕 구조를 평면 텍스처로 표현한다 (베이 폭 6.4m 기준)
function drawGreenhouseTexture(svg, obj, isGlass, toSvgX, toSvgY) {
  const group = svgEl("g", { opacity: isGlass ? 0.75 : 0.65 });
  const bayCount = Math.max(1, Math.round(obj.widthM / 6.4));
  const bayW = obj.widthM / bayCount;
  const y0 = obj.y + 0.4;
  const y1 = obj.y + obj.lengthM - 0.4;

  for (let i = 0; i < bayCount; i += 1) {
    const left = obj.x + i * bayW;
    const ridgeX = left + bayW / 2;
    // 베이 사이 거터(빗물받이) 라인
    if (i > 0) {
      group.appendChild(svgEl("line", {
        x1: toSvgX(left), y1: toSvgY(y0), x2: toSvgX(left), y2: toSvgY(y1),
        stroke: isGlass ? "#9db3c9" : "#93bfa0", "stroke-width": 1.4,
      }));
    }
    // 지붕 릿지 라인 — 유리는 진한 실선, 비닐은 부드러운 라인
    group.appendChild(svgEl("line", {
      x1: toSvgX(ridgeX), y1: toSvgY(y0), x2: toSvgX(ridgeX), y2: toSvgY(y1),
      stroke: isGlass ? "#64748b" : "#6aa87c", "stroke-width": isGlass ? 1.6 : 1.2,
      "stroke-dasharray": isGlass ? "" : "7 4",
    }));
  }

  if (isGlass) {
    // 유리 패널 격자 (2m 간격 가로선)
    for (let y = y0 + 2; y < y1; y += 2) {
      group.appendChild(svgEl("line", {
        x1: toSvgX(obj.x + 0.3), y1: toSvgY(y), x2: toSvgX(obj.x + obj.widthM - 0.3), y2: toSvgY(y),
        stroke: "#aac3dd", "stroke-width": 0.7,
      }));
    }
  } else {
    // 비닐 하우스 아치 후프 (4m 간격, 베이마다 위로 볼록한 곡선)
    for (let y = y0 + 2; y < y1; y += 4) {
      for (let i = 0; i < bayCount; i += 1) {
        const left = obj.x + i * bayW;
        group.appendChild(svgEl("path", {
          d: `M ${toSvgX(left + 0.3)} ${toSvgY(y)} Q ${toSvgX(left + bayW / 2)} ${toSvgY(y - 1.4)} ${toSvgX(left + bayW - 0.3)} ${toSvgY(y)}`,
          fill: "none", stroke: "#7fae8d", "stroke-width": 0.9,
        }));
      }
    }
  }
  svg.appendChild(group);
}

function drawGrid(svg, view, toSvgX, toSvgY) {
  const group = svgEl("g", { opacity: 0.4 });
  const step = 5;
  for (let x = Math.floor(view.minX / step) * step; x <= view.minX + view.width; x += step) {
    group.appendChild(svgEl("line", { x1: toSvgX(x), y1: toSvgY(view.minY), x2: toSvgX(x), y2: toSvgY(view.minY + view.height), stroke: "#dbe7db", "stroke-width": 1 }));
  }
  for (let y = Math.floor(view.minY / step) * step; y <= view.minY + view.height; y += step) {
    group.appendChild(svgEl("line", { x1: toSvgX(view.minX), y1: toSvgY(y), x2: toSvgX(view.minX + view.width), y2: toSvgY(y), stroke: "#dbe7db", "stroke-width": 1 }));
  }
  svg.appendChild(group);
}

// 범례를 DOM API로 채운다 — 논문 그래프 범례처럼 각 색·점의 의미를 표시
export function renderLegend(containerEl) {
  containerEl.replaceChildren();
  LEGEND_ITEMS.forEach(([label, color, shape]) => {
    const span = document.createElement("span");
    const chip = document.createElement("i");
    chip.style.background = color;
    chip.className = shape === "dot" ? "dot" : "";
    span.appendChild(chip);
    span.appendChild(document.createTextNode(label));
    containerEl.appendChild(span);
  });
}

function svgEl(name, attrs) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
}

function svgText(text, x, y, className, anchor = "middle") {
  const el = svgEl("text", { x, y, class: className, "text-anchor": anchor, "dominant-baseline": "middle" });
  el.textContent = text;
  return el;
}
