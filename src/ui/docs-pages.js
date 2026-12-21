import { CATALOG, ESTIMATE_CONFIG, getSourceRecord } from '../data/catalog.js';
import { DECAY, getDecayRecord } from '../data/decay.js';
import { PROPERTIES, PROPERTIES_VERSION, getPropertySource } from '../data/properties.js';
import { publicUpdates } from '../data/public-updates.js';
import { formatDecayBranch, renderDecayDetails, renderDecaySourceMarks } from './decay-details.js';
import { escapeHTML as esc } from './source-panel.js';

const levelById = new Map(CATALOG.levels.records.map(level => [level.id, level]));
const lifetimeByLevel = new Map();
for (const transition of CATALOG.transitions.records) {
  const quantity=transition.quantities?.lifetime_ns;
  const excluded=quantity?.evidenceKind==='scaling-estimate'||quantity?.reviewStatus==='conflict-unresolved'||quantity?.conditions?.excludedFromValidatedPrediction===true||quantity?.conditions?.excludeFromValidated===true;
  if (quantity?.value!==null && !excluded && !lifetimeByLevel.has(transition.upperLevelId)) lifetimeByLevel.set(transition.upperLevelId,quantity);
}

const publicURL = value => {
  try { const url=new URL(value); return url.protocol==='https:'&&!url.username&&!url.password?url.href:null; }
  catch { return null; }
};

function formattedMeasurement(quantity, {scale=1, unit=quantity?.unit ?? '', approximate=quantity?.approximate===true}={}) {
  if (!quantity || !Number.isFinite(quantity.value)) return '—';
  const value=quantity.value/scale;
  const uncertainty=Number.isFinite(quantity.uncertainty)?quantity.uncertainty/scale:null;
  const prefix=approximate?'≈ ':'';
  if (uncertainty===null) return `${prefix}${Number(value.toPrecision(12))} ${unit}`;
  return `${prefix}${Number(value.toPrecision(12))} ± ${Number(uncertainty.toPrecision(4))} ${unit}`;
}

function lifetimeText(level) {
  if (level?.attributes.lifetime==='stable') return '稳定';
  const quantity=lifetimeByLevel.get(level?.id);
  if (!quantity) return '—';
  if (quantity.value>=1e9) return formattedMeasurement(quantity,{scale:1e9,unit:'s'});
  if (quantity.value>=1e6) return formattedMeasurement(quantity,{scale:1e6,unit:'ms'});
  if (quantity.value>=1e3) return formattedMeasurement(quantity,{scale:1e3,unit:'µs'});
  return formattedMeasurement(quantity);
}

function quantityEvidenceLabel(quantity) {
  if (!quantity) return '待核查';
  if (/theory/.test(quantity.conditions?.sourceEvidenceType ?? '')) return '理论';
  if (/compilation/.test(quantity.conditions?.sourceEvidenceType ?? '')) return '汇编';
  return /original-source-located/.test(quantity.reviewStatus)?'文献':'待核查';
}

function renderQuantitySource(quantity) {
  const source=getSourceRecord(quantity?.sourceId),href=publicURL(source?.url);
  return href?`<a class="docs-source-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(source.referenceNumber?`[${source.referenceNumber}]`:'来源')}</a>`:'';
}

function renderLifetimeMetadata(quantity, level) {
  if (level?.attributes.lifetime==='stable') return '<dl class="docs-facts docs-property-facts"><div><dt>采用值</dt><dd>稳定电子基态</dd></div><div><dt>量的定义</dt><dd>没有更低电子能级，自发衰变寿命与分支不适用。</dd></div></dl>';
  if (!quantity) return '<p class="docs-muted">本站没有采用的逐态寿命；历史标度估算已过滤。</p>';
  const conditions=quantity.conditions ?? {};
  const entries=[
    ['采用值',formattedMeasurement(quantity,quantity.value>=1e9?{scale:1e9,unit:'s'}:quantity.value>=1e6?{scale:1e6,unit:'ms'}:quantity.value>=1e3?{scale:1e3,unit:'µs'}:{})],
    ['量的定义',`${quantity.convention}${/not-F-resolved/.test(quantity.convention ?? '')?'（非 F 分辨）':''}`],
    ['证据',`${quantityEvidenceLabel(quantity)} · ${quantity.evidenceKind} · ${quantity.reviewStatus}`],
    ['适用条件',[
      conditions.isotope?`同位素 ¹⁷¹Yb`:null,
      conditions.sourceEvidenceType,
      Object.hasOwn(conditions,'temperature_K')&&conditions.temperature_K===null||Object.hasOwn(conditions,'temperatureK')&&conditions.temperatureK===null?'温度未指定':null,
      Object.hasOwn(conditions,'BBRTemperature_K')&&conditions.BBRTemperature_K===null||Object.hasOwn(conditions,'BBRTemperatureK')&&conditions.BBRTemperatureK===null?'BBR 温度未指定':null,
      conditions.stateBoundary,
      conditions.lifetimeCompilationInputsVerified
    ].filter(Boolean).join('；')],
    ['不确定度',quantity.uncertaintyNote],
    ['来源定位',quantity.sourceLocator]
  ];
  return `<dl class="docs-facts docs-property-facts">${entries.filter(([,value])=>value).map(([term,value])=>`<div><dt>${esc(term)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`;
}

/** Display-only table of canonical lifetimes and adopted decay records; no values are recomputed here. */
export function renderLifetimePage(host = document) {
  const rows=host.getElementById('lifetimeRows'),details=host.getElementById('lifetimeDetails');
  if (!rows) return;
  rows.innerHTML=CATALOG.levels.coreLevelIds.map(id=>{
    const level=levelById.get(id),record=getDecayRecord(id),quantity=lifetimeByLevel.get(id);
    const branches=record?.branches.length
      ? record.branches.map(branch=>`<span class="docs-branch">→ ${esc(branch.label)} <strong>${esc(formatDecayBranch(branch))}</strong></span>`).join('')
      : `<span class="docs-muted">${esc(record?.summary ?? '待核查')}</span>`;
    return `<tr data-level-id="${esc(id)}">
      <th scope="row"><a href="#lifetime-${esc(id)}">${esc(level.attributes.term)}</a></th>
      <td>${esc(level.attributes.config)}</td>
      <td class="mono">${esc(lifetimeText(level))}</td>
      <td>${branches}</td>
      <td><span class="docs-badge" data-status="${esc(level.attributes.lifetime==='stable'?'not-applicable':quantity?.reviewStatus ?? record?.status ?? 'pending')}">${esc(level.attributes.lifetime==='stable'?'不适用':quantityEvidenceLabel(quantity))}</span>${renderQuantitySource(quantity)}${renderDecaySourceMarks(record?.sourceIds)}</td>
    </tr>`;
  }).join('');
  details.innerHTML=CATALOG.levels.coreLevelIds.filter(getDecayRecord).map(id=>{
    const level=levelById.get(id),quantity=lifetimeByLevel.get(id);
    return `<article class="docs-detail" id="lifetime-${esc(id)}" tabindex="-1">
      <h3>${esc(level.attributes.config)} ${esc(level.attributes.term)}</h3>
      ${renderLifetimeMetadata(quantity,level)}
      ${renderDecayDetails(id)}
    </article>`;
  }).join('');
  host.getElementById('lifetimeRydbergNote').textContent=`里德堡态寿命：${ESTIMATE_CONFIG.lifetimeReference.note}。本站暂不给出逐态寿命。寿命取自 canonical quantity；衰变数据版本 ${DECAY.decayVersion}。`;
}

function propertySourceMarks(ids=[]) {
  return [...new Set(ids)].map(getPropertySource).filter(Boolean).map(source=>{
    const href=publicURL(source.url);
    return href?`<a class="docs-source-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(source.title)}</a>`:'';
  }).join('；');
}

function polarizabilityValue(quantity) {
  if (!Number.isFinite(quantity?.value)) return `<span class="docs-muted">${esc(quantity?.missingReason ?? '—')}</span>`;
  return `<span class="mono">${esc(formattedMeasurement(quantity))}</span>${quantity.uncertainty===null?'<small class="docs-value-note">误差未给出</small>':''}`;
}

export function renderPolarizabilityPage(host=document) {
  const staticRows=host.getElementById('staticPolarizabilityRows');
  const magicRows=host.getElementById('magicWavelengthRows');
  const details=host.getElementById('polarizabilityDetails');
  if(!staticRows||!magicRows||!details)return;
  staticRows.innerHTML=PROPERTIES.staticPolarizabilities.map(record=>`<tr data-property-id="${esc(record.id)}">
    <th scope="row"><a href="#property-${esc(record.id)}">${esc(record.stateLabel)}</a></th>
    <td>${polarizabilityValue(record.alpha0)}</td><td>${polarizabilityValue(record.alpha2)}</td>
    <td><span class="docs-badge" data-status="${esc(record.reviewStatus)}">理论参考</span></td>
  </tr>`).join('');
  magicRows.innerHTML=PROPERTIES.magicWavelengths.map(record=>`<tr data-property-id="${esc(record.id)}">
    <th scope="row"><a href="#property-${esc(record.id)}">${esc(record.transitionLabel)}</a></th>
    <td>${esc(record.specialType==='triple-magic'?'三重魔幻':record.specialType==='operational-magic'?'操作魔幻':'魔幻')}</td>
    <td class="mono">${esc(formattedMeasurement(record.wavelength))}</td>
    <td>${esc(record.state)}</td><td>${esc(record.polarizationAngle.label)}</td>
  </tr>`).join('');
  const records=[...PROPERTIES.staticPolarizabilities,...PROPERTIES.magicWavelengths];
  details.innerHTML=records.map(record=>{
    const values=record.alpha0
      ? `α₀ = ${formattedMeasurement(record.alpha0)}；α₂ = ${Number.isFinite(record.alpha2.value)?formattedMeasurement(record.alpha2):record.alpha2.missingReason}`
      : `λ = ${formattedMeasurement(record.wavelength)}；ν = ${formattedMeasurement(record.frequency)}；α₁S₀ = ${formattedMeasurement(record.alpha1S0)}`;
    return `<article class="docs-detail" id="property-${esc(record.id)}" tabindex="-1">
      <h3>${esc(record.stateLabel ?? `${record.transitionLabel} · ${record.specialType}`)}</h3>
      <dl class="docs-facts docs-property-facts">
        <div><dt>参考值</dt><dd>${esc(values)}</dd></div>
        <div><dt>适用条件</dt><dd>${esc(record.conditions.join('；'))}</dd></div>
        <div><dt>证据状态</dt><dd>${esc(`${record.evidenceKind} · ${record.reviewStatus}`)}</dd></div>
        <div><dt>使用边界</dt><dd>${esc(record.boundary)}</dd></div>
        <div><dt>来源</dt><dd>${propertySourceMarks(record.sourceIds)}<small>${esc(record.sourceLocator)}</small></dd></div>
      </dl>
    </article>`;
  }).join('');
  const missing=host.getElementById('polarizabilityMissing');
  if(missing)missing.innerHTML=PROPERTIES.missingQuantities.map(item=>`<li><strong>${esc(item.quantity)}</strong>：${esc(item.reason)}</li>`).join('');
}

export function renderInteractionPage(host=document) {
  const facts=host.getElementById('interactionFacts'),details=host.getElementById('interactionDetails');
  if(!facts)return;
  const anchor=PROPERTIES.interactionAnchors[0],legacy=ESTIMATE_CONFIG.c6Reference;
  const entries=[
    ['指定原子对',`¹⁷¹Yb ${anchor.pairState}`],
    ['文献锚点',`C₆/h ${formattedMeasurement(anchor.c6OverH)}；原文未给出 C₆ 数值不确定度。`],
    ['外场与几何',`B = ${formattedMeasurement(anchor.magneticField)}；θ = ${anchor.theta}；测量距离 ${anchor.distanceRange.min}–${anchor.distanceRange.max} ${anchor.distanceRange.unit}。`],
    ['证据',`${anchor.evidenceKind} · ${anchor.reviewStatus}`],
    ['使用边界',anchor.boundary],
    ['来源',anchor.sourceLocator]
  ];
  facts.innerHTML=entries.map(([term,value])=>`<div><dt>${esc(term)}</dt><dd>${esc(value)}</dd></div>`).join('');
  if(details)details.innerHTML=`<div class="docs-admonition docs-admonition-warning" role="note"><p class="docs-admonition-title">历史标度模型仍保持隔离</p><p>旧记录把 ${esc(legacy.value_GHz_um6)} GHz·µm⁶ 误映射为 n = ${esc(legacy.n)} 的 ¹⁷¹Yb 通用锚点；Fig. 6 中该 n = 57 曲线属于对比用 Rb。本站不生成 n¹¹ 外推或阻塞半径。</p></div><p class="docs-source-note">${propertySourceMarks(anchor.sourceIds)} · Properties ${esc(PROPERTIES_VERSION)}</p>`;
}

function writeUpdate(update) {
  const href = new URL(update.reference, 'https://github.com/seven-Jack/171YbDatabase/').href;
  return `<li><time datetime="${esc(update.publishedAt)}">${esc(update.publishedAt.slice(0, 10))}</time>
    <a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(update.area)} · ${esc(update.summary)}</a>
    ${update.detail ? `<p>${esc(update.detail)}</p>` : ''}</li>`;
}

export function renderDevelopmentPage(host = document) {
  const list = host.getElementById('developmentUpdateList');
  if (list) list.innerHTML = publicUpdates.map(writeUpdate).join('');
}

export function renderSidebarVersion(host = document, {softwareVersion, datasetVersion} = {}) {
  const target = host.getElementById('docsVersion');
  if (target) target.textContent = `v${softwareVersion} · 数据 ${datasetVersion}`;
}

export function initDocsPages(versions) {
  renderLifetimePage();
  renderPolarizabilityPage();
  renderInteractionPage();
  renderDevelopmentPage();
  renderSidebarVersion(document, versions);
}
