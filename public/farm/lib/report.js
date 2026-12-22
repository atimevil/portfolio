// AI 설명 리포트 — 근거(출처·신뢰도)를 함께 노출한다. 모든 값은 escapeHtml 처리
"use strict";

import {
  LAYOUT_PARAMS, subsidyScenario, smartfarmEffects,
  formatMoney, formatMoneyKo, formatArea, escapeHtml,
} from "./engine.js";
import { toNumber } from "./csv.js";

export function buildReportHtml(result) {
  const plan = result.selected;
  const rec = result.recommended;
  const profile = result.designProfile;
  const subsidy = subsidyScenario(plan);
  const budgetSentence = plan.budget.diffWon >= 0
    ? `입력 예산보다 약 ${formatMoneyKo(plan.budget.diffWon)} 여유가 있어 ${plan.grade} 구성이 기준단가상 가능합니다.`
    : `입력 예산보다 약 ${formatMoneyKo(Math.abs(plan.budget.diffWon))} 많습니다. 규모를 줄이거나 자동화 등급을 낮춰야 합니다.`;
  const recommendationSentence = rec.budget.diffWon >= 0
    ? `${rec.grade}은 예산 안에서 자동화 수준과 공간 활용의 균형이 가장 좋습니다.`
    : `현재 조건은 모든 자동화안이 예산을 넘기므로, 우선 온실을 약 ${formatArea(plan.budget.maxGreenhouseAreaM2)}㎡ 수준으로 줄이는 안을 검토하는 편이 현실적입니다.`;
  const topCosts = plan.costItems.slice().sort((a, b) => b.amountWon - a.amountWon).slice(0, 3);
  const op = plan.operating;

  const effects = smartfarmEffects()
    .filter((row) => row["신뢰도"] === "상" || row["신뢰도"] === "중")
    .slice(0, 3);
  const effectsHtml = effects.length
    ? `<h4>스마트팜 도입 효과 (통계)</h4>
       <ul>${effects.map((row) => `<li>${escapeHtml(row["지표"] || row["metric"] || "")}: ${escapeHtml(row["변화율_pct"] || row["deltaPct"] || row["값"] || "")}${row["신뢰도"] ? ` <span class="confidence">신뢰도 ${escapeHtml(row["신뢰도"])}</span>` : ""}</li>`).join("")}</ul>`
    : "";

  const sourceLinks = collectSources(plan, profile);

  return `
    <h4>한눈에 보기</h4>
    <p>${escapeHtml(result.input.crop)} ${escapeHtml(result.input.method)} 재배를 위한 스마트팜 설계 조건으로 ${formatArea(result.site.areaM2)}㎡ 부지를 분석했습니다. 자동 배치 결과 온실 ${formatArea(plan.greenhouseAreaM2)}㎡, 재배베드 ${formatMoney(plan.bedCount)}개, 재배 가능 면적 ${formatArea(plan.growAreaM2)}㎡가 산출됐습니다. ${escapeHtml(budgetSentence)} ${escapeHtml(recommendationSentence)}</p>

    <h4>공간 배치</h4>
    <p>부지 경계에서 ${LAYOUT_PARAMS.marginM}m를 이격하고, 전면에는 설비실·저장공간·양액탱크 접근 공간을 분리했습니다. 재배 구역에는 작물별 베드 폭 자료를 적용해 베드와 작업 통로를 반복 배치했으며, 센서는 자동화 수준에 따라 온습도, 조도, CO2, pH/EC, CCTV까지 단계적으로 늘어납니다.</p>

    <h4>디자인 프로필</h4>
    <p>${escapeHtml(profile?.name || "기본 스마트온실")}을 적용했습니다. ${escapeHtml(profile?.summary || "기본 배치 파라미터를 적용했습니다.")}</p>

    <h4>구축비 내역 (상위 3)</h4>
    <ul>${topCosts.map((item) => `<li>${escapeHtml(item.label)}: ${formatMoney(item.amountWon)}원 (${escapeHtml(item.calculation)})${item.confidence ? ` <span class="confidence">신뢰도 ${escapeHtml(item.confidence)}</span>` : ""}</li>`).join("")}</ul>

    <h4>설계안 추천</h4>
    <p>${escapeHtml(rec.grade)} 설계안의 비교 점수는 ${rec.score}점입니다. 점수는 예산 적합성, 공간 활용률, 자동화 수준, 설비 접근성을 함께 반영했습니다. 수경재배에서 기본형을 선택한 경우 양액 자동공급 안정성이 낮을 수 있어 표준형 이상을 우선 검토하는 것이 좋습니다.</p>

    <h4>운영 전망</h4>
    ${op.annualRevenueWon != null
      ? `<p>${escapeHtml(op.cropName || result.input.crop)} 2024년 경영비 자료 기준으로 연간 총수입은 약 ${formatMoneyKo(op.annualRevenueWon)}, 경영비는 약 ${formatMoneyKo(op.annualOperatingCostWon)}, 소득은 약 ${formatMoneyKo(op.annualProfitWon)}입니다.${op.paybackYears ? ` 단순 회수 기간은 약 ${op.paybackYears}년입니다 (${escapeHtml(op.paybackNote || "")}).` : ""} 이 값은 사전 검토용 환산치이며 판로, 작기, 품질, 에너지 가격에 따라 달라질 수 있습니다.</p>`
      : `<p>자료 없음 — ${escapeHtml(op.note || "작물 경영비 데이터가 없어 운영비를 산출하지 못했습니다.")}</p>`}

    <h4>보조사업 시나리오</h4>
    <p>${escapeHtml(subsidy.summary)}</p>

    ${effectsHtml}

    <h4>유의사항</h4>
    <ul>${plan.warnings.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}<li>본 리포트는 사전 검토용이며 실제 시공은 전문 업체 견적이 필요합니다.</li></ul>

    ${sourceLinks.length ? `<h4>출처</h4><ul class="report-sources">${sourceLinks.map((s) => `<li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(s.label)}</a>${s.confidence ? ` <span class="confidence">신뢰도 ${escapeHtml(s.confidence)}</span>` : ""}</li>`).join("")}</ul>` : ""}
  `;
}

// 비용 항목과 프로필에서 출처 URL을 중복 없이 모은다
function collectSources(plan, profile) {
  const seen = new Set();
  const sources = [];
  plan.costItems.forEach((item) => {
    if (item.source && item.source.startsWith("http") && !seen.has(item.source)) {
      seen.add(item.source);
      sources.push({ label: item.label, url: item.source, confidence: item.confidence || "" });
    }
  });
  if (plan.operating?.source && plan.operating.source.startsWith("http") && !seen.has(plan.operating.source)) {
    seen.add(plan.operating.source);
    sources.push({ label: `${plan.operating.cropName} 경영비 통계`, url: plan.operating.source, confidence: "" });
  }
  (profile?.sources || []).slice(0, 3).forEach((s) => {
    const url = s.url || "";
    if (url.startsWith("http") && !seen.has(url)) {
      seen.add(url);
      sources.push({ label: s.title || url, url, confidence: "" });
    }
  });
  return sources.slice(0, 8);
}
