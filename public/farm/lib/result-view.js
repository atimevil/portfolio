// ④ 설계 결과 — 단일 스크롤 리포트 렌더러.
// main.js가 runDesign 결과를 넘기고, 반환된 cleanup 함수로 3D 프리뷰를 정리한다.
"use strict";

import { formatMoney, formatMoneyKo, formatArea, escapeHtml } from "./engine.js";
import { render2D } from "./plan2d.js";
import { createThreePreview, renderScene, resetCamera, toggleSpin, destroyPreview } from "./three-preview.js";
import { downloadUsda, downloadJson } from "./usda.js";
import { buildReportHtml } from "./report.js";

// 신뢰도 배지 — 자료 없는 값은 채우지 않고 그대로 드러낸다
function confidencePill(confidence) {
  if (!confidence) return `<span class="confidence-pill none">자료 없음</span>`;
  const tone = confidence === "상" ? "high" : confidence === "중" ? "mid" : "low";
  return `<span class="confidence-pill ${tone}">신뢰도 ${escapeHtml(confidence)}</span>`;
}

function moneyOrNone(won, suffix = "") {
  return won == null ? `<span class="no-data">자료 없음</span>` : `${formatMoneyKo(won)}${suffix}`;
}

// 출처 URL 수집 — 비용 항목·작물 배치 기준·디자인 프로필에서 중복 없이 모은다
function collectSources(plan, profile) {
  const seen = new Map();
  plan.costItems.forEach((item) => {
    if (item.source && item.source.startsWith("http")) seen.set(item.source, item.label);
  });
  if (plan.cropSpec?.source?.startsWith("http")) seen.set(plan.cropSpec.source, "작물별 베드·통로 기준");
  (profile?.sources || []).forEach((s) => {
    if (s.url) seen.set(s.url, s.title);
  });
  return Array.from(seen, ([url, title]) => ({ url, title }));
}

function kpiCard(label, valueHtml, note = "") {
  return `<div class="kpi-card"><small>${escapeHtml(label)}</small><strong>${valueHtml}</strong>${note ? `<span>${note}</span>` : ""}</div>`;
}

export function renderResult(container, result, subsidy) {
  const plan = result.selected;
  const op = plan.operating;
  const overBudget = plan.budget.status === "예산 초과";
  const paybackText = op.annualProfitWon == null
    ? `<span class="no-data">자료 없음</span>`
    : op.paybackYears
      ? `약 ${op.paybackYears}년`
      : "산출 불가";

  container.innerHTML = `
    <!-- 판정 + 핵심 지표 -->
    <section class="result-section result-hero">
      <div class="verdict-row">
        <span class="status-pill ${overBudget ? "warn" : "ok"}">${escapeHtml(plan.budget.status)}</span>
        <span class="verdict-detail">${overBudget
          ? `예산보다 약 ${formatMoneyKo(Math.abs(plan.budget.diffWon))} 초과`
          : `예산 대비 약 ${formatMoneyKo(plan.budget.diffWon)} 여유`}
          · 예산 ${formatMoneyKo(plan.budget.inputBudgetWon)}</span>
      </div>
      <div class="result-kpis">
        ${kpiCard("총구축비", formatMoneyKo(plan.totalCostWon), "정부 기준단가 기반")}
        ${kpiCard("연간 예상 소득", moneyOrNone(op.annualProfitWon), op.cropName ? `${escapeHtml(op.cropName)} 2024 경영비` : "")}
        ${kpiCard("투자 회수기간", paybackText, op.paybackNote ? escapeHtml(op.paybackNote) : "")}
        ${kpiCard("재배 면적", `${formatArea(plan.growAreaM2)}㎡`, `온실 ${formatArea(plan.greenhouseAreaM2)}㎡ · 베드 ${plan.bedCount}개`)}
      </div>
      ${overBudget && plan.budget.maxGreenhouseAreaM2
        ? `<p class="budget-hint">온실 면적을 약 <b>${formatArea(plan.budget.maxGreenhouseAreaM2)}㎡</b>(현재 대비 −${plan.budget.reductionPct}%)로 줄이면 기준단가상 예산에 들어옵니다.</p>`
        : ""}
    </section>

    <!-- 배치 스냅샷: 2D/3D 토글 -->
    <section class="result-section">
      <div class="section-head-row">
        <h2>배치 스냅샷</h2>
        <div class="view-toggle" role="group" aria-label="배치 보기 전환">
          <button type="button" class="toggle-btn active" data-view="2d" aria-pressed="true">2D 평면</button>
          <button type="button" class="toggle-btn" data-view="3d" aria-pressed="false">3D 입체</button>
        </div>
        <div class="three-controls" hidden>
          <button type="button" class="btn btn-ghost btn-sm" data-act="spin">자동 회전: 켬</button>
          <button type="button" class="btn btn-ghost btn-sm" data-act="camera">카메라 리셋</button>
        </div>
      </div>
      <div class="snapshot-stage">
        <svg class="result-plan-svg" viewBox="0 0 860 540" role="img" aria-label="2D 배치도"></svg>
        <div class="result-three-viewport" hidden aria-label="3D 미리보기"></div>
      </div>
    </section>

    <!-- 구축비 내역 -->
    <section class="result-section">
      <h2>구축비 내역</h2>
      <table class="cost-table">
        <thead><tr><th>항목</th><th>산정 기준</th><th class="num">금액</th><th>근거</th></tr></thead>
        <tbody>
          ${plan.costItems.map((item) => `
            <tr>
              <td>${escapeHtml(item.label)}</td>
              <td class="calc">${escapeHtml(item.calculation)}</td>
              <td class="num">${formatMoney(item.amountWon)}원</td>
              <td class="basis">${confidencePill(item.confidence)}${item.source?.startsWith("http")
                ? ` <a href="${escapeHtml(item.source)}" target="_blank" rel="noopener">출처</a>` : ""}</td>
            </tr>`).join("")}
        </tbody>
        <tfoot><tr><td colspan="2">총구축비</td><td class="num"><b>${formatMoney(plan.totalCostWon)}원</b></td><td></td></tr></tfoot>
      </table>
    </section>

    <!-- 자동화 등급 3안 비교 -->
    <section class="result-section">
      <div class="section-head-row">
        <h2>자동화 등급 비교</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-act="back3">조건 바꾸기</button>
      </div>
      <table class="compare-table">
        <thead><tr><th>등급</th><th class="num">총구축비</th><th class="num">연간 소득</th><th class="num">회수기간</th><th>예산</th><th class="num">종합점수</th></tr></thead>
        <tbody>
          ${result.alternatives.map((alt) => `
            <tr class="${alt.grade === plan.grade ? "selected" : ""}">
              <td>${escapeHtml(alt.grade)}
                ${alt.grade === result.recommended.grade ? `<span class="reco-pill">추천</span>` : ""}
                ${alt.grade === plan.grade ? `<span class="current-pill">현재 선택</span>` : ""}</td>
              <td class="num">${formatMoneyKo(alt.totalCostWon)}</td>
              <td class="num">${alt.operating.annualProfitWon == null ? "자료 없음" : formatMoneyKo(alt.operating.annualProfitWon)}</td>
              <td class="num">${alt.operating.paybackYears ? `${alt.operating.paybackYears}년` : "—"}</td>
              <td><span class="status-pill ${alt.budget.status === "예산 내" ? "ok" : "warn"}">${escapeHtml(alt.budget.status)}</span></td>
              <td class="num">${alt.score}점</td>
            </tr>`).join("")}
        </tbody>
      </table>
      <p class="table-note">종합점수는 예산 적합(36) + 공간 활용(24) + 자동화 수준(24) + 설비 접근성(16) 합산입니다.</p>
    </section>

    <!-- 운영수지 + 보조사업 -->
    <section class="result-section result-cols">
      <div class="result-col">
        <h2>운영수지 전망</h2>
        ${op.annualRevenueWon != null ? `
          <dl class="figure-list">
            <div><dt>연간 총수입</dt><dd>${formatMoneyKo(op.annualRevenueWon)}</dd></div>
            <div><dt>연간 경영비</dt><dd>${formatMoneyKo(op.annualOperatingCostWon)}</dd></div>
            <div class="strong"><dt>연간 소득</dt><dd>${formatMoneyKo(op.annualProfitWon)}</dd></div>
            <div><dt>단순 회수기간</dt><dd>${op.paybackYears ? `약 ${op.paybackYears}년` : "산출 불가"}</dd></div>
          </dl>
          <p class="table-note">${escapeHtml(op.cropName || "")} 2024년 농촌진흥청 소득자료를 재배면적으로 환산한 사전 검토용 수치입니다.</p>
        ` : `<p class="no-data">자료 없음 — ${escapeHtml(op.note || "작물 경영비 데이터가 없어 산출하지 못했습니다.")}</p>`}
      </div>
      <div class="result-col">
        <h2>보조사업 시나리오</h2>
        ${subsidy.totalWon != null ? `<p class="subsidy-amount">예상 보조액 <b>${formatMoneyKo(subsidy.totalWon)}</b></p>` : ""}
        <p class="subsidy-summary">${escapeHtml(subsidy.summary)}</p>
      </div>
    </section>

    <!-- 유의사항 + 자료 출처 -->
    <section class="result-section result-cols">
      <div class="result-col">
        <h2>유의사항</h2>
        <ul class="warning-list">
          ${plan.warnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}
        </ul>
      </div>
      <div class="result-col">
        <h2>자료 출처</h2>
        <ul class="source-list">
          ${collectSources(plan, result.designProfile).map((s) =>
            `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.title)}</a></li>`).join("")}
        </ul>
      </div>
    </section>

    <!-- 설명 리포트: 공개판은 AI를 부르지 않고 계산 결과로 문장을 채운다 -->
    <section class="result-section">
      <div class="section-head-row">
        <h2>설명 리포트</h2>
      </div>
      <article class="report-body"></article>
    </section>

    <!-- 구조화 데이터 -->
    <details class="result-section json-details">
      <summary>구조화 레이아웃 데이터 (2D → 3D 변환 입력)</summary>
      <pre class="json-preview"></pre>
    </details>

    <!-- 내보내기 -->
    <div class="export-bar">
      <button type="button" class="btn btn-primary" data-act="usd">OpenUSD 다운로드</button>
      <button type="button" class="btn btn-ghost" data-act="json">JSON 다운로드</button>
      <button type="button" class="btn btn-ghost" data-act="print">리포트 인쇄</button>
    </div>
  `;

  // ── 2D 스냅샷: 읽기 전용, 3단계와 같은 LOD 규칙 적용 ──
  const svg = container.querySelector(".result-plan-svg");
  const transform = render2D(svg, result.site, plan.objects, { greenhouse: result.input.greenhouse });
  const pxPerM = transform.scale * (svg.clientWidth || svg.parentElement.clientWidth || 860) / 860;
  svg.classList.toggle("lod-far", pxPerM < 8);

  // ── 3D 토글: 처음 켤 때 생성, 스텝을 떠나면 cleanup으로 파기 ──
  const viewport = container.querySelector(".result-three-viewport");
  const threeControls = container.querySelector(".three-controls");
  const spinBtn = container.querySelector('[data-act="spin"]');
  let preview = null;

  function show3d(on) {
    svg.style.display = on ? "none" : "block";   // svg는 hidden 속성이 안 먹는다
    viewport.hidden = !on;
    threeControls.hidden = !on;
    if (on && !preview) {
      preview = createThreePreview(viewport);
      preview.onSpinChange = (spinning) => {
        spinBtn.textContent = `자동 회전: ${spinning ? "켬" : "끔"}`;
      };
      renderScene(preview, result);
    }
  }

  container.querySelectorAll(".view-toggle .toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      container.querySelectorAll(".view-toggle .toggle-btn").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      show3d(btn.dataset.view === "3d");
    });
  });
  spinBtn.addEventListener("click", () => preview && toggleSpin(preview));
  container.querySelector('[data-act="camera"]').addEventListener("click", () => preview && resetCamera(preview));

  // ── 내보내기·기타 액션 ──
  container.querySelector('[data-act="usd"]').addEventListener("click", () => downloadUsda(result));
  container.querySelector('[data-act="json"]').addEventListener("click", () => downloadJson(result));
  container.querySelector('[data-act="print"]').addEventListener("click", () => window.print());

  container.querySelector(".report-body").innerHTML = buildReportHtml(result);

  // 구조화 JSON은 무거워서 처음 펼칠 때만 채운다
  const jsonDetails = container.querySelector(".json-details");
  jsonDetails.addEventListener("toggle", () => {
    const pre = jsonDetails.querySelector(".json-preview");
    if (jsonDetails.open && !pre.textContent) {
      pre.textContent = JSON.stringify(result.layoutData, null, 2);
    }
  }, { once: false });

  return {
    onBackToStep3(handler) {
      container.querySelector('[data-act="back3"]').addEventListener("click", handler);
    },
    cleanup() {
      if (preview) destroyPreview(preview);
      preview = null;
    },
  };
}
