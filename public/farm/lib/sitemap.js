// Leaflet 실지도 부지 입력 — 핀을 찍어 다각형을 그린다. window.L 전역을 쓴다 (import 금지)
"use strict";

import { geoPointsToMeters, polygonArea, roundTo } from "./geo.js";

const MAP_DEFAULT_VIEW = {
  center: [35.03, 126.75],   // 광주·전남 (나주 들판, 필지가 보이는 배율)
  zoom: 15,
};

// containerEl에 지도를 만들고, 점이 바뀔 때마다 onChange(points, areaM2|null)를 부른다
export function initSiteMap(containerEl, onChange, view = MAP_DEFAULT_VIEW) {
  if (!window.L) throw new Error("지도 라이브러리를 불러오지 못했습니다.");

  const map = window.L.map(containerEl, {
    zoomControl: true,
    attributionControl: true,
  }).setView(view.center, view.zoom);

  window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 20,
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  // 마커와 다각형을 분리 — 드래그 중에는 도형만 다시 그려야 드래그가 안 끊긴다
  const shapeLayer = window.L.layerGroup().addTo(map);
  const markerLayer = window.L.layerGroup().addTo(map);
  let points = [];   // 클릭 순서 그대로 보관 (되돌리기용). 마커가 이 객체를 참조로 들고 있다

  map.on("click", (event) => {
    points.push({
      lat: roundTo(event.latlng.lat, 7),
      lng: roundTo(event.latlng.lng, 7),
    });
    render();
    notify();
  });

  // 중심점 기준 각도 정렬 — 찍은 순서가 지그재그여도 모래시계 모양이 되지 않게
  function orderedPoints() {
    if (points.length < 3) return points.slice();
    const cLat = points.reduce((sum, p) => sum + p.lat, 0) / points.length;
    const cLng = points.reduce((sum, p) => sum + p.lng, 0) / points.length;
    return points.slice().sort((a, b) =>
      Math.atan2(a.lat - cLat, a.lng - cLng) - Math.atan2(b.lat - cLat, b.lng - cLng));
  }

  function areaM2() {
    return points.length >= 3 ? polygonArea(geoPointsToMeters(orderedPoints())) : null;
  }

  function notify() {
    onChange(orderedPoints(), areaM2());
  }

  function drawShape() {
    shapeLayer.clearLayers();
    const latLngs = orderedPoints().map((p) => [p.lat, p.lng]);
    if (latLngs.length >= 2) {
      window.L.polyline(latLngs, { color: "#15803d", weight: 3 }).addTo(shapeLayer);
    }
    if (latLngs.length >= 3) {
      window.L.polygon(latLngs, {
        color: "#15803d",
        weight: 2,
        fillColor: "#22c55e",
        fillOpacity: 0.18,
      }).addTo(shapeLayer);
    }
  }

  function render() {
    markerLayer.clearLayers();
    drawShape();
    if (!points.length) return;

    const ordered = orderedPoints();
    points.forEach((point) => {
      const marker = window.L.marker([point.lat, point.lng], {
        draggable: true,
        keyboard: false,
        icon: window.L.divIcon({
          className: "map-pin",
          html: '<span class="map-pin-dot"></span>',
          iconSize: [14, 14],
          iconAnchor: [7, 7],
        }),
      }).bindTooltip(String(ordered.indexOf(point) + 1), { permanent: true, direction: "top", offset: [0, -8] });

      // 드래그 중: 참조로 들고 있는 점만 갱신하고 도형만 따라 그린다
      marker.on("drag", (event) => {
        const latlng = event.target.getLatLng();
        point.lat = roundTo(latlng.lat, 7);
        point.lng = roundTo(latlng.lng, 7);
        drawShape();
      });
      // 놓는 순간: 각도 정렬이 바뀌었을 수 있어 번호 다시 매기고 면적 통지
      marker.on("dragend", () => {
        render();
        notify();
      });
      marker.addTo(markerLayer);
    });
  }

  return {
    getPoints: () => orderedPoints(),
    getAreaM2: areaM2,
    undo() {
      points.pop();
      render();
      notify();
    },
    clear() {
      points = [];
      render();
      notify();
    },
    fit() {
      if (points.length >= 2) {
        map.fitBounds(window.L.latLngBounds(points.map((p) => [p.lat, p.lng])).pad(0.35));
      } else {
        map.setView(view.center, view.zoom);
      }
    },
    setView(center, zoom) {
      map.setView(center, zoom);
    },
    invalidate() {
      setTimeout(() => map.invalidateSize(), 0);
    },
    destroy() {
      map.remove();
    },
  };
}
