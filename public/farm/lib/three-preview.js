// USD 3D 프리뷰 — three.js로 2D 배치 결과를 같은 좌표로 렌더링 (web/app.js에서 이식)
// 전역 상태 대신 createThreePreview(viewport) 인스턴스를 쓴다.
"use strict";

import * as THREE from "../vendor/three.module.js";
import { clamp } from "./geo.js";

export function createThreePreview(viewport) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewport.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4f9f4);
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000);
  const root = new THREE.Group();
  scene.add(root);

  const hemi = new THREE.HemisphereLight(0xffffff, 0xd9c8aa, 1.55);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(35, 65, 28);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  scene.add(sun);

  const preview = {
    viewport,
    renderer,
    scene,
    camera,
    root,
    yaw: -0.72,
    pitch: 0.72,
    distance: 70,
    target: new THREE.Vector3(0, 2.0, 0),
    autoRotate: true,
    dragging: false,
    lastPointer: null,
    center: { x: 0, y: 0 },
    maxDim: 50,
    materials: createMaterials(),
    disposed: false,
    onSpinChange: null,
  };

  bindControls(preview);
  resize(preview);
  const observer = new ResizeObserver(() => resize(preview));
  observer.observe(viewport);
  preview.observer = observer;

  // prefers-reduced-motion 존중 — 자동 회전 비활성화
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    preview.autoRotate = false;
  }

  (function animate() {
    if (preview.disposed) return;
    requestAnimationFrame(animate);
    if (preview.autoRotate) {
      preview.yaw += 0.0035;
      updateCamera(preview);
    }
    renderer.render(scene, camera);
  })();

  return preview;
}

// 배치 결과를 씬으로 재구성한다
export function renderScene(preview, result) {
  clearGroup(preview.root);
  const siteBounds = result.site.bounds;
  const center = {
    x: siteBounds.minX + siteBounds.width / 2,
    y: siteBounds.minY + siteBounds.height / 2,
  };
  preview.center = center;
  preview.maxDim = Math.max(siteBounds.width, siteBounds.height, 20);
  applyProfileMaterials(preview.materials, result.designProfile);

  preview.root.add(createGroundMesh(result.site.boundary, center, preview.materials.site, preview.materials.siteLine));

  result.selected.objects.forEach((obj) => {
    if (obj.type === "boundary") return;
    if (obj.type === "greenhouse") addGreenhouse(preview, obj, result.input.greenhouse, result.designProfile, center);
    else if (obj.type === "bed") addBed(preview, obj, result.input.crop, result.input.method, center);
    else if (obj.type === "aisle") addBox(preview, obj, center, preview.materials.aisle, 0.04);
    else if (obj.type === "road") addBox(preview, obj, center, preview.materials.aisle, 0.05);
    else if (obj.type === "equipment") addRoom(preview, obj, center, preview.materials.equipment);
    else if (obj.type === "storage") addRoom(preview, obj, center, preview.materials.storage);
    else if (obj.id === "nutrient-tank") addTank(preview, obj, center);
    else if (obj.type === "irrigation") addIrrigation(preview, obj, center);
    else if (obj.type === "sensor") addSensor(preview, obj, center);
    else if (obj.type === "fan") addFan(preview, obj, center);
    else if (obj.type === "curtain") addElevatedBox(preview, obj, center, preview.materials.curtain, 0.05);
    else if (obj.type === "gutter") addElevatedBox(preview, obj, center, preview.materials.gutter, 0.12);
    else if (obj.type === "climate") addBox(preview, obj, center, preview.materials.climate, obj.heightM);
    else if (obj.type === "support") addSupport(preview, obj, center);
  });

  resetCamera(preview, false);
}

export function resetCamera(preview, resetSpin = true) {
  preview.yaw = -0.72;
  preview.pitch = 0.72;
  preview.distance = preview.maxDim * 1.45;
  preview.target.set(0, Math.max(2, preview.maxDim * 0.06), 0);
  if (resetSpin && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    preview.autoRotate = true;
    preview.onSpinChange?.(true);
  }
  updateCamera(preview);
}

export function toggleSpin(preview) {
  preview.autoRotate = !preview.autoRotate;
  preview.onSpinChange?.(preview.autoRotate);
  return preview.autoRotate;
}

export function destroyPreview(preview) {
  preview.disposed = true;
  preview.observer?.disconnect();
  clearGroup(preview.root);
  preview.renderer.dispose();
  preview.renderer.domElement.remove();
}

// ── 내부 구현 ──────────────────────────────────────────────

function createMaterials() {
  return {
    site: new THREE.MeshStandardMaterial({ color: 0x94a578, roughness: 0.85 }),
    siteLine: new THREE.LineBasicMaterial({ color: 0x5d6e54 }),
    film: new THREE.MeshPhysicalMaterial({
      color: 0xb8d7df,
      roughness: 0.08,
      metalness: 0,
      transmission: 0.34,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    frame: new THREE.MeshStandardMaterial({ color: 0x7d8789, metalness: 0.48, roughness: 0.25 }),
    bedTray: new THREE.MeshStandardMaterial({ color: 0x526f54, roughness: 0.62 }),
    bedMedia: new THREE.MeshStandardMaterial({ color: 0x6a4f2e, roughness: 0.9 }),
    cropLeaf: new THREE.MeshStandardMaterial({ color: 0x1f8d38, roughness: 0.7 }),
    aisle: new THREE.MeshStandardMaterial({ color: 0xdcc08c, roughness: 0.9 }),
    equipment: new THREE.MeshStandardMaterial({ color: 0x5c8cb8, roughness: 0.58 }),
    storage: new THREE.MeshStandardMaterial({ color: 0x8672a8, roughness: 0.58 }),
    tank: new THREE.MeshStandardMaterial({ color: 0x478cc7, roughness: 0.35 }),
    pipe: new THREE.MeshStandardMaterial({ color: 0x132933, roughness: 0.35 }),
    sensor: new THREE.MeshStandardMaterial({ color: 0xe68a14, roughness: 0.45 }),
    pole: new THREE.MeshStandardMaterial({ color: 0x41403d, metalness: 0.15, roughness: 0.36 }),
    door: new THREE.MeshPhysicalMaterial({ color: 0xd4ddd3, transparent: true, opacity: 0.56, roughness: 0.22, side: THREE.DoubleSide }),
    curtain: new THREE.MeshPhysicalMaterial({ color: 0xb7a2c8, transparent: true, opacity: 0.45, roughness: 0.35, side: THREE.DoubleSide }),
    gutter: new THREE.MeshStandardMaterial({ color: 0x82979d, metalness: 0.28, roughness: 0.34 }),
    fan: new THREE.MeshStandardMaterial({ color: 0x727f80, metalness: 0.25, roughness: 0.3 }),
    climate: new THREE.MeshStandardMaterial({ color: 0x86a9c7, roughness: 0.42 }),
    support: new THREE.MeshStandardMaterial({ color: 0x62584e, metalness: 0.2, roughness: 0.35 }),
  };
}

function applyProfileMaterials(materials, profile) {
  const roof = profile?.roof || {};
  if (materials.film && Number.isFinite(Number(roof.opacity))) {
    materials.film.opacity = clamp(Number(roof.opacity), 0.22, 0.72);
  }
  if (materials.frame && Number.isFinite(Number(roof.frameMetalness))) {
    materials.frame.metalness = clamp(Number(roof.frameMetalness), 0.15, 0.75);
  }
}

function bindControls(preview) {
  const canvas = preview.renderer.domElement;
  canvas.addEventListener("pointerdown", (event) => {
    preview.dragging = true;
    preview.autoRotate = false;
    preview.onSpinChange?.(false);
    preview.lastPointer = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!preview.dragging || !preview.lastPointer) return;
    const dx = event.clientX - preview.lastPointer.x;
    const dy = event.clientY - preview.lastPointer.y;
    preview.yaw -= dx * 0.007;
    preview.pitch = clamp(preview.pitch + dy * 0.005, 0.18, 1.28);
    preview.lastPointer = { x: event.clientX, y: event.clientY };
    updateCamera(preview);
  });
  canvas.addEventListener("pointerup", (event) => {
    preview.dragging = false;
    preview.lastPointer = null;
    try {
      canvas.releasePointerCapture(event.pointerId);
    } catch {
      // 이미 해제된 포인터는 무시
    }
  });
  canvas.addEventListener("wheel", (event) => {
    event.preventDefault();
    preview.autoRotate = false;
    preview.onSpinChange?.(false);
    preview.distance = clamp(preview.distance * Math.exp(event.deltaY * 0.001), preview.maxDim * 0.45, preview.maxDim * 3.4);
    updateCamera(preview);
  }, { passive: false });
}

function resize(preview) {
  const rect = preview.viewport.getBoundingClientRect();
  const width = Math.max(320, Math.floor(rect.width));
  const height = Math.max(300, Math.floor(rect.height));
  preview.renderer.setSize(width, height, false);
  preview.camera.aspect = width / height;
  preview.camera.updateProjectionMatrix();
  updateCamera(preview);
}

function updateCamera(preview) {
  const horizontal = Math.cos(preview.pitch) * preview.distance;
  const position = new THREE.Vector3(
    Math.sin(preview.yaw) * horizontal,
    Math.sin(preview.pitch) * preview.distance,
    Math.cos(preview.yaw) * horizontal,
  ).add(preview.target);
  preview.camera.position.copy(position);
  preview.camera.lookAt(preview.target);
}

function clearGroup(group) {
  while (group.children.length) {
    const child = group.children.pop();
    child.traverse?.((node) => {
      if (node.geometry) node.geometry.dispose();
    });
  }
}

function createGroundMesh(boundary, center, material, lineMaterial) {
  const group = new THREE.Group();
  const vertices = [0, 0, 0];
  boundary.forEach((p) => vertices.push(p.x - center.x, 0, p.y - center.y));
  const indices = [];
  for (let i = 1; i <= boundary.length; i += 1) {
    indices.push(0, i, i === boundary.length ? 1 : i + 1);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  group.add(mesh);

  const linePoints = boundary.map((p) => new THREE.Vector3(p.x - center.x, 0.03, p.y - center.y));
  linePoints.push(linePoints[0].clone());
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(linePoints), lineMaterial));
  return group;
}

function addGreenhouse(preview, obj, greenhouseType, designProfile, center) {
  const group = preview.root;
  const materials = preview.materials;
  const w = obj.widthM;
  const d = obj.lengthM;
  const roof = designProfile?.roof || {};
  const sideH = roof.sideHeightM ?? (greenhouseType === "철골유리온실" ? 3.2 : 2.9);
  const roofRise = roof.roofRiseM ?? (greenhouseType === "철골유리온실" ? 1.5 : 1.25);
  const centerX = obj.x + w / 2;
  const y0 = obj.y;
  const y1 = obj.y + d;
  const cross = greenhouseCrossSection(w, sideH, roofRise, roof);

  const film = new THREE.Mesh(filmGeometry(centerX, y0, y1, cross, center), materials.film);
  group.add(film);

  const ribStep = Math.max(3.5, Math.min(5, d / 10));
  for (let y = y0; y <= y1 + 0.001; y += ribStep) {
    for (let i = 0; i < cross.length - 1; i += 1) {
      const a = cross[i];
      const b = cross[i + 1];
      addBeam(group,
        new THREE.Vector3(centerX + a.x - center.x, a.z, Math.min(y, y1) - center.y),
        new THREE.Vector3(centerX + b.x - center.x, b.z, Math.min(y, y1) - center.y),
        0.045, materials.frame);
    }
  }
  selectPurlinPoints(cross).forEach((p) => {
    addBeam(group,
      new THREE.Vector3(centerX + p.x - center.x, p.z, y0 - center.y),
      new THREE.Vector3(centerX + p.x - center.x, p.z, y1 - center.y),
      0.04, materials.frame);
  });

  addBoxMesh(group, centerX - center.x, 1.15, y0 - center.y - 0.04, Math.min(3.2, w * 0.18), 2.3, 0.06, materials.door);
  addBoxMesh(group, centerX - center.x, 1.0, y1 - center.y + 0.04, Math.min(2.4, w * 0.14), 2.0, 0.06, materials.door);
}

// 온실 단면 좌표 — USDA 내보내기와 같은 로직 (usda.js에서도 사용)
export function greenhouseCrossSection(width, sideH, roofRise, roof = {}) {
  const bayTarget = roof.bayTargetM || 6.4;
  const bayCount = Math.max(2, Math.round(width / bayTarget));
  const bayWidth = width / bayCount;
  const points = [{ x: -width / 2, z: 0.12, role: "base" }, { x: -width / 2, z: sideH, role: "eave" }];
  if (roof.style === "sealed_ceiling") {
    points.push({ x: -width / 2 + bayWidth, z: sideH + roofRise, role: "ridge" });
    points.push({ x: width / 2 - bayWidth, z: sideH + roofRise, role: "ridge" });
    points.push({ x: width / 2, z: sideH, role: "eave" });
    points.push({ x: width / 2, z: 0.12, role: "base" });
    return points;
  }
  for (let i = 0; i < bayCount; i += 1) {
    const left = -width / 2 + bayWidth * i;
    const ridge = left + bayWidth / 2;
    const right = left + bayWidth;
    points.push({ x: ridge, z: sideH + roofRise, role: "ridge" });
    points.push({ x: right, z: sideH, role: "eave" });
  }
  points.push({ x: width / 2, z: 0.12, role: "base" });
  return points;
}

export function selectPurlinPoints(cross) {
  const candidates = cross.filter((p) => p.role === "eave" || p.role === "ridge" || p.role === "base");
  const unique = [];
  candidates.forEach((p) => {
    if (!unique.some((u) => Math.abs(u.x - p.x) < 0.02 && Math.abs(u.z - p.z) < 0.02)) unique.push(p);
  });
  return unique;
}

function filmGeometry(centerX, y0, y1, cross, center) {
  const vertices = [];
  cross.forEach((p) => vertices.push(centerX + p.x - center.x, p.z, y0 - center.y));
  cross.forEach((p) => vertices.push(centerX + p.x - center.x, p.z, y1 - center.y));
  const indices = [];
  const n = cross.length;
  for (let i = 0; i < n - 1; i += 1) {
    indices.push(i, i + 1, i + 1 + n, i, i + 1 + n, i + n);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

function addBed(preview, obj, crop, method, center) {
  const group = preview.root;
  const materials = preview.materials;
  const cx = obj.x + obj.widthM / 2 - center.x;
  const cz = obj.y + obj.lengthM / 2 - center.y;
  const levels = Math.max(1, obj.levels || 1);
  const channelRows = Math.max(1, obj.channelRows || (method === "수경" ? 2 : 1));
  for (let level = 0; level < levels; level += 1) {
    const baseY = 0.23 + level * 0.72;
    addBoxMesh(group, cx, baseY, cz, obj.widthM, 0.34, obj.lengthM, materials.bedTray);
    addBoxMesh(group, cx, baseY + 0.25, cz, Math.max(0.2, obj.widthM - 0.18), 0.07, Math.max(0.2, obj.lengthM - 0.18), materials.bedMedia);
    addBoxMesh(group, cx, baseY + 0.38, cz, 0.05, 0.05, Math.max(0.2, obj.lengthM - 0.5), materials.pipe);
    if (levels > 1) {
      addBoxMesh(group, cx - obj.widthM / 2 + 0.08, baseY + 0.25, cz, 0.06, 0.62, obj.lengthM, materials.support);
      addBoxMesh(group, cx + obj.widthM / 2 - 0.08, baseY + 0.25, cz, 0.06, 0.62, obj.lengthM, materials.support);
    }
  }

  const plantGeometry = new THREE.SphereGeometry(crop === "상추" ? 0.18 : 0.14, 10, 6);
  plantGeometry.scale(1, 0.55, 1);
  const rows = Array.from({ length: channelRows }, (_, i) => {
    if (channelRows === 1) return 0;
    return -obj.widthM * 0.34 + (obj.widthM * 0.68) * (i / (channelRows - 1));
  });
  const spacing = crop === "상추" ? 1.4 : crop === "딸기" ? 1.1 : 2.2;
  let count = 0;
  for (let level = 0; level < levels; level += 1) {
    for (let y = obj.y + 0.9; y < obj.y + obj.lengthM - 0.6; y += spacing) {
      rows.forEach((dx) => {
        count += 1;
        if (count > 72) return;
        const plant = new THREE.Mesh(plantGeometry, materials.cropLeaf);
        plant.position.set(cx + dx, 0.78 + level * 0.72, y - center.y);
        plant.castShadow = true;
        group.add(plant);
      });
    }
  }
}

function addBox(preview, obj, center, material, heightOverride = null) {
  const height = heightOverride ?? obj.heightM;
  addBoxMesh(preview.root, obj.x + obj.widthM / 2 - center.x, height / 2, obj.y + obj.lengthM / 2 - center.y, obj.widthM, height, obj.lengthM, material);
}

function addElevatedBox(preview, obj, center, material, thickness) {
  addBoxMesh(preview.root, obj.x + obj.widthM / 2 - center.x, obj.heightM, obj.y + obj.lengthM / 2 - center.y, obj.widthM, thickness, obj.lengthM, material);
}

function addRoom(preview, obj, center, material) {
  const group = preview.root;
  const cx = obj.x + obj.widthM / 2 - center.x;
  const cz = obj.y + obj.lengthM / 2 - center.y;
  addBoxMesh(group, cx, obj.heightM / 2, cz, obj.widthM, obj.heightM, obj.lengthM, material);
  addBoxMesh(group, cx, obj.heightM + 0.08, cz, obj.widthM + 0.25, 0.16, obj.lengthM + 0.25, preview.materials.frame);
  addBoxMesh(group, cx, 1.05, obj.y - center.y - 0.04, Math.min(1.2, obj.widthM * 0.35), 2.1, 0.06, preview.materials.door);
}

function addTank(preview, obj, center) {
  const group = preview.root;
  const materials = preview.materials;
  const cx = obj.x + obj.widthM / 2 - center.x;
  const cz = obj.y + obj.lengthM / 2 - center.y;
  const radius = Math.max(0.5, Math.min(obj.widthM, obj.lengthM) / 2);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, obj.heightM, 28), materials.tank);
  body.position.set(cx, obj.heightM / 2, cz);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  addBoxMesh(group, cx + radius * 0.75, obj.heightM * 0.65, cz, 0.12, 0.45, 0.08, materials.sensor);
}

function addIrrigation(preview, obj, center) {
  const group = preview.root;
  const materials = preview.materials;
  addBoxMesh(group, obj.x + obj.widthM / 2 - center.x, 0.32, obj.y + obj.lengthM / 2 - center.y, Math.max(0.08, obj.widthM), 0.08, Math.max(0.08, obj.lengthM), materials.pipe);
  addBoxMesh(group, obj.x + obj.widthM / 2 - center.x, 0.38, obj.y + 0.4 - center.y, 0.7, 0.35, 0.7, materials.tank);
}

function addSensor(preview, obj, center) {
  const group = preview.root;
  const materials = preview.materials;
  const cx = obj.x + obj.widthM / 2 - center.x;
  const cz = obj.y + obj.lengthM / 2 - center.y;
  addBoxMesh(group, cx, obj.heightM / 2, cz, 0.06, obj.heightM, 0.06, materials.pole);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 10), materials.sensor);
  head.position.set(cx, obj.heightM + 0.1, cz);
  head.castShadow = true;
  group.add(head);
  addBoxMesh(group, cx + 0.24, obj.heightM - 0.28, cz, 0.34, 0.2, 0.05, materials.sensor);
}

function addFan(preview, obj, center) {
  const group = preview.root;
  const materials = preview.materials;
  const cx = obj.x + obj.widthM / 2 - center.x;
  const cz = obj.y + obj.lengthM / 2 - center.y;
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 28), materials.fan);
  fan.rotation.x = Math.PI / 2;
  fan.position.set(cx, obj.heightM, cz);
  fan.castShadow = true;
  group.add(fan);
  addBoxMesh(group, cx, obj.heightM, cz, 0.82, 0.82, 0.05, materials.frame);
}

function addSupport(preview, obj, center) {
  const group = preview.root;
  const materials = preview.materials;
  const y = obj.heightM;
  const x0 = obj.x - center.x;
  const x1 = obj.x + obj.widthM - center.x;
  const z = obj.y + obj.lengthM / 2 - center.y;
  addBeam(group, new THREE.Vector3(x0, y, z), new THREE.Vector3(x1, y, z), 0.025, materials.support);
  addBeam(group, new THREE.Vector3(x0, y - 0.28, z + 0.18), new THREE.Vector3(x1, y - 0.28, z + 0.18), 0.018, materials.support);
  addBeam(group, new THREE.Vector3(x0, y - 0.28, z - 0.18), new THREE.Vector3(x1, y - 0.28, z - 0.18), 0.018, materials.support);
}

function addBoxMesh(group, x, y, z, width, height, depth, material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(Math.max(width, 0.01), Math.max(height, 0.01), Math.max(depth, 0.01)), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function addBeam(group, start, end, radius, material) {
  const direction = new THREE.Vector3().subVectors(end, start);
  const length = direction.length();
  if (length <= 0.001) return null;
  const geometry = new THREE.CylinderGeometry(radius, radius, length, 10);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}
