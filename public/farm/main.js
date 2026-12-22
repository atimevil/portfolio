// 통합 위저드 조립 — 상태, 스텝 전환, 각 스텝 초기화
"use strict";

import {
  loadData, formatArea, formatMoney, formatMoneyKo, recommendCrops, escapeHtml,
  greenhouseUnitInfo, gradeItems, getDesignProfiles, getDesignProfile, suggestProfileId,
  boundaryFromMapPoints, analyzeSite, buildLayout, runDesign, subsidyScenario,
} from "./lib/engine.js";
import { render2D, renderLegend } from "./lib/plan2d.js";
import { renderResult } from "./lib/result-view.js";
import { pointInPolygon, round2 } from "./lib/geo.js";
import { initSiteMap } from "./lib/sitemap.js";
import { CROP_ICONS, METHOD_ICONS, SPARK_ICON, GREENHOUSE_ICONS, GRADE_ICONS, FACILITY_ICONS } from "./lib/icons.js";
import { geoPointsToMeters, polygonArea } from "./lib/geo.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

// 위저드 전역 상태
const state = {
  step: 1,
  maxReachedStep: 1,
  mapPoints: [],
  areaM2: null,
  budgetManwon: null,      // 만원 단위 입력값
  crop: null,
  method: "수경",
  greenhouse: "파이프비닐온실",
  grade: "표준형",
  profileId: "",
  featureOverrides: {},   // 캔버스에서 켜고 끈 부가 시설
  arrangement: "연동",     // 연동 1동 | 단동 여러 동(주차장식 패킹)
  singleSpan: 8,           // 단동 하우스 폭(m)
  singleGap: 1.5,          // 단동 동 간격(m)
  maxBlock: 60,            // 최대 블록 크기(m) — 넘으면 관리도로를 두고 분할
  movedObjects: {},        // 드래그로 옮긴 시설 위치 { id: {x, y} } — 재설계에도 유지
  dataReady: false,
  dataErrors: [],
};

let siteMap = null;

document.addEventListener("DOMContentLoaded", async () => {
  bindStepper();
  bindLanding();
  initStep1();

  try {
    const { errors } = await loadData();
    state.dataReady = true;
    state.dataErrors = errors;
    if (errors.length) {
      console.warn("일부 자료 로드 실패:", errors);
    }
  } catch (error) {
    console.error(error);
    showStep1Error(error.message);
    return;
  }

  // 개발·시연용 빠른 진입: ?demo=2|3|4 → 샘플 부지·예산으로 해당 스텝을 바로 연다
  const demoStep = Number(new URLSearchParams(location.search).get("demo"));
  if (demoStep >= 2 && demoStep <= 4) applyDemo(demoStep);
});

// 샘플 부지 — 기본: 직사각형(~60x45m), site=trap: 사다리꼴(패킹 시연용)
function applyDemo(step) {
  const params = new URLSearchParams(location.search);
  state.mapPoints = params.get("site") === "trap"
    ? [
      { lat: 34.98, lng: 126.88 },
      { lat: 34.98, lng: 126.880987 },
      { lat: 34.980494, lng: 126.8807129 },
      { lat: 34.9804491, lng: 126.8801097 },
    ]
    : params.get("site") === "big"
    ? [
      { lat: 35.0, lng: 126.7 },
      { lat: 35.0, lng: 126.7016450 },
      { lat: 35.0010780, lng: 126.7016450 },
      { lat: 35.0010780, lng: 126.7 },
    ]
    : [
      { lat: 35.8035, lng: 126.8804 },
      { lat: 35.8035, lng: 126.88106 },
      { lat: 35.80309, lng: 126.88106 },
      { lat: 35.80309, lng: 126.8804 },
    ];
  if (params.get("mode") === "dandong") state.arrangement = "단동";
  state.areaM2 = polygonArea(geoPointsToMeters(state.mapPoints));
  state.budgetManwon = 30000;
  $("#budgetInput").value = new Intl.NumberFormat("ko-KR").format(state.budgetManwon);
  $("#pointCountStat").textContent = `${state.mapPoints.length}점`;
  $("#areaStat").textContent = `${formatArea(state.areaM2)}㎡`;
  if (step >= 3) {
    state.crop = "토마토";
    state.method = "수경";
    if (new URLSearchParams(location.search).get("gh") === "glass") state.greenhouse = "철골유리온실";
  }
  state.maxReachedStep = step;
  gotoStep(step);
}

// ── 랜딩 ────────────────────────────────────────────────

function bindLanding() {
  const enterApp = () => {
    $("#landing").classList.add("hidden");
    $(".app-header").classList.remove("hidden");
    $("main").classList.remove("hidden");
    gotoStep(1);
  };
  const backToLanding = () => {
    $("main").classList.add("hidden");
    $(".app-header").classList.add("hidden");
    $("#landing").classList.remove("hidden");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  $("#landingTryBtn").addEventListener("click", enterApp);
  $("#landingStartBtn").addEventListener("click", enterApp);
  $("#landingFinalBtn").addEventListener("click", enterApp);
  $("#landingBrandBtn").addEventListener("click", backToLanding);
  $("#headerBrandBtn").addEventListener("click", backToLanding);
}

// ── 스텝 전환 ──────────────────────────────────────────────

function bindStepper() {
  $$(".stepper .step-item").forEach((button) => {
    button.addEventListener("click", () => {
      const step = Number(button.dataset.step);
      if (step <= state.maxReachedStep) gotoStep(step);
    });
  });
  $$("[data-goto-step]").forEach((button) => {
    button.addEventListener("click", () => gotoStep(Number(button.dataset.gotoStep)));
  });
}

export function gotoStep(step) {
  state.step = step;
  state.maxReachedStep = Math.max(state.maxReachedStep, step);
  $$(".step-panel").forEach((panel) => {
    panel.classList.toggle("active", panel.id === `step-${step}`);
  });
  $$(".stepper .step-item").forEach((button) => {
    const s = Number(button.dataset.step);
    button.classList.toggle("active", s === step);
    button.classList.toggle("done", s < state.maxReachedStep || (s < step));
    button.disabled = s > state.maxReachedStep;
  });
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (step === 1) siteMap?.invalidate();
  if (step === 2) renderStep2();
  if (step === 3) renderStep3();
  if (step === 4) renderStep4();
  else if (step4View) {
    // 스텝을 떠나면 3D 프리뷰 WebGL 자원을 정리한다
    step4View.cleanup();
    step4View = null;
  }
}

// ── ① 지도 + 예산 ──────────────────────────────────────────

// 지역 바로가기 — 부지 자료(지가 API)가 있는 권역 기준
const REGIONS = {
  "gwangju-jeonnam": { center: [35.03, 126.75], zoom: 15 },
  "jeju": { center: [33.30, 126.21], zoom: 15 },
};

function initStep1() {
  try {
    siteMap = initSiteMap($("#siteMap"), onMapChange, REGIONS["gwangju-jeonnam"]);
  } catch (error) {
    showStep1Error(error.message);
    return;
  }

  $$(".region-card").forEach((card) => {
    card.addEventListener("click", () => {
      const region = REGIONS[card.dataset.region];
      if (!region) return;
      siteMap.setView(region.center, region.zoom);
      $$(".region-card").forEach((c) => {
        const selected = c === card;
        c.classList.toggle("selected", selected);
        c.setAttribute("aria-pressed", String(selected));
      });
    });
  });

  $("#undoPointBtn").addEventListener("click", () => siteMap.undo());
  $("#clearPointsBtn").addEventListener("click", () => siteMap.clear());
  $("#fitMapBtn").addEventListener("click", () => siteMap.fit());

  const budgetInput = $("#budgetInput");
  budgetInput.addEventListener("input", () => {
    const raw = budgetInput.value.replaceAll(",", "").replace(/[^\d]/g, "");
    state.budgetManwon = raw ? Number(raw) : null;
    if (raw) {
      budgetInput.value = new Intl.NumberFormat("ko-KR").format(Number(raw));
    }
    syncBudgetChips();
    renderBudgetPreview();
    validateStep1();
  });

  $$(".budget-chips .chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.budgetManwon = Number(chip.dataset.budgetManwon);
      budgetInput.value = new Intl.NumberFormat("ko-KR").format(state.budgetManwon);
      syncBudgetChips();
      renderBudgetPreview();
      validateStep1();
    });
  });

  $("#toStep2Btn").addEventListener("click", () => {
    if (validateStep1(true)) gotoStep(2);
  });
}

function onMapChange(points, areaM2) {
  state.mapPoints = points;
  state.areaM2 = areaM2;

  $("#pointCountStat").textContent = `${points.length}점`;
  $("#areaStat").textContent = areaM2 != null ? `${formatArea(areaM2)}㎡` : "—";

  const hint = $("#mapHint");
  if (points.length === 0) hint.textContent = "지도를 클릭해 첫 경계점을 찍어보세요";
  else if (points.length < 3) hint.textContent = `경계점 ${points.length}개 — ${3 - points.length}개 더 찍으면 면적이 계산됩니다`;
  else hint.textContent = `경계점 ${points.length}개 — 핀을 끌어 옮기거나 더 찍어 다듬으세요`;

  $("#undoPointBtn").disabled = points.length === 0;
  $("#clearPointsBtn").disabled = points.length === 0;
  $("#fitMapBtn").disabled = points.length < 2;

  validateStep1();
}

function syncBudgetChips() {
  $$(".budget-chips .chip").forEach((chip) => {
    chip.classList.toggle("selected", Number(chip.dataset.budgetManwon) === state.budgetManwon);
  });
}

function renderBudgetPreview() {
  const el = $("#budgetPreview");
  if (state.budgetManwon > 0) {
    el.textContent = `= ${formatMoneyKo(state.budgetManwon * 10000)}`;
  } else {
    el.textContent = "";
  }
}

function validateStep1(showMessage = false) {
  const errors = [];
  if (state.mapPoints.length < 3) errors.push("지도에서 경계점을 3개 이상 찍어주세요.");
  else if (state.areaM2 != null && state.areaM2 < 100) errors.push("부지가 너무 작습니다. 최소 100㎡ 이상으로 그려주세요.");
  // 온실 배치를 하나씩 그려서, 너무 넓으면 브라우저가 멈춘다
  else if (state.areaM2 > 1_000_000) errors.push("부지가 너무 넓습니다. 지도를 확대해서 100ha(1,000,000㎡) 안으로 그려주세요.");
  if (!state.budgetManwon || state.budgetManwon <= 0) errors.push("총 예산을 입력해주세요.");

  const valid = errors.length === 0 && state.dataReady;
  if (!state.dataReady && errors.length === 0) errors.push("기준 자료를 불러오는 중입니다. 잠시만 기다려주세요.");

  $("#toStep2Btn").disabled = !valid;
  const tooBig = state.areaM2 > 1_000_000;   // 단추가 꺼진 까닭을 바로 알려 준다
  showStep1Error((showMessage || tooBig) && errors.length ? errors[0] : "");
  return valid;
}

function showStep1Error(message) {
  $("#step1Error").textContent = message || "";
}

// ── ② 작물 선택 ────────────────────────────────────────────

const CROPS = ["상추", "토마토", "방울토마토", "딸기", "오이", "파프리카"];
let step2Built = false;

function renderStep2() {
  if (!state.dataReady) return;
  if (!step2Built) {
    buildStep2();
    step2Built = true;
  }
  syncStep2Selection();
}

function buildStep2() {
  const body = $("#step2Body");
  const ranking = recommendCrops(50);
  const recos = ranking.slice(0, 3);

  // AI 추천 섹션 — 정적 아이콘 + 이스케이프된 데이터만 innerHTML에 넣는다
  const recoHtml = recos.map((reco, index) => `
    <button class="reco-card" type="button" data-reco-crop="${escapeHtml(reco.crop)}"${reco.method ? ` data-reco-method="${escapeHtml(reco.method)}"` : ""}>
      <span class="reco-rank">추천 ${index + 1}위</span>
      <span class="reco-head">
        ${CROP_ICONS[reco.crop] || ""}
        <span class="reco-crop">${escapeHtml(reco.crop)}</span>
        ${reco.method ? `<span class="status-pill ok">${escapeHtml(reco.method)}재배</span>` : `<span class="status-pill">방식 무관 통계</span>`}
      </span>
      <span class="reco-profit">연 ${formatMoneyKo(reco.profitWon)} <small>/ 10a(약 300평) 소득</small></span>
      <span class="reco-meta">
        <span>소득률 ${reco.profitRatePct}%</span>
        <span>·</span>
        <span>총수입 ${formatMoneyKo(reco.revenueWon)}</span>
      </span>
      <span class="reco-meta">
        <span>${reco.year} 농촌진흥청 소득자료</span>
        ${reco.source ? `<a href="${escapeHtml(reco.source)}" target="_blank" rel="noopener noreferrer">출처 보기</a>` : ""}
      </span>
    </button>
  `).join("");

  const cropHtml = CROPS.map((crop) => {
    // 작물별 최고 소득 통계(랭킹 첫 등장)를 참고치로 표시
    const best = ranking.find((r) => r.crop === crop);
    return `
      <button class="crop-card" type="button" data-crop="${escapeHtml(crop)}">
        ${CROP_ICONS[crop] || ""}
        <span>${escapeHtml(crop)}</span>
        <span class="crop-note">${best ? `연 ${formatMoneyKo(best.profitWon)}/10a` : "자료 없음"}</span>
      </button>
    `;
  }).join("");

  body.innerHTML = `
    <h2 class="subsection-title">${SPARK_ICON} 잘 팔릴 작물 추천</h2>
    <div class="reco-grid">${recoHtml}</div>

    <div class="card">
      <h2 class="subsection-title">직접 선택</h2>
      <div class="method-segment" role="group" aria-label="재배 방식">
        <button type="button" data-method="수경">${METHOD_ICONS["수경"]} 수경재배</button>
        <button type="button" data-method="토경">${METHOD_ICONS["토경"]} 토경재배</button>
      </div>
      <div class="crop-grid">${cropHtml}</div>
      <p class="data-note">소득 수치는 2024년 농촌진흥청 농산물소득자료집(10a 기준) 실측 통계입니다. 추천 순위는 순이익(소득) 기준입니다.</p>
    </div>
  `;

  body.querySelectorAll(".reco-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.crop = card.dataset.recoCrop;
      // 통계가 방식을 구분하는 경우에만 방식도 함께 바꾼다
      if (card.dataset.recoMethod) state.method = card.dataset.recoMethod;
      syncStep2Selection();
    });
  });
  body.querySelectorAll(".crop-card").forEach((card) => {
    card.addEventListener("click", () => {
      state.crop = card.dataset.crop;
      syncStep2Selection();
    });
  });
  body.querySelectorAll(".method-segment button").forEach((button) => {
    button.addEventListener("click", () => {
      state.method = button.dataset.method;
      syncStep2Selection();
    });
  });

  $("#toStep3Btn").addEventListener("click", () => {
    if (state.crop) gotoStep(3);
  });

  stopLinkPropagation(body);
}

// 카드(버튼) 안의 출처 링크 클릭이 카드 선택으로 번지지 않게 한다
function stopLinkPropagation(root) {
  root.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", (event) => event.stopPropagation());
  });
}

function syncStep2Selection() {
  const body = $("#step2Body");
  body.querySelectorAll(".reco-card").forEach((card) => {
    const methodMatch = !card.dataset.recoMethod || card.dataset.recoMethod === state.method;
    card.classList.toggle("selected", card.dataset.recoCrop === state.crop && methodMatch);
  });
  body.querySelectorAll(".crop-card").forEach((card) => {
    card.classList.toggle("selected", card.dataset.crop === state.crop);
  });
  body.querySelectorAll(".method-segment button").forEach((button) => {
    button.classList.toggle("selected", button.dataset.method === state.method);
  });
  $("#toStep3Btn").disabled = !state.crop;
}

// ── ③ 온실 구조 + 자동화 수준 ──────────────────────────────

const STRUCTURES = [
  {
    type: "파이프비닐온실",
    title: "비닐온실",
    subtitle: "파이프 골조 + 비닐 피복",
    traits: ["초기 구축비가 낮아 소규모로 시작하기 좋음", "국내 시설원예의 대표 형태", "피복재 교체 등 유지 관리 필요"],
  },
  {
    type: "철골유리온실",
    title: "철골 유리온실",
    subtitle: "철골 골조 + 유리 피복",
    traits: ["채광·내구성이 좋아 장기 운영에 유리", "고단열·대형화 등 확장성 우수", "구축 단가가 비닐 대비 약 4배"],
  },
];

const GRADE_DESC = {
  "기본형": "센서 + 관수 중심 — 온습도를 보며 물주기를 자동화",
  "표준형": "양액 + 환경 제어 — 창·커튼·양액까지 통합 제어",
  "고급형": "냉난방 + 원격 모니터링 — CCTV·원격제어 포함 풀 패키지",
};

// 캔버스에서 켜고 끌 수 있는 부가 시설 (design_profiles.json features 키와 대응)
const FEATURES = [
  { key: "shadeCurtain", label: "차광·보온 커튼", desc: "여름 차광과 겨울 보온을 겸하는 커튼" },
  { key: "circulationFans", label: "공기 순환팬", desc: "온도 편차를 줄이는 내부 순환팬" },
  { key: "climateUnit", label: "복합환경제어기", desc: "온습도·CO2를 통합 제어하는 장치" },
  { key: "weatherStation", label: "외부 기상대", desc: "온실 밖 날씨를 측정해 제어에 반영" },
  { key: "trellis", label: "고선식 지지 와이어", desc: "키 큰 과채류 유인 재배용 와이어" },
  { key: "returnPipe", label: "양액 회수 라인", desc: "남은 양액을 회수·재사용하는 배관" },
];

let step3Built = false;
let profileTouched = false;

function renderStep3() {
  if (!state.dataReady) return;
  if (!step3Built) {
    buildStep3();
    step3Built = true;
  }
  // 사용자가 직접 프로필을 고르지 않았다면 조건에 맞는 프로필을 자동 추천
  if (!profileTouched) {
    const suggested = suggestProfileId(state.greenhouse, state.crop, state.method);
    if (suggested !== state.profileId) {
      state.profileId = suggested;
      state.featureOverrides = {};
    }
  }
  syncStep3Selection();
}

function buildStep3() {
  const body = $("#step3Body");

  // 단가 비교 바 — 두 구조의 상대 크기를 시각화
  const maxUnit = Math.max(...STRUCTURES.map((s) => greenhouseUnitInfo(s.type)?.unitWonPerM2 || 0), 1);
  const baseUnit = Math.min(...STRUCTURES.map((s) => greenhouseUnitInfo(s.type)?.unitWonPerM2 || Infinity));
  const structureHtml = STRUCTURES.map((s) => {
    const info = greenhouseUnitInfo(s.type);
    const pct = info ? Math.max(8, Math.round(info.unitWonPerM2 / maxUnit * 100)) : 0;
    const ratio = info && info.unitWonPerM2 > baseUnit ? ` · 비닐 대비 ${(info.unitWonPerM2 / baseUnit).toFixed(1)}배` : "";
    return `
      <button class="side-option structure-option" type="button" data-greenhouse="${escapeHtml(s.type)}" title="${escapeHtml(s.subtitle)} — ${escapeHtml(s.traits.join(", "))}">
        ${GREENHOUSE_ICONS[s.type] || ""}
        <span class="side-option-text">
          <b>${escapeHtml(s.title)}</b>
          ${info ? `
            <span class="price-line"><b>${formatMoney(info.unitWonPerM2)}원</b><small>/㎡${ratio} · 신뢰도 ${escapeHtml(info.confidence)}</small></span>
            <span class="price-bar"><i style="width:${pct}%"></i></span>
          ` : `<small>단가 자료 없음</small>`}
        </span>
      </button>
    `;
  }).join("");

  const gradeHtml = ["기본형", "표준형", "고급형"].map((grade) => `
    <button class="seg-option" type="button" data-grade="${escapeHtml(grade)}" title="${escapeHtml(GRADE_DESC[grade])} — ${escapeHtml(gradeItems(grade).join(", "))}">
      ${GRADE_ICONS[grade] || ""}
      <b>${escapeHtml(grade)}</b>
    </button>
  `).join("");

  const profiles = getDesignProfiles();
  const profileOptions = profiles.map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join("");

  const facilityHtml = FEATURES.map((f) => `
    <button class="facility-chip" type="button" data-feature="${f.key}" title="${escapeHtml(f.desc)}">
      ${FACILITY_ICONS[f.key] || ""}
      <span>${escapeHtml(f.label)}</span>
      <span class="facility-state" aria-hidden="true"></span>
    </button>
  `).join("");

  body.innerHTML = `
    <div class="workbench">
      <aside class="wb-side">
        <div class="card wb-group">
          <h3>온실 구조</h3>
          ${structureHtml}
        </div>
        <div class="card wb-group">
          <h3>배치 방식</h3>
          <div class="seg-row">
            <button class="seg-option" type="button" data-arrangement="연동" title="부지 최대 사각형에 베이(6.4m) 배수로 크게 한 동">
              <b>연동 1동</b>
            </button>
            <button class="seg-option" type="button" data-arrangement="단동" id="dandongOption" title="표준 규격 하우스를 줄줄이 배치 — 불규칙 부지에 유리">
              <b>단동 여러 동</b>
            </button>
          </div>
          <div class="slider-box">
            <label class="slider-row">
              <span>최대 블록 크기 <output id="blockOut">60m</output></span>
              <input type="range" id="blockRange" min="40" max="100" step="10" value="60">
            </label>
          </div>
          <div id="singleParams" class="slider-box" hidden>
            <label class="slider-row">
              <span>하우스 폭 <output id="spanOut">8m</output></span>
              <input type="range" id="spanRange" min="6" max="10" step="1" value="8">
            </label>
            <label class="slider-row">
              <span>동 간격 <output id="gapOut">1.5m</output></span>
              <input type="range" id="gapRange" min="1" max="3" step="0.5" value="1.5">
            </label>
          </div>
        </div>
        <div class="card wb-group">
          <h3>자동화 수준</h3>
          <div class="seg-row">${gradeHtml}</div>
        </div>
        <div class="card wb-group">
          <h3>설계 프로필</h3>
          <select id="profileSelect" aria-label="설계 프로필 선택">${profileOptions}</select>
          <p class="data-note" id="profileSummary"></p>
        </div>
        <p class="data-note" id="structureSource"></p>
      </aside>

      <section class="wb-main">
        <div class="wb-toolbar">
          <div class="wb-title">
            <h2>배치 미리보기</h2>
            <p id="previewCaption">옵션을 바꾸면 배치가 바로 갱신됩니다.</p>
          </div>
          <div class="preview-stats" id="previewStats"></div>
          <div class="wb-actions">
            <button class="btn btn-ghost btn-sm" id="backToStep2Btn" type="button">이전</button>
            <button class="btn btn-primary btn-sm" id="toStep4Btn" type="button">설계안 생성</button>
          </div>
        </div>
        <div class="canvas-stage" id="canvasStage">
          <svg id="previewSvg" role="img" aria-label="온실 배치 미리보기"></svg>
          <div class="plan-tools" role="group" aria-label="확대·축소">
            <button type="button" id="zoomInBtn" aria-label="확대">+</button>
            <button type="button" id="zoomOutBtn" aria-label="축소">−</button>
            <button type="button" id="zoomResetBtn" aria-label="원래대로">⤾</button>
            <button type="button" id="moveResetBtn" aria-label="이동한 시설 원위치" title="이동한 시설 원위치" hidden>⟲</button>
          </div>
          <div class="plan-legend" id="planLegend" aria-label="범례"></div>
          <div class="plan-tooltip" id="planTooltip" hidden></div>
          <div class="object-inspector" id="objectInspector" hidden></div>
          <div class="redesign-overlay" id="redesignOverlay" hidden>
            <span class="ai-dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <b id="redesignText">부지에 맞춰 재배치 중…</b>
          </div>
        </div>
        <div class="facility-strip" role="group" aria-label="시설 추가">${facilityHtml}</div>
      </section>
    </div>
  `;

  $("#backToStep2Btn").addEventListener("click", () => gotoStep(2));
  renderLegend($("#planLegend"));

  body.querySelectorAll("[data-greenhouse]").forEach((option) => {
    option.addEventListener("click", () => {
      state.greenhouse = option.dataset.greenhouse;
      // 철골 유리온실은 연동 고정
      if (state.greenhouse === "철골유리온실") state.arrangement = "연동";
      if (!profileTouched) {
        state.profileId = suggestProfileId(state.greenhouse, state.crop, state.method);
        state.featureOverrides = {};
      }
      syncStep3Selection(false);
      schedulePreview({ message: `${state.greenhouse === "철골유리온실" ? "철골 유리온실" : "비닐온실"} 기준으로 재설계 중…` });
    });
  });
  body.querySelectorAll("[data-grade]").forEach((option) => {
    option.addEventListener("click", () => {
      state.grade = option.dataset.grade;
      syncStep3Selection(false);
      schedulePreview({ message: `${state.grade} 자동화 구성으로 센서를 다시 배치 중…` });
    });
  });
  body.querySelectorAll("[data-arrangement]").forEach((option) => {
    option.addEventListener("click", () => {
      if (option.dataset.arrangement === "단동" && state.greenhouse === "철골유리온실") return;
      state.arrangement = option.dataset.arrangement;
      syncStep3Selection(false);
      schedulePreview({
        message: state.arrangement === "단동"
          ? "표준 하우스가 몇 동 들어가는지 계산 중…"
          : "연동 온실을 최대 크기로 재배치 중…",
      });
    });
  });
  $("#spanRange").addEventListener("input", (event) => {
    state.singleSpan = Number(event.target.value);
    $("#spanOut").textContent = `${state.singleSpan}m`;
    schedulePreview({ message: `하우스 폭 ${state.singleSpan}m 기준으로 다시 패킹 중…` });
  });
  $("#gapRange").addEventListener("input", (event) => {
    state.singleGap = Number(event.target.value);
    $("#gapOut").textContent = `${state.singleGap}m`;
    schedulePreview({ message: `동 간격 ${state.singleGap}m 기준으로 다시 패킹 중…` });
  });
  $("#blockRange").addEventListener("input", (event) => {
    state.maxBlock = Number(event.target.value);
    $("#blockOut").textContent = `${state.maxBlock}m`;
    schedulePreview({ message: `블록 최대 ${state.maxBlock}m 기준으로 구역을 다시 나누는 중…` });
  });
  $("#profileSelect").addEventListener("change", (event) => {
    profileTouched = true;
    state.profileId = event.target.value;
    state.featureOverrides = {};
    syncStep3Selection(false);
    schedulePreview({ message: "설계 프로필을 적용해 재배치 중…" });
  });
  body.querySelectorAll("[data-feature]").forEach((card) => {
    card.addEventListener("click", () => {
      const key = card.dataset.feature;
      const feature = FEATURES.find((f) => f.key === key);
      const turningOn = mergedFeatures()[key] !== true;
      state.featureOverrides[key] = turningOn;
      syncStep3Selection(false);
      schedulePreview({
        message: `${feature?.label || "시설"}을(를) ${turningOn ? "배치에 추가" : "배치에서 제외"}하는 중…`,
        highlightFeature: turningOn ? key : null,
      });
    });
  });

  $("#toStep4Btn").addEventListener("click", () => gotoStep(4));

  bindPlanInteractions();
  stopLinkPropagation(body);
}

// ── 캔버스 상호작용 (TestFit식): 휠 줌·드래그 팬·호버 툴팁·클릭 인스펙터 ──

const BASE_VIEW = { w: 860, h: 540 };
const planZoom = { k: 1, cx: BASE_VIEW.w / 2, cy: BASE_VIEW.h / 2 };
// 시연·시각 테스트용 초기 줌: ?zoom=2 (demo·site 파라미터와 같은 계열)
const initialZoom = Number(new URLSearchParams(location.search).get("zoom"));
if (initialZoom >= 1 && initialZoom <= 8) planZoom.k = initialZoom;

function applyPlanZoom() {
  const svg = $("#previewSvg");
  if (!svg) return;
  const w = BASE_VIEW.w / planZoom.k;
  const h = BASE_VIEW.h / planZoom.k;
  svg.setAttribute("viewBox", `${planZoom.cx - w / 2} ${planZoom.cy - h / 2} ${w} ${h}`);
  updatePlanLod(svg);
}

// LOD 전환 — 화면상 1m가 이 픽셀 수보다 작으면 디테일을 접고 동별 요약만 보여준다 (TestFit식)
const LOD_DETAIL_PX_PER_M = 8;
function updatePlanLod(svg) {
  if (!planContext?.transform || !svg.clientWidth) return;
  const pxPerM = planContext.transform.scale * (svg.clientWidth / BASE_VIEW.w) * planZoom.k;
  svg.classList.toggle("lod-far", pxPerM < LOD_DETAIL_PX_PER_M);
}

function zoomPlan(factor) {
  planZoom.k = Math.min(8, Math.max(1, planZoom.k * factor));
  if (planZoom.k === 1) {
    planZoom.cx = BASE_VIEW.w / 2;
    planZoom.cy = BASE_VIEW.h / 2;
  }
  applyPlanZoom();
}

function bindPlanInteractions() {
  const svg = $("#previewSvg");
  const stage = $("#canvasStage");
  const tooltip = $("#planTooltip");
  const inspector = $("#objectInspector");

  $("#zoomInBtn").addEventListener("click", () => zoomPlan(1.3));
  $("#zoomOutBtn").addEventListener("click", () => zoomPlan(1 / 1.3));
  $("#zoomResetBtn").addEventListener("click", () => {
    planZoom.k = 1;
    planZoom.cx = BASE_VIEW.w / 2;
    planZoom.cy = BASE_VIEW.h / 2;
    applyPlanZoom();
  });
  $("#moveResetBtn").addEventListener("click", () => {
    state.movedObjects = {};
    updatePreview();
  });

  svg.addEventListener("wheel", (event) => {
    event.preventDefault();
    zoomPlan(Math.exp(-event.deltaY * 0.0012));
  }, { passive: false });

  // 화면 픽셀 → SVG 좌표 계수
  const svgUnitsPerPx = () => (BASE_VIEW.w / planZoom.k) / svg.clientWidth;

  let panStart = null;     // 배경 드래그 = 팬
  let objectDrag = null;   // movable 시설 드래그 = 이동

  svg.addEventListener("pointerdown", (event) => {
    const movableEl = event.target.closest?.(".plan-obj.movable");
    if (movableEl) {
      objectDrag = { el: movableEl, id: movableEl.dataset.id, x0: event.clientX, y0: event.clientY, moved: false };
    } else {
      panStart = { x: event.clientX, y: event.clientY, cx: planZoom.cx, cy: planZoom.cy, moved: false };
    }
    svg.setPointerCapture(event.pointerId);
  });

  svg.addEventListener("pointermove", (event) => {
    // 시설 드래그 — SVG transform으로 미리 보여주고, 놓을 때 확정한다
    if (objectDrag && (event.buttons & 1)) {
      const u = svgUnitsPerPx();
      const dx = (event.clientX - objectDrag.x0) * u;
      const dy = (event.clientY - objectDrag.y0) * u;
      if (Math.abs(dx) + Math.abs(dy) > 0.5) objectDrag.moved = true;
      objectDrag.el.setAttribute("transform", `translate(${dx}, ${dy})`);
      objectDrag.dx = dx;
      objectDrag.dy = dy;
      tooltip.hidden = true;
      return;
    }

    // 호버 툴팁
    const target = event.target.closest?.(".plan-obj");
    svg.querySelectorAll(".plan-obj.hovered").forEach((el) => el !== target && el.classList.remove("hovered"));
    if (target && !panStart?.moved) {
      target.classList.add("hovered");
      tooltip.textContent = "";
      const name = document.createElement("b");
      name.textContent = target.dataset.label;
      tooltip.appendChild(name);
      tooltip.appendChild(document.createTextNode(` ${target.dataset.dim}`));
      const rect = stage.getBoundingClientRect();
      tooltip.style.left = `${Math.min(event.clientX - rect.x + 14, rect.width - 200)}px`;
      tooltip.style.top = `${event.clientY - rect.y + 14}px`;
      tooltip.hidden = false;
    } else {
      tooltip.hidden = true;
    }
    // 팬 이동
    if (panStart && (event.buttons & 1)) {
      const u = svgUnitsPerPx();
      const dx = (event.clientX - panStart.x) * u;
      const dy = (event.clientY - panStart.y) * u;
      if (Math.abs(dx) + Math.abs(dy) > 1) panStart.moved = true;
      planZoom.cx = panStart.cx - dx;
      planZoom.cy = panStart.cy - dy;
      applyPlanZoom();
    }
  });

  svg.addEventListener("pointerleave", () => {
    tooltip.hidden = true;
  });

  svg.addEventListener("pointerup", (event) => {
    // 시설 드래그 확정 — 부지 밖이면 되돌린다
    if (objectDrag) {
      const { id, dx = 0, dy = 0, moved } = objectDrag;
      if (moved && planContext && planContext.transform) {
        const obj = planContext.objectById[id];
        const dxM = dx / planContext.transform.scale;
        const dyM = dy / planContext.transform.scale;
        if (obj) {
          const nx = round2(obj.x + dxM);
          const ny = round2(obj.y + dyM);
          const center = { x: nx + obj.widthM / 2, y: ny + obj.lengthM / 2 };
          if (pointInPolygon(center, planContext.site.boundary)) {
            state.movedObjects[id] = { x: nx, y: ny };
            showInspector(inspector, obj.label, "위치를 옮겼습니다 · ⟲ 버튼으로 전체 원위치");
          } else {
            showInspector(inspector, obj.label, "부지 밖으로는 옮길 수 없어 제자리로 되돌렸습니다");
          }
        }
        updatePreview();
      }
      objectDrag = null;
      return;
    }
    // 클릭(이동 없이) → 인스펙터 고정
    const target = event.target.closest?.(".plan-obj");
    if (!panStart?.moved && target) {
      showInspector(inspector, target.dataset.label, target.dataset.dim);
    } else if (!panStart?.moved) {
      inspector.hidden = true;
    }
    panStart = null;
  });
}

function showInspector(inspector, title, detail) {
  inspector.textContent = "";
  const name = document.createElement("b");
  name.textContent = title;
  const dim = document.createElement("span");
  dim.textContent = detail;
  inspector.appendChild(name);
  inspector.appendChild(dim);
  inspector.hidden = false;
}

// 최근 렌더링 컨텍스트 — 드래그 좌표 변환과 경계 검증에 쓴다
let planContext = null;

// 프로필 기본 시설 + 사용자 오버라이드를 합친 현재 시설 상태
function mergedFeatures() {
  const profile = getDesignProfile(state.profileId);
  return { ...(profile?.features || {}), ...state.featureOverrides };
}

// 옵션 변경 → 잠깐 "AI 재배치 중" 오버레이를 보여준 뒤 결과를 그린다
let previewTimer = null;

function schedulePreview({ message, highlightFeature = null } = {}) {
  const overlay = $("#redesignOverlay");
  if (overlay) {
    $("#redesignText").textContent = message || `${formatArea(state.areaM2 || 0)}㎡ 부지에 맞춰 재배치 중…`;
    overlay.hidden = false;
  }
  clearTimeout(previewTimer);
  const delay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 420;
  previewTimer = setTimeout(() => {
    updatePreview(highlightFeature);
    if (overlay) overlay.hidden = true;
  }, delay);
}

function syncStep3Selection(withPreview = true) {
  const body = $("#step3Body");
  body.querySelectorAll("[data-greenhouse]").forEach((option) => {
    option.classList.toggle("selected", option.dataset.greenhouse === state.greenhouse);
  });
  body.querySelectorAll("[data-grade]").forEach((option) => {
    option.classList.toggle("selected", option.dataset.grade === state.grade);
  });
  const select = $("#profileSelect");
  if (select && state.profileId) select.value = state.profileId;
  const profile = getDesignProfile(state.profileId);
  $("#profileSummary").textContent = profile ? profile.summary || "" : "프로필 자료 없음";
  const info = greenhouseUnitInfo(state.greenhouse);
  $("#structureSource").textContent = info ? `${info.year} 정부기준단가 기준 (${info.basis.split(".")[0]})` : "";

  const features = mergedFeatures();
  body.querySelectorAll("[data-feature]").forEach((card) => {
    card.classList.toggle("selected", features[card.dataset.feature] === true);
  });

  body.querySelectorAll("[data-arrangement]").forEach((option) => {
    option.classList.toggle("selected", option.dataset.arrangement === state.arrangement);
  });
  const dandong = $("#dandongOption");
  const steelSelected = state.greenhouse === "철골유리온실";
  dandong.classList.toggle("disabled", steelSelected);
  dandong.title = steelSelected ? "철골 유리온실은 연동 구조로만 짓습니다" : "";
  $("#singleParams").hidden = state.arrangement !== "단동";

  if (withPreview) updatePreview();
}

// 현재 조건으로 배치를 계산해 가운데 캔버스에 그린다
function updatePreview(highlightFeature = null) {
  const svg = $("#previewSvg");
  if (!svg) return;
  try {
    const boundary = boundaryFromMapPoints(state.mapPoints);
    const site = analyzeSite(boundary);
    const layout = buildLayout(site, {
      crop: state.crop,
      method: state.method,
      grade: state.grade,
      greenhouse: state.greenhouse,
      profileId: state.profileId,
      featureOverrides: state.featureOverrides,
      arrangement: state.arrangement,
      singleSpanM: state.singleSpan,
      singleGapM: state.singleGap,
      maxBlockM: state.maxBlock,
      movedObjects: state.movedObjects,   // 엔진이 이동 반영 + 베드 리플로우까지 처리한다
    });
    const transform = render2D(svg, site, layout.objects, { greenhouse: state.greenhouse, highlightFeature });
    planContext = {
      site,
      transform,
      objectById: Object.fromEntries(layout.objects.map((obj) => [obj.id, obj])),
    };
    $("#moveResetBtn").hidden = Object.keys(state.movedObjects).length === 0;
    applyPlanZoom();   // 재렌더링 후에도 현재 줌·팬 상태 유지
    const unitText = layout.unit.mode === "단동"
      ? `단동 하우스 ${layout.unit.count}동`
      : layout.unit.count > 1
        ? `연동 ${layout.unit.count}구역 (관리도로 분할)`
        : `연동 ${layout.unit.bays ? `${layout.unit.bays}베이 ` : ""}1동`;
    $("#previewCaption").textContent =
      `내 부지 ${formatArea(site.areaM2)}㎡에 맞춰 자동 배치 — ${unitText} · 재배베드 ${formatMoney(layout.bedCount)}개`;
    $("#previewStats").innerHTML = [
      [layout.unit.mode === "단동" ? "온실 동수" : "온실 구역", `${layout.unit.count}${layout.unit.mode === "단동" ? "동" : "구역"}`],
      ["온실 면적", `${formatArea(layout.greenhouseAreaM2)}㎡`],
      ["재배 면적", `${formatArea(layout.growAreaM2)}㎡`],
      ["공간 활용률", `${layout.spaceUtilizationPct}%`],
    ].map(([k, v]) => `<span class="stat-chip"><small>${k}</small><b>${v}</b></span>`).join("");
  } catch (error) {
    svg.replaceChildren();
    $("#previewCaption").textContent = error.message;
    $("#previewStats").innerHTML = "";
  }
}

// ── ④ 설계 결과 ────────────────────────────────────────────

let step4View = null;   // renderResult가 돌려준 핸들 — 3D 정리와 버튼 배선용

function renderStep4() {
  const body = $("#step4Body");
  step4View?.cleanup();
  step4View = null;
  try {
    const result = runDesign({
      mapPoints: state.mapPoints,
      budget: (state.budgetManwon || 0) * 10000,
      crop: state.crop,
      method: state.method,
      grade: state.grade,
      greenhouse: state.greenhouse,
      profileId: state.profileId,
      featureOverrides: state.featureOverrides,
      arrangement: state.arrangement,
      singleSpanM: state.singleSpan,
      singleGapM: state.singleGap,
      maxBlockM: state.maxBlock,
      movedObjects: state.movedObjects,
    });
    const subsidy = subsidyScenario(result.selected);
    $("#resultCaption").textContent =
      `${state.crop} ${state.method}재배 · ${state.grade} · ${result.designProfile?.name || "기본 프로필"} — 실제 단가 자료 기반 산출입니다.`;
    step4View = renderResult(body, result, subsidy);
    step4View.onBackToStep3(() => gotoStep(3));
    // 시연·시각 테스트용: ?view=3d 로 3D 스냅샷을 바로 연다
    if (new URLSearchParams(location.search).get("view") === "3d") {
      body.querySelector('.view-toggle [data-view="3d"]')?.click();
    }
  } catch (error) {
    body.innerHTML = `<div class="result-error"><p>${escapeHtml(error.message)}</p></div>`;
    $("#resultCaption").textContent = "설계안을 만들지 못했습니다. 조건을 조정해 주세요.";
  }
}

// 다음 증분에서 ④를 이 파일에 이어 붙인다
export { state };
