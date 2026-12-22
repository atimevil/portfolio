// OpenUSD(.usda) 내보내기 + JSON 다운로드 (web/app.js에서 이식)
"use strict";

import { round2, clamp } from "./geo.js";
import { greenhouseCrossSection, selectPurlinPoints } from "./three-preview.js";

export function downloadJson(result) {
  downloadBlob(JSON.stringify(result, null, 2), "ansmartfarm-layout.json", "application/json;charset=utf-8");
}

export function downloadUsda(result) {
  downloadBlob(buildUsda(result), "ansmartfarm-scene.usda", "text/plain;charset=utf-8");
}

export function buildUsda(result) {
  const objects = result.selected.objects.filter((obj) => obj.type !== "boundary");
  const materials = {
    site: { rgb: [0.58, 0.52, 0.42], roughness: 0.8 },
    greenhouse_film: { rgb: [0.72, 0.84, 0.88], opacity: 0.42, roughness: 0.08 },
    greenhouse_frame: { rgb: [0.49, 0.53, 0.54], metallic: 0.48, roughness: 0.25 },
    bed_tray: { rgb: [0.32, 0.45, 0.34], roughness: 0.62 },
    bed_media: { rgb: [0.42, 0.31, 0.18], roughness: 0.9 },
    crop_leaf: { rgb: [0.12, 0.56, 0.22], roughness: 0.7 },
    aisle: { rgb: [0.86, 0.75, 0.55], roughness: 0.9 },
    equipment: { rgb: [0.36, 0.55, 0.72], roughness: 0.58 },
    storage: { rgb: [0.52, 0.45, 0.66], roughness: 0.58 },
    tank: { rgb: [0.28, 0.55, 0.78], roughness: 0.35 },
    pipe: { rgb: [0.08, 0.16, 0.20], roughness: 0.35 },
    sensor: { rgb: [0.9, 0.54, 0.08], roughness: 0.45 },
    sensor_pole: { rgb: [0.25, 0.25, 0.24], metallic: 0.1, roughness: 0.36 },
    door: { rgb: [0.8, 0.87, 0.82], opacity: 0.5, roughness: 0.2 },
    curtain: { rgb: [0.72, 0.63, 0.78], opacity: 0.45, roughness: 0.35 },
    fan: { rgb: [0.45, 0.5, 0.5], metallic: 0.25, roughness: 0.3 },
    gutter: { rgb: [0.51, 0.59, 0.62], metallic: 0.28, roughness: 0.34 },
    climate: { rgb: [0.53, 0.66, 0.78], roughness: 0.42 },
    support: { rgb: [0.38, 0.35, 0.31], metallic: 0.2, roughness: 0.35 },
  };
  const profileRoof = result.designProfile?.roof || {};
  if (Number.isFinite(Number(profileRoof.opacity))) materials.greenhouse_film.opacity = clamp(Number(profileRoof.opacity), 0.22, 0.72);
  if (Number.isFinite(Number(profileRoof.frameMetalness))) materials.greenhouse_frame.metallic = clamp(Number(profileRoof.frameMetalness), 0.15, 0.75);

  const lines = [
    "#usda 1.0",
    "(",
    "    defaultPrim = \"SmartFarm\"",
    "    metersPerUnit = 1",
    "    upAxis = \"Z\"",
    "    doc = \"An-SmartFarm generated scene: 2D layout converted into a lightweight OpenUSD digital-twin preview.\"",
    ")",
    "",
    "def Xform \"SmartFarm\"",
    "{",
    `    custom string generator = "An-SmartFarm unified page"`,
    `    custom string crop = "${result.input.crop}"`,
    `    custom string automationGrade = "${result.selected.grade}"`,
    `    custom string designProfile = "${result.designProfile?.name || ""}"`,
    "",
    "    def Scope \"Materials\"",
    "    {",
  ];
  Object.entries(materials).forEach(([name, spec]) => {
    lines.push(...usdaMaterial(name, spec));
  });
  lines.push("    }", "");

  lines.push(...usdaSiteMesh("site_boundary_floor", result.site.boundary, "site"));
  // 단동 여러 동 배치를 지원 — 온실마다 고유 접두사를 붙여 내보낸다
  objects.filter((obj) => obj.type === "greenhouse").forEach((gh, index) => {
    lines.push(...usdaGreenhouse(gh, result.input.greenhouse, result.designProfile, index));
  });
  objects.forEach((obj) => {
    if (obj.type === "greenhouse") return;
    if (obj.type === "bed") lines.push(...usdaBed(obj, result.input.crop, result.input.method));
    else if (obj.type === "aisle") lines.push(...usdaCubeAsset(sanitizeUsdName(obj.id), "aisle", obj.x + obj.widthM / 2, obj.y + obj.lengthM / 2, 0.02, obj.widthM, obj.lengthM, 0.04));
    else if (obj.type === "road") lines.push(...usdaCubeAsset(sanitizeUsdName(obj.id), "aisle", obj.x + obj.widthM / 2, obj.y + obj.lengthM / 2, 0.03, obj.widthM, obj.lengthM, 0.05));
    else if (obj.type === "equipment") lines.push(...usdaRoom(obj, "equipment"));
    else if (obj.type === "storage") lines.push(...usdaRoom(obj, "storage"));
    else if (obj.id === "nutrient-tank") lines.push(...usdaTank(obj));
    else if (obj.type === "irrigation") lines.push(...usdaIrrigation(obj));
    else if (obj.type === "sensor") lines.push(...usdaSensor(obj));
    else if (obj.type === "fan") lines.push(...usdaFan(obj));
    else if (obj.type === "curtain") lines.push(...usdaElevatedBox(obj, "curtain", 0.05));
    else if (obj.type === "gutter") lines.push(...usdaElevatedBox(obj, "gutter", 0.12));
    else if (obj.type === "climate") lines.push(...usdaCubeAsset(sanitizeUsdName(obj.id), "climate", obj.x + obj.widthM / 2, obj.y + obj.lengthM / 2, obj.heightM / 2, obj.widthM, obj.lengthM, obj.heightM));
    else if (obj.type === "support") lines.push(...usdaSupport(obj));
  });
  lines.push("}");
  return lines.join("\n");
}

function usdaMaterial(name, spec) {
  const rgb = spec.rgb;
  const opacity = spec.opacity ?? 1;
  const metallic = spec.metallic ?? 0;
  const roughness = spec.roughness ?? 0.55;
  return [
    `        def Material "${name}"`,
    "        {",
    `            token outputs:surface.connect = </SmartFarm/Materials/${name}/PreviewSurface.outputs:surface>`,
    `            def Shader "PreviewSurface"`,
    "            {",
    `                uniform token info:id = "UsdPreviewSurface"`,
    `                color3f inputs:diffuseColor = (${rgb.join(", ")})`,
    `                float inputs:opacity = ${opacity}`,
    `                float inputs:metallic = ${metallic}`,
    `                float inputs:roughness = ${roughness}`,
    "            }",
    "        }",
  ];
}

function usdaCubeAsset(name, mat, x, y, z, w, d, h, rotationZ = 0) {
  return [
    `    def Cube "${name}"`,
    "    {",
    "        double size = 1",
    `        rel material:binding = </SmartFarm/Materials/${mat}>`,
    `        double3 xformOp:translate = (${round2(x)}, ${round2(y)}, ${round2(z)})`,
    ...(rotationZ ? [`        double3 xformOp:rotateXYZ = (0, 0, ${round2(rotationZ)})`] : []),
    `        double3 xformOp:scale = (${round2(w)}, ${round2(d)}, ${round2(h)})`,
    `        uniform token[] xformOpOrder = ["xformOp:translate"${rotationZ ? ', "xformOp:rotateXYZ"' : ""}, "xformOp:scale"]`,
    "    }",
    "",
  ];
}

function usdaCubeRotatedXYZ(name, mat, x, y, z, w, d, h, rotation) {
  return [
    `    def Cube "${name}"`,
    "    {",
    "        double size = 1",
    `        rel material:binding = </SmartFarm/Materials/${mat}>`,
    `        double3 xformOp:translate = (${round2(x)}, ${round2(y)}, ${round2(z)})`,
    `        double3 xformOp:rotateXYZ = (${rotation.map(round2).join(", ")})`,
    `        double3 xformOp:scale = (${round2(w)}, ${round2(d)}, ${round2(h)})`,
    `        uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:rotateXYZ", "xformOp:scale"]`,
    "    }",
    "",
  ];
}

function usdaCylinderAsset(name, mat, x, y, z, radius, height) {
  return [
    `    def Cylinder "${name}"`,
    "    {",
    `        double radius = ${round2(radius)}`,
    `        double height = ${round2(height)}`,
    `        rel material:binding = </SmartFarm/Materials/${mat}>`,
    `        double3 xformOp:translate = (${round2(x)}, ${round2(y)}, ${round2(z)})`,
    `        uniform token[] xformOpOrder = ["xformOp:translate"]`,
    "    }",
    "",
  ];
}

function usdaSphereAsset(name, mat, x, y, z, radius, scale = [1, 1, 1]) {
  return [
    `    def Sphere "${name}"`,
    "    {",
    `        double radius = ${round2(radius)}`,
    `        rel material:binding = </SmartFarm/Materials/${mat}>`,
    `        double3 xformOp:translate = (${round2(x)}, ${round2(y)}, ${round2(z)})`,
    `        double3 xformOp:scale = (${scale.map(round2).join(", ")})`,
    `        uniform token[] xformOpOrder = ["xformOp:translate", "xformOp:scale"]`,
    "    }",
    "",
  ];
}

function usdaSiteMesh(name, boundary, material) {
  const center = {
    x: boundary.reduce((sum, p) => sum + p.x, 0) / boundary.length,
    y: boundary.reduce((sum, p) => sum + p.y, 0) / boundary.length,
  };
  const points = [`(${round2(center.x)}, ${round2(center.y)}, 0)`]
    .concat(boundary.map((p) => `(${round2(p.x)}, ${round2(p.y)}, 0)`));
  const counts = Array.from({ length: boundary.length }, () => "3").join(", ");
  const indices = [];
  for (let i = 0; i < boundary.length; i += 1) {
    indices.push(0, i + 1, ((i + 1) % boundary.length) + 1);
  }
  return [
    `    def Mesh "${name}"`,
    "    {",
    `        point3f[] points = [${points.join(", ")}]`,
    `        int[] faceVertexCounts = [${counts}]`,
    `        int[] faceVertexIndices = [${indices.join(", ")}]`,
    `        rel material:binding = </SmartFarm/Materials/${material}>`,
    "    }",
    "",
  ];
}

function usdaGreenhouse(obj, greenhouseType, designProfile = null, index = 0) {
  const gp = index > 0 ? `gh${index + 1}_` : "";
  const lines = [];
  const w = obj.widthM;
  const d = obj.lengthM;
  const roof = designProfile?.roof || {};
  const sideH = roof.sideHeightM ?? (greenhouseType === "철골유리온실" ? 3.2 : 2.9);
  const roofRise = roof.roofRiseM ?? (greenhouseType === "철골유리온실" ? 1.5 : 1.25);
  const centerX = obj.x + w / 2;
  const y0 = obj.y;
  const y1 = obj.y + d;
  const cross = greenhouseCrossSection(w, sideH, roofRise, roof);
  lines.push(...greenhouseFilmMesh(`${gp}greenhouse_translucent_film`, centerX, y0, y1, cross));

  const ribStep = Math.max(3.5, Math.min(5, d / 10));
  let ribIndex = 0;
  for (let y = y0; y <= y1 + 0.001; y += ribStep) {
    ribIndex += 1;
    lines.push(...greenhouseRib(`${gp}greenhouse_rib_${ribIndex}`, centerX, Math.min(y, y1), cross));
  }
  const purlinPoints = selectPurlinPoints(cross);
  purlinPoints.forEach((p, i) => {
    lines.push(...usdaCubeAsset(`${gp}greenhouse_purlin_${p.role}_${i + 1}`, "greenhouse_frame", centerX + p.x, (y0 + y1) / 2, p.z, 0.08, d, 0.08));
  });
  const doorW = Math.min(3.2, w * 0.18);
  lines.push(...usdaCubeAsset(`${gp}greenhouse_front_door`, "door", centerX, y0 - 0.03, 1.15, doorW, 0.06, 2.3));
  lines.push(...usdaCubeAsset(`${gp}greenhouse_rear_service_door`, "door", centerX, y1 + 0.03, 1.0, doorW * 0.75, 0.06, 2.0));
  if (roof.ridgeVent !== false) {
    purlinPoints.filter((p) => p.role === "ridge").forEach((p, i) => {
      lines.push(...usdaCubeAsset(`${gp}greenhouse_roof_vent_${i + 1}`, "greenhouse_frame", centerX + p.x, y0 + d * 0.52, p.z + 0.08, 1.5, d * 0.18, 0.05, 0));
    });
  }
  return lines;
}

function greenhouseFilmMesh(name, centerX, y0, y1, cross) {
  const front = cross.map((p) => `(${round2(centerX + p.x)}, ${round2(y0)}, ${round2(p.z)})`);
  const rear = cross.map((p) => `(${round2(centerX + p.x)}, ${round2(y1)}, ${round2(p.z)})`);
  const points = front.concat(rear);
  const counts = [];
  const indices = [];
  for (let i = 0; i < cross.length - 1; i += 1) {
    counts.push(4);
    indices.push(i, i + 1, i + 1 + cross.length, i + cross.length);
  }
  return [
    `    def Mesh "${name}"`,
    "    {",
    `        point3f[] points = [${points.join(", ")}]`,
    `        int[] faceVertexCounts = [${counts.join(", ")}]`,
    `        int[] faceVertexIndices = [${indices.join(", ")}]`,
    `        rel material:binding = </SmartFarm/Materials/greenhouse_film>`,
    "    }",
    "",
  ];
}

function greenhouseRib(prefix, centerX, y, cross) {
  const lines = [];
  for (let i = 0; i < cross.length - 1; i += 1) {
    const a = cross[i];
    const b = cross[i + 1];
    const midX = centerX + (a.x + b.x) / 2;
    const midZ = (a.z + b.z) / 2;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const angleY = -Math.atan2(b.z - a.z, b.x - a.x) * 180 / Math.PI;
    lines.push(...usdaCubeRotatedXYZ(`${prefix}_${i + 1}`, "greenhouse_frame", midX, y, midZ, len, 0.09, 0.09, [0, angleY, 0]));
  }
  return lines;
}

function usdaBed(obj, crop, method) {
  const name = sanitizeUsdName(obj.id);
  const lines = [];
  const cx = obj.x + obj.widthM / 2;
  const cy = obj.y + obj.lengthM / 2;
  const levels = Math.max(1, obj.levels || 1);
  const channelRows = Math.max(1, obj.channelRows || (method === "수경" ? 2 : 1));
  for (let level = 0; level < levels; level += 1) {
    const baseZ = 0.23 + level * 0.72;
    lines.push(...usdaCubeAsset(`${name}_tray_${level + 1}`, "bed_tray", cx, cy, baseZ, obj.widthM, obj.lengthM, 0.34));
    lines.push(...usdaCubeAsset(`${name}_media_${level + 1}`, "bed_media", cx, cy, baseZ + 0.25, Math.max(0.2, obj.widthM - 0.18), Math.max(0.2, obj.lengthM - 0.18), 0.07));
    lines.push(...usdaCubeAsset(`${name}_drip_pipe_${level + 1}`, "pipe", cx, cy, baseZ + 0.38, 0.05, Math.max(0.2, obj.lengthM - 0.5), 0.05));
    if (levels > 1) {
      lines.push(...usdaCubeAsset(`${name}_rack_left_${level + 1}`, "support", cx - obj.widthM / 2 + 0.08, cy, baseZ + 0.25, 0.06, obj.lengthM, 0.62));
      lines.push(...usdaCubeAsset(`${name}_rack_right_${level + 1}`, "support", cx + obj.widthM / 2 - 0.08, cy, baseZ + 0.25, 0.06, obj.lengthM, 0.62));
    }
  }

  const plantSpacingY = crop === "상추" ? 1.4 : crop === "딸기" ? 1.1 : 2.2;
  const plantRows = Array.from({ length: channelRows }, (_, i) => channelRows === 1 ? 0 : -obj.widthM * 0.34 + (obj.widthM * 0.68) * (i / (channelRows - 1)));
  let plantIndex = 0;
  for (let level = 0; level < levels; level += 1) {
    for (let y = obj.y + 0.9; y < obj.y + obj.lengthM - 0.6; y += plantSpacingY) {
      plantRows.forEach((dx) => {
        plantIndex += 1;
        if (plantIndex <= 72) {
          lines.push(...usdaSphereAsset(`${name}_crop_${plantIndex}`, "crop_leaf", cx + dx, y, 0.74 + level * 0.72, crop === "상추" ? 0.18 : 0.14, [1, 1, 0.55]));
        }
      });
    }
  }
  return lines;
}

function usdaRoom(obj, material) {
  const name = sanitizeUsdName(obj.id);
  const cx = obj.x + obj.widthM / 2;
  const cy = obj.y + obj.lengthM / 2;
  const lines = [];
  lines.push(...usdaCubeAsset(`${name}_body`, material, cx, cy, obj.heightM / 2, obj.widthM, obj.lengthM, obj.heightM));
  lines.push(...usdaCubeAsset(`${name}_roof`, "greenhouse_frame", cx, cy, obj.heightM + 0.08, obj.widthM + 0.25, obj.lengthM + 0.25, 0.16));
  lines.push(...usdaCubeAsset(`${name}_door`, "door", obj.x + obj.widthM * 0.5, obj.y - 0.04, 1.05, Math.min(1.2, obj.widthM * 0.35), 0.06, 2.1));
  lines.push(...usdaCubeAsset(`${name}_window`, "door", obj.x + obj.widthM * 0.78, obj.y + obj.lengthM + 0.04, 1.45, Math.min(1.1, obj.widthM * 0.24), 0.06, 0.8));
  return lines;
}

function usdaTank(obj) {
  const name = sanitizeUsdName(obj.id);
  const cx = obj.x + obj.widthM / 2;
  const cy = obj.y + obj.lengthM / 2;
  const radius = Math.max(0.5, Math.min(obj.widthM, obj.lengthM) / 2);
  return [
    ...usdaCylinderAsset(`${name}_body`, "tank", cx, cy, obj.heightM / 2, radius, obj.heightM),
    ...usdaCylinderAsset(`${name}_lid`, "greenhouse_frame", cx, cy, obj.heightM + 0.05, radius * 1.02, 0.1),
    ...usdaCubeAsset(`${name}_gauge`, "sensor", cx + radius * 0.75, cy, obj.heightM * 0.65, 0.12, 0.08, 0.45),
  ];
}

function usdaIrrigation(obj) {
  const name = sanitizeUsdName(obj.id);
  const cx = obj.x + obj.widthM / 2;
  const cy = obj.y + obj.lengthM / 2;
  return [
    ...usdaCubeAsset(`${name}_main`, "pipe", cx, cy, 0.32, Math.max(0.08, obj.widthM), Math.max(0.08, obj.lengthM), 0.08),
    ...usdaCubeAsset(`${name}_valve_box`, "tank", cx, obj.y + 0.4, 0.38, 0.7, 0.7, 0.35),
  ];
}

function usdaSensor(obj) {
  const name = sanitizeUsdName(obj.id);
  const cx = obj.x + obj.widthM / 2;
  const cy = obj.y + obj.lengthM / 2;
  const headZ = obj.heightM;
  return [
    ...usdaCubeAsset(`${name}_pole`, "sensor_pole", cx, cy, headZ / 2, 0.06, 0.06, headZ),
    ...usdaSphereAsset(`${name}_head`, "sensor", cx, cy, headZ + 0.1, 0.16, [1, 1, 1]),
    ...usdaCubeAsset(`${name}_panel`, "sensor", cx + 0.24, cy, headZ - 0.28, 0.34, 0.05, 0.2),
  ];
}

function usdaFan(obj) {
  const name = sanitizeUsdName(obj.id);
  const cx = obj.x + obj.widthM / 2;
  const cy = obj.y + obj.lengthM / 2;
  return [
    ...usdaCylinderAsset(`${name}_disk`, "fan", cx, cy, obj.heightM, 0.32, 0.12),
    ...usdaCubeAsset(`${name}_guard`, "greenhouse_frame", cx, cy, obj.heightM, 0.82, 0.05, 0.82),
  ];
}

function usdaElevatedBox(obj, material, thickness) {
  return usdaCubeAsset(sanitizeUsdName(obj.id), material, obj.x + obj.widthM / 2, obj.y + obj.lengthM / 2, obj.heightM, obj.widthM, obj.lengthM, thickness);
}

function usdaSupport(obj) {
  const name = sanitizeUsdName(obj.id);
  const cx = obj.x + obj.widthM / 2;
  const cy = obj.y + obj.lengthM / 2;
  return [
    ...usdaCubeAsset(`${name}_main`, "support", cx, cy, obj.heightM, obj.widthM, 0.05, 0.05),
    ...usdaCubeAsset(`${name}_lower_a`, "support", cx, cy + 0.18, obj.heightM - 0.28, obj.widthM, 0.035, 0.035),
    ...usdaCubeAsset(`${name}_lower_b`, "support", cx, cy - 0.18, obj.heightM - 0.28, obj.widthM, 0.035, 0.035),
  ];
}

function sanitizeUsdName(value) {
  return String(value).replace(/[^A-Za-z0-9_]/g, "_").replace(/^([^A-Za-z_])/, "_$1");
}

export function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
