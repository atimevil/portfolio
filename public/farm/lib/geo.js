// 평면 기하 + 위경도→미터 변환 유틸 (web/app.js에서 이식)
"use strict";

export const round1 = (value) => Math.round(value * 10) / 10;
export const round2 = (value) => Math.round(value * 100) / 100;
export const roundTo = (value, digits) => {
  const unit = 10 ** digits;
  return Math.round(value * unit) / unit;
};
export const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

export function getBounds(points) {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return { minX, maxX, minY, maxY, width: maxX - minX, height: maxY - minY };
}

export function polygonAreaSigned(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return sum / 2;
}

export function polygonArea(points) {
  return Math.abs(polygonAreaSigned(points));
}

export function polygonPerimeter(points) {
  let sum = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += Math.hypot(a.x - b.x, a.y - b.y);
  }
  return sum;
}

export function pointInPolygon(point, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;
    const intersect = ((yi > point.y) !== (yj > point.y)) &&
      (point.x < (xj - xi) * (point.y - yi) / ((yj - yi) || 0.000001) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

// 위경도 점 배열을 첫 점 기준 로컬 미터 좌표로 변환한다
export function geoPointsToMeters(points) {
  const origin = points[0];
  const avgLat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
  const latFactor = 111320;
  const lngFactor = 111320 * Math.cos(avgLat * Math.PI / 180);
  return points.map((p) => ({
    x: round2((p.lng - origin.lng) * lngFactor),
    y: round2((p.lat - origin.lat) * latFactor),
  }));
}

// 중심점 기준 각도 정렬 — 찍은 순서와 무관하게 자기 교차 없는 다각형을 만든다
// (지그재그로 찍으면 나비/모래시계 모양이 되는 문제 방지)
export function sortByAngle(points) {
  if (points.length < 3) return points.slice();
  const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const cy = points.reduce((sum, p) => sum + p.y, 0) / points.length;
  return points.slice().sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
}

// 가장 긴 변의 방향각 — 부지 좌표계를 이 각도로 회전시켜 온실을 땅 방향에 맞춘다
export function longestEdgeAngle(points) {
  let bestLen = -1;
  let angle = 0;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > bestLen) {
      bestLen = len;
      angle = Math.atan2(b.y - a.y, b.x - a.x);
    }
  }
  return angle;
}

export function rotatePoints(points, angleRad) {
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return points.map((p) => ({
    x: round2(p.x * cos - p.y * sin),
    y: round2(p.x * sin + p.y * cos),
  }));
}

// 다각형 내부 최대 내접 직사각형(축 정렬) — 격자 스캔 + 히스토그램 최대 사각형.
// 셀 중심 기준 판정이므로 결과를 셀 반 칸씩 안쪽으로 줄여 경계 침범을 막는다.
export function largestRectInPolygon(polygon, bbox) {
  const maxDim = Math.max(bbox.width, bbox.height);
  const cell = clamp(maxDim / 300, 0.3, 1.2);
  const cols = Math.max(1, Math.floor(bbox.width / cell));
  const rows = Math.max(1, Math.floor(bbox.height / cell));
  const heights = new Array(cols).fill(0);
  let best = null;

  for (let r = 0; r < rows; r += 1) {
    const y = bbox.minY + (r + 0.5) * cell;
    for (let c = 0; c < cols; c += 1) {
      const x = bbox.minX + (c + 0.5) * cell;
      heights[c] = pointInPolygon({ x, y }, polygon) ? heights[c] + 1 : 0;
    }
    const stack = [];
    for (let c = 0; c <= cols; c += 1) {
      const h = c < cols ? heights[c] : 0;
      let start = c;
      while (stack.length && stack[stack.length - 1].h >= h) {
        const top = stack.pop();
        const area = top.h * (c - top.start);
        if (!best || area > best.cells) {
          best = { cells: area, c0: top.start, c1: c - 1, h: top.h, r };
        }
        start = top.start;
      }
      if (h > 0) stack.push({ h, start });
    }
  }

  if (!best || !best.cells) return null;
  return {
    x: round2(bbox.minX + best.c0 * cell + cell / 2),
    y: round2(bbox.minY + (best.r - best.h + 1) * cell + cell / 2),
    w: round2((best.c1 - best.c0 + 1) * cell - cell),
    h: round2(best.h * cell - cell),
  };
}

// 수평선 y와 다각형의 교차 구간 중 가장 넓은 구간을 구한다
export function scanlineInterval(polygon, y) {
  const xs = [];
  for (let i = 0; i < polygon.length; i += 1) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) {
      const t = (y - a.y) / (b.y - a.y);
      xs.push(a.x + t * (b.x - a.x));
    }
  }
  xs.sort((p, q) => p - q);
  let best = null;
  for (let i = 0; i + 1 < xs.length; i += 2) {
    if (!best || xs[i + 1] - xs[i] > best.x1 - best.x0) {
      best = { x0: xs[i], x1: xs[i + 1] };
    }
  }
  return best;
}

// 밴드 [y0,y1] 전체 깊이가 다각형 안에 들어가는 최대 가로 구간 — 주차장식 줄 배치용
export function bandInterval(polygon, y0, y1) {
  const samples = [y0 + 0.15, (y0 + y1) / 2, y1 - 0.15];
  let x0 = -Infinity;
  let x1 = Infinity;
  for (const y of samples) {
    const interval = scanlineInterval(polygon, y);
    if (!interval) return null;
    x0 = Math.max(x0, interval.x0);
    x1 = Math.min(x1, interval.x1);
  }
  return x1 - x0 > 0 ? { x0, x1 } : null;
}

// 좌상단 (0,0) 기준으로 이동 + 반시계 방향 정규화. 100㎡ 미만이면 오류
export function normalizeBoundaryMeters(points) {
  const minX = Math.min(...points.map((p) => p.x));
  const minY = Math.min(...points.map((p) => p.y));
  const shifted = points.map((p) => ({ x: round2(p.x - minX), y: round2(p.y - minY) }));
  if (polygonArea(shifted) < 100) throw new Error("선택한 부지가 너무 작습니다. 최소 100㎡ 이상으로 그려주세요.");
  return polygonAreaSigned(shifted) < 0 ? [...shifted].reverse() : shifted;
}
