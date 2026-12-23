import {formatLifetime,signedScientific} from './format.js';
import {getRecordAdoption} from './record-adoption.js';
import {RYDBERG_SERIES_TRANSITIONS,getQuantity,getSourceRecord} from '../data/catalog.js';
import {rydbergFLabel,rydbergLevelRows} from '../data/rydberg-series.js';
import {createFieldView,createDipoleFieldViews,renderFieldSourceHTML,renderR2ProvenanceHTML,renderBatchRelationHTML,escapeHTML,formatFrequency} from './source-panel.js';
import {DIAGRAM_SUPPLEMENTAL_SOURCE_COUNT,renderDiagramProvenanceIndexHTML} from './diagram-references.js';
import {renderCompactTooltip} from './compact-tooltip.js';
import {getTransitionWavelength,wavelengthLabel} from './transition-wavelength.js';

export const CORE_SUMMARY_COLUMNS=Object.freeze(['id','label','wavelength_vac_nm','d_num','source']);
const NUMERIC_COLUMNS=new Set(['wavelength_vac_nm','frequency_THz','energy_eV','lifetime_ns','Gamma_per_s_num','oscillator_strength_f_num','d_num','n','Fp','nu','nstar','energy_cm','binding_cm','radius_um','lifetime_us','C6_ghz_um6','blockade_um','delta0','delta2']);
function numericValue(row,column) {
  const quantity=getQuantity(row.id,column);
  const value=quantity?quantity.value:row[column];
  if (value===null||value===undefined||typeof value==='boolean'||String(value).trim()==='') return null;
  const parsed=typeof value==='number'?value:Number(value);
  return Number.isFinite(parsed)?parsed:null;
}
export function sortTableRows(rows,{col=null,dir=null}={}) {
  if (!col||!dir) return [...rows];
  const sign=dir==='desc'?-1:1;
  return rows.map((row,index)=>({row,index})).sort((a,b)=>{
    if (NUMERIC_COLUMNS.has(col)) {
      const left=numericValue(a.row,col),right=numericValue(b.row,col);
      if (left===null&&right===null) return a.index-b.index;
      if (left===null) return 1;
      if (right===null) return -1;
      return (left-right)*sign||a.index-b.index;
    }
    return String(a.row[col]??'').localeCompare(String(b.row[col]??''),'zh-CN',{numeric:true})*sign||a.index-b.index;
  }).map(({row})=>row);
}

export function formatLinewidthDisplay(row) {
  const coefficient=getQuantity(row.id,'linewidth_frequency_coefficient_Hz');
  return {
    frequencyText:coefficient?.value!==null&&Number.isFinite(coefficient?.value)?formatFrequency(coefficient.value):'频率系数待核查',
    originalText:coefficient?.legacyText||row.linewidth_FWHM||'原记录缺失',
    decayText:Number.isFinite(row.Gamma_per_s_num)?`${row.Gamma_per_s_num} s⁻¹`:'缺失',
    reviewText:coefficient?.conditions?.sourceConflict?'按原文式(47)展示 Δν=Γ/2π；表内多写的 2π 作为来源冲突保留':'按当前页面线宽频率约定展示保存系数；该记录定义待核查'
  };
}

// A per-field summary keeps provenance attached to the quantity that owns it.
// Full source conditions remain in the table's existing source disclosures.
export function buildTableTooltipModel(row,column,tableId='core',title=null) {
  const field=createFieldView(row.id,column),quantity=getQuantity(row.id,column);
  if (!field) return {id:row.id||'',title:title||column,rows:[{label:'数值',value:String(row[column]??'未提供')}],footnote:'来源待补充'};
  if (column==='d_num'&&field.branch) {
    const rows=createDipoleFieldViews(row.id).map(dipole=>({label:dipole.branch,value:dipole.valueText,sourceIds:[dipole.sourceId]}));
    return {id:row.id,title:title||'F 级约化矩阵元',rows,footnote:`${field.convention} · ${field.kind}`};
  }
  let value=field.valueText;
  if (row.approximate&&['wavelength_vac_nm','frequency_THz','energy_eV','energy_cm'].includes(column)&&quantity?.value!==null) value='≈'+value;
  const rows=[{label:'数值',value,sourceIds:quantity?.sourceId?[quantity.sourceId]:[]}];
  if (field.convention&&column!=='linewidth_frequency_coefficient_Hz') rows.push({label:'约定',value:field.convention});
  rows.push({label:'依据',value:field.kind});
  let footnote=field.review;
  if (field.sourceConflict) footnote='频率推导 · 原表波长冲突';
  else if (column==='linewidth_frequency_coefficient_Hz'&&quantity?.conditions?.sourceConflict) footnote='Δν=Γ/2π · 原表 2π 标注冲突';
  else if (column==='lifetime_ns') footnote=quantity?.conditions?.sourceEvidenceType?'总辐射寿命 · 条件见来源':'定义待核查 · 寿命条件未注明';
  return {id:row.id||'',title:title||field.label,rows,footnote};
}

function sourceSummaryHTML(row) {
  const wave=createFieldView(row.id,'wavelength_vac_nm'),dipoles=createDipoleFieldViews(row.id);
  if (!wave&&!dipoles.length) return `<div class="src-text">${escapeHTML(row.source||'来源待补充')}</div>`;
  const adoption=getRecordAdoption(row.id,row.Fp);
  return `${adoption.batchId?`<span class="record-batch">${escapeHTML(adoption.batchId)}</span>`:''}<details class="table-source-details"><summary>${escapeHTML([wave?`λ：${wave.kind}`:'',dipoles.length?`d：${dipoles[0].kind}`:''].filter(Boolean).join('；'))}</summary><div class="source-grid">${[...dipoles,wave].filter(Boolean).map(renderFieldSourceHTML).join('')}</div>${adoption.relatedIds.length?renderBatchRelationHTML():''}</details>`;
}

const initialized=new WeakMap();
export function initDataTables({CORE_TRANSITIONS,RYDBERG_TRANSITIONS,RYDBERG_STATES,QUANTUM_DEFECTS,REFERENCES}, {showInfoTooltip,hideInfoTooltip,scheduleInfoTooltipHide}={}) {
  const tabs=document.getElementById('tableTabs');
  if (tabs&&initialized.has(tabs)) return initialized.get(tabs);
  const cleanups=[];
  const coreRenderListeners=new Set();
  const searchable=new Map([...CORE_TRANSITIONS,...RYDBERG_SERIES_TRANSITIONS].map(row=>[row.id,row]));
  const rydbergRows=RYDBERG_SERIES_TRANSITIONS.map(row=>({
    ...row,energy_cm:1e7/row.wavelength_vac_nm,excitation:'单光子',
    rab_freq:'需指定通道、功率与束腰',forbidden_reason:'奇偶性改变；具体通道由 F、mF 和偏振确定'
  }));
  let showHistoricalRydberg=false;
  let rydbergTableRendered=false;
  let coreLimit=Infinity;
  let coreFilterIds=null;
  const bind=(target,event,listener)=>{target.addEventListener(event,listener);cleanups.push(()=>target.removeEventListener(event,listener));};
  const sortStates={core:{col:null,dir:null},rydberg:{col:'n',dir:'asc'},states:{col:'n',dir:'asc'},'states-legacy':{col:null,dir:null},defects:{col:null,dir:null}};
  let fullCore=false;
  const coreCols=['id','label','wavelength_vac_nm','frequency_THz','energy_eV','lifetime_ns','Gamma_per_s_num','oscillator_strength_f_num','d_num','classification','multipole','forbidden_reason','use','source'];
  const rydCols=['id','label','n','wavelength_vac_nm','energy_cm','excitation','rab_freq','classification','multipole','forbidden_reason','source'];
  const stateCols=['n','Fp','nu','energy_cm','binding_cm','source'];
  const legacyStateCols=['series','n','nstar','energy_cm','binding_cm','radius_um','lifetime_us','C6_ghz_um6','blockade_um','source'];
  const defectCols=['series','term','delta0','delta2','range','note','source'];
  const definitions=[['core',CORE_TRANSITIONS,coreCols,false],['rydberg',rydbergRows,rydCols,true],['states',rydbergLevelRows,stateCols,true],['states-legacy',RYDBERG_STATES,legacyStateCols,true],['defects',QUANTUM_DEFECTS,defectCols,true]];

  function infoTip(model,content) {
    return `<button type="button" class="info-tip" aria-label="${escapeHTML(model.title)}，查看来源说明" data-tooltip="${escapeHTML(JSON.stringify(model))}">${content}</button>`;
  }
  function attachTableInfoTooltips(table) {
    table.querySelectorAll('tbody .info-tip').forEach(element=>{
      const html=renderCompactTooltip(JSON.parse(element.dataset.tooltip));
      element.addEventListener('mouseenter',()=>showInfoTooltip?.(element,html));
      element.addEventListener('mouseleave',()=>scheduleInfoTooltipHide?scheduleInfoTooltipHide():hideInfoTooltip?.());
      element.addEventListener('focus',()=>showInfoTooltip?.(element,html));
      element.addEventListener('blur',()=>scheduleInfoTooltipHide?scheduleInfoTooltipHide():hideInfoTooltip?.());
      element.addEventListener('click',()=>showInfoTooltip?.(element,html));
    });
  }
  function formatCell(row,column,tableId) {
    const source=row.source||'详见来源与条件';
    const field=createFieldView(row.id,column);
    const cellTip=(title,content,quantityColumn=column)=>infoTip(buildTableTooltipModel(row,quantityColumn,tableId,title),content);
    if (column==='classification' && (row.id==='R2'||(tableId==='rydberg' && (row.Fp!==undefined || row.classification==='强') && row.multipole==='E1'))) {
      return '<span class="badge badge-ungraded">E1 允许 · 耦合未分级</span>';
    }
    if (tableId==='core') {
      if (row.n !== undefined && NUMERIC_COLUMNS.has(column) && !field) return '未提供';
      switch(column) {
        case 'id': {
          const adoption=getRecordAdoption(row.id,row.Fp);
          return `<span class="mono">${escapeHTML(row.id)}</span><span class="record-status" data-adoption="${adoption.status}">${adoption.label}</span>`;
        }
        case 'label':return `<div class="trans-label">${escapeHTML(row.label)}</div><div class="trans-pair">${escapeHTML(row.lower)} → ${escapeHTML(row.upper)}</div>`;
        case 'wavelength_vac_nm': {
          const wavelength=getTransitionWavelength(row.id);
          const label=wavelengthLabel(wavelength);
          const value=Number.isFinite(wavelength.value)
            ? row.approximate?'≈'+wavelength.value.toFixed(2):wavelength.value.toFixed(wavelength.sourceConflict?8:4)
            : '待补充';
          return `<div class="wl-cell"><span class="wl-dot" style="background:${escapeHTML(row.color)}"></span>${cellTip(label,escapeHTML(value))}</div>
            <div class="wl-sub" data-wavelength-reference="${escapeHTML(wavelength.reference)}">${escapeHTML(label)}${wavelength.sourceConflict?' · 频率推导，原表有冲突':''}</div>
            <div class="wl-sub">空气：${Number.isFinite(row.wavelength_air_nm)?row.wavelength_air_nm.toFixed(4):'待补充'} nm</div>`;
        }
        case 'frequency_THz':return cellTip('跃迁频率 ν',`<span class="mono">${row.frequency_THz.toFixed(5)} THz</span>`);
        case 'energy_eV':return cellTip('能量差 ΔE',`<span class="mono">${row.energy_eV.toFixed(4)} eV</span>`);
        case 'lifetime_ns':return cellTip('寿命 τ',`<span class="mono">${escapeHTML(formatLifetime(row.lifetime_ns))}</span>`);
        case 'Gamma_per_s_num': {
          const linewidth=formatLinewidthDisplay(row);
          return `<div class="mono">${cellTip('线宽频率系数',escapeHTML(linewidth.frequencyText),'linewidth_frequency_coefficient_Hz')}</div><details class="linewidth-original"><summary>Γ 与原记录</summary><p>衰减率 Γ = ${escapeHTML(linewidth.decayText)}</p><p>原记录：${escapeHTML(linewidth.originalText)}</p><p>${escapeHTML(linewidth.reviewText)}</p></details>`;
        }
        case 'oscillator_strength_f_num':return cellTip('振子强度 f',`<span class="mono">${getQuantity(row.id,column)?.value===null?'缺失':escapeHTML(row.oscillator_strength_f)}</span>`);
        case 'd_num': {
          const value=field?.branch
            ? createDipoleFieldViews(row.id).map(dipole=>escapeHTML(`${dipole.branch} · ${dipole.valueText}`)).join('<br>')
            : getQuantity(row.id,'d_num')?.value===null?'缺少适用 E1 数据':escapeHTML(row.d_reduced_ea0)+' ea₀';
          return `<div>${cellTip('约化矩阵元 d',`<span class="mono">${value}</span>`)}</div><div class="wl-sub">${escapeHTML(field?.convention||'约定待核查')}</div>`;
        }
        case 'classification':return `<span class="badge badge-${row.classification==='强'?'strong':row.classification==='弱'?'weak':row.classification?.startsWith('禁戒')?'forbidden':'ungraded'}">${escapeHTML(row.classification)}</span>`;
        case 'multipole':return `<span class="badge badge-${row.multipole.includes('M2')?'m2':'e1'}">${escapeHTML(row.multipole)}</span>`;
        case 'forbidden_reason':return `<div class="reason-text">${escapeHTML(row.forbidden_reason)}</div><div class="wl-sub">${escapeHTML(row.selection_check)}</div>`;
        case 'use':return `<div class="use-text">${escapeHTML(row.use)}</div>`;
        case 'source':return sourceSummaryHTML(row);
      }
    }
    if (column==='id') return `<span class="mono">${escapeHTML(row.id)}</span>`;
    if (tableId==='rydberg') {
      const isBranch=row.Fp!==undefined;
      if (column==='source') return isBranch
        ? `<span class="record-status" data-adoption="current">R017 零场计算</span>${sourceSummaryHTML(row)}`
        : `<div class="src-text"><span class="record-status" data-adoption="historical">历史对照</span><br>${escapeHTML(source)}</div>`;
      if (isBranch && column==='wavelength_vac_nm') return cellTip('真空波长',`<span class="mono">${row.wavelength_vac_nm.toFixed(6)} nm</span>`);
      if (isBranch && column==='energy_cm') return `<span class="mono">${row.energy_cm.toFixed(6)} cm⁻¹</span>`;
      if (isBranch && column==='rab_freq') return `${cellTip('F 级约化矩阵元',`<span class="mono">${signedScientific(row.d_num,5)} ea₀</span>`,'d_num')}<div class="wl-sub">${row.rab_freq}</div>`;
    }
    if (column==='source') return `<div class="src-text">${escapeHTML(source)}</div>`;
    if (tableId==='states') {
      if (column==='Fp') return rydbergFLabel(row.Fp);
      if (column==='nu') return `<span class="mono">${row.nu.toFixed(8)}</span>`;
      if (column==='energy_cm'||column==='binding_cm') return `<span class="mono">${row[column].toFixed(6)}</span>`;
    }
    if (tableId==='states-legacy'&&['lifetime_us','C6_ghz_um6','blockade_um'].includes(column)) return '<span class="mono" title="历史标度锚点缺乏适用态证据；数值归档于 data/literature，不作为预测展示">—</span>';
    if (column==='label') return `<div class="trans-label">${escapeHTML(row.label)}</div><div class="trans-pair">${escapeHTML(row.lower)} → ${escapeHTML(row.upper_full||row.upper)}</div>`;
    if (column==='wavelength_vac_nm') return `<div class="wl-cell"><span class="wl-dot" style="background:${escapeHTML(row.color)}"></span>${escapeHTML(row.wavelength_vac_nm)} nm</div>`;
    if (column==='forbidden_reason'||column==='note') return `<div class="reason-text">${escapeHTML(row[column]||'未提供')}</div>`;
    const units={energy_cm:'cm⁻¹',radius_um:'µm',lifetime_us:'µs',blockade_um:'µm'};
    return `<span class="${NUMERIC_COLUMNS.has(column)?'mono':''}">${escapeHTML(row[column]??'未提供')}${units[column]?' '+units[column]:''}</span>`;
  }

  function applyColumnVisibility(table,columns,tableId) {
    const summary=tableId==='core'&&!fullCore;
    table.dataset.columnMode=summary?'summary':'full';
    table.querySelectorAll(':scope > thead > tr,:scope > tbody > tr').forEach(row=>Array.from(row.children).forEach((cell,index)=>{cell.hidden=summary&&!CORE_SUMMARY_COLUMNS.includes(columns[index]);}));
  }
  function renderTable(tableId,data,columns,isRyd) {
    const table=document.querySelector(`table[data-table="${tableId}"]`);
    if (!table) return;
    const tbody=table.querySelector('tbody');
    const visible=tableId==='core'&&coreFilterIds!==null?[...coreFilterIds].map(id=>searchable.get(id)).filter(Boolean):data;
    const sorted=sortTableRows(visible,sortStates[tableId]);
    if (tableId==='rydberg'&&showHistoricalRydberg) sorted.push(...sortTableRows(RYDBERG_TRANSITIONS,sortStates[tableId]));
    tbody.innerHTML=sorted.slice(0,tableId==='core'?coreLimit:Infinity).map(row=>{const rowId=row.id||(tableId==='defects'?`defect-${QUANTUM_DEFECTS.indexOf(row)}`:'');return `<tr${isRyd?' class="ryd-row"':''} data-row-id="${escapeHTML(rowId)}">${columns.map(column=>`<td data-column="${column}">${formatCell(row,column,tableId)}</td>`).join('')}</tr>`;}).join('');
    table.querySelectorAll('th[data-sort]').forEach(header=>{
      const active=sortStates[tableId].col===header.dataset.sort;
      header.classList.toggle('sort-asc',active&&sortStates[tableId].dir==='asc');header.classList.toggle('sort-desc',active&&sortStates[tableId].dir==='desc');
      header.setAttribute('aria-sort',active?(sortStates[tableId].dir==='asc'?'ascending':'descending'):'none');
      const button=header.querySelector('button');
      if (button) button.setAttribute('aria-label',`按${button.textContent}排序${active?'，当前'+(sortStates[tableId].dir==='asc'?'升序':'降序'):''}`);
    });
    applyColumnVisibility(table,columns,tableId);attachTableInfoTooltips(table);
    if(tableId==='core')for(const listener of coreRenderListeners)listener(table);
  }

  definitions.forEach(([tableId,data,columns,isRyd])=>{
    const table=document.querySelector(`table[data-table="${tableId}"]`);if (!table) return;
    const headers=Array.from(table.querySelectorAll('thead th'));
    if (tableId==='rydberg') {
      headers[6].textContent='F 级约化矩阵元 / Rabi 条件';
      delete headers[6].dataset.sort;
      headers[7].textContent='允许性 / 耦合';
      table.id ||= 'rydberg-data-table';
      const controls=document.createElement('div');controls.className='table-controls';
      const button=document.createElement('button');button.type='button';button.className='table-columns-toggle';
      button.textContent=`显示历史对照（${RYDBERG_TRANSITIONS.length} 条）`;
      button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',table.id);
      const scroll=table.closest('.table-scroll');
      let currentScrollTop=0;
      bind(button,'click',()=>{
        showHistoricalRydberg=!showHistoricalRydberg;
        if (showHistoricalRydberg) currentScrollTop=scroll.scrollTop;
        button.setAttribute('aria-expanded',String(showHistoricalRydberg));
        button.textContent=showHistoricalRydberg?'收起历史对照':`显示历史对照（${RYDBERG_TRANSITIONS.length} 条）`;
        renderTable(tableId,data,columns,isRyd);
        const firstHistoricalRow=table.tBodies[0].rows[rydbergRows.length];
        if (firstHistoricalRow) scroll.scrollTop+=firstHistoricalRow.getBoundingClientRect().top-scroll.getBoundingClientRect().top;
        else scroll.scrollTop=currentScrollTop;
      });
      controls.append(button);table.closest('.table-wrap').prepend(controls);
      cleanups.push(()=>controls.remove());
    }
    if (tableId==='core') {
      headers[9].textContent='原记录分级';
      headers[2].textContent='真空波长 λ / nm';headers[6].textContent='线宽频率系数';headers[8].textContent='矩阵元 / 约定';headers[13].textContent='来源与条件';
      table.id ||= 'core-data-table';
      const tools=document.createElement('div');tools.className='table-controls';
      const button=document.createElement('button');button.type='button';button.className='table-columns-toggle';button.textContent='显示全部字段';button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',table.id);
      bind(button,'click',()=>{fullCore=!fullCore;button.textContent=fullCore?'仅显示主要字段':'显示全部字段';button.setAttribute('aria-expanded',String(fullCore));applyColumnVisibility(table,columns,'core');});
      tools.append(button);table.closest('.table-wrap').prepend(tools);
      cleanups.push(()=>tools.remove());
    }
    headers.forEach((header,index)=>{
      header.scope='col';header.dataset.column=columns[index];
      if (!header.dataset.sort) return;
      const button=document.createElement('button');button.type='button';button.className='table-sort-button';button.textContent=header.textContent;header.replaceChildren(button);
      bind(button,'click',()=>{const previous=sortStates[tableId];sortStates[tableId]={col:header.dataset.sort,dir:previous.col===header.dataset.sort&&previous.dir==='asc'?'desc':'asc'};renderTable(tableId,data,columns,isRyd);});
    });
    if (tableId!=='rydberg') renderTable(tableId,data,columns,isRyd);
  });

  const tabButtons=Array.from(document.querySelectorAll('#tableTabs .tab-btn'));
  if (tabs) {tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','数据类别');}
  function selectTab(button) {
    tabButtons.forEach(tab=>{const active=tab===button;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));const panel=document.getElementById('tab-'+tab.dataset.tab);if(panel){panel.classList.toggle('active',active);panel.hidden=!active;}});
    if (button.dataset.tab==='rydberg'&&!rydbergTableRendered) {
      renderTable('rydberg',rydbergRows,rydCols,true);
      rydbergTableRendered=true;
    }
  }
  tabButtons.forEach((button,index)=>{
    button.id ||= `data-tab-${button.dataset.tab}`;button.type='button';button.setAttribute('role','tab');button.setAttribute('aria-controls','tab-'+button.dataset.tab);button.setAttribute('aria-selected',String(button.classList.contains('active')));
    const panel=document.getElementById('tab-'+button.dataset.tab);if(panel){panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',button.id);panel.hidden=!button.classList.contains('active');}
    bind(button,'click',()=>selectTab(button));
    bind(button,'keydown',event=>{let target;if(event.key==='ArrowRight')target=(index+1)%tabButtons.length;else if(event.key==='ArrowLeft')target=(index+tabButtons.length-1)%tabButtons.length;else if(event.key==='Home')target=0;else if(event.key==='End')target=tabButtons.length-1;else return;event.preventDefault();tabButtons[target].focus();selectTab(tabButtons[target]);});
  });
  // Page-level shortcuts and the global search announce the table they need.
  bind(document,'docs-database-tab',event=>{
    const button=tabButtons.find(tab=>tab.dataset.tab===event.detail?.tab);
    if(button&&button.getAttribute('aria-selected')!=='true')button.click();
  });
  const counts={core:CORE_TRANSITIONS.length,rydberg:rydbergRows.length,states:rydbergLevelRows.length,defects:QUANTUM_DEFECTS.length};
  tabButtons.forEach(button=>{const count=button.querySelector('.count');if(count)count.textContent=counts[button.dataset.tab];});
  const metaCore=document.getElementById('metaCoreCount');if(metaCore)metaCore.textContent=`${counts.core} 条`;
  const list=document.getElementById('refList');
  if (list) list.innerHTML=REFERENCES.map(reference=>{
    const sourceId=reference.id||'ref-'+String(reference.num).padStart(2,'0');
    const source=getSourceRecord(sourceId);
    const url=source?.url&&/^https:\/\//.test(source.url)?source.url:null;
    return `<div class="ref-item" id="diagram-source-${escapeHTML(sourceId)}" role="listitem"><div class="ref-num">[${reference.num}]</div><div class="ref-text"><strong class="ref-author">${escapeHTML(reference.title)}</strong>${sourceId==='ref-17'?`<span class="record-status" data-adoption="historical">${getRecordAdoption(sourceId).label} · 旧 J 约化矩阵元</span>`:''}<p class="ref-title">${escapeHTML(reference.detail)}</p>${sourceId==='ref-17'?renderR2ProvenanceHTML(true):''}<div class="ref-meta"><span class="ref-doi">${escapeHTML(reference.doi)}</span>${url?`<a class="ref-original" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="参考文献 ${reference.num}：${escapeHTML(reference.title)}，打开原文">原文链接 <span aria-hidden="true">↗</span></a>`:''}</div></div></div>`;
  }).join('');
  if (list) {
    list.parentElement.querySelector(':scope > .diagram-provenance-index')?.remove();
    list.insertAdjacentHTML('afterend',renderDiagramProvenanceIndexHTML());
    // Source fragments can live inside both the bibliography and its data index.
    const revealSource=hash=>{
      if (!hash?.startsWith('#diagram-source-') && hash !== '#reference-r2-audit') return;
      const target=document.getElementById(hash.slice(1));
      if (!target) return;
      for (let panel=target.closest('details'); panel; panel=panel.parentElement?.closest('details')) panel.open=true;
      if (hash==='#diagram-source-ref-17') target.querySelector('#reference-r2-audit').open=true;
      target.tabIndex=-1;
      return target;
    };
    bind(document,'click',event=>{
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      revealSource(event.target.closest?.('a[href^="#"]')?.getAttribute('href'));
    });
    function locateSource() {
      const target=revealSource(window.location.hash);
      if (!target) return;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start',behavior:'instant'});
    }
    bind(window,'hashchange',locateSource);
    // The initial fragment may have been resolved before these entries existed.
    if (revealSource(window.location.hash)) requestAnimationFrame(locateSource);
  }
  const referenceCount=document.getElementById('referenceCount');
  if(referenceCount) referenceCount.textContent=`${REFERENCES.length} 项文献 · ${DIAGRAM_SUPPLEMENTAL_SOURCE_COUNT} 项数据记录`;
  const api=Object.freeze({
    setCoreFilter(ids=null,limit=Infinity){coreLimit=limit;coreFilterIds=ids===null?null:new Set(ids);renderTable('core',CORE_TRANSITIONS,coreCols,false);},
    onCoreRender(listener){
      coreRenderListeners.add(listener);
      const table=document.querySelector('table[data-table="core"]');
      if(table)listener(table);
      return()=>coreRenderListeners.delete(listener);
    },
    destroy(){coreRenderListeners.clear();cleanups.forEach(cleanup=>cleanup());if(tabs)initialized.delete(tabs);}
  });
  if(tabs)initialized.set(tabs,api);
  return api;
}
