import { test, expect } from '@playwright/test';
import {goIndexPage, sidebarLink, openPolarizationDiagram} from './docs-sidebar.js';

const transitionIds = ['T1','T2','T3','T4','T5','T6','T7','NS-65-F32'];
const lineFor = (page,id) => page.locator(`#levelDiagram .transition-line[data-id="${id}"]`);
const problems = new WeakMap();

async function choose(page,id) {
  if (await page.locator('.docs-page[data-page="levels"]').isHidden()) {
    await sidebarLink(page,'[data-page-link="levels"]').click();
    await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  }
  const line=lineFor(page,id),label=line.locator('text').first();
  await label.scrollIntoViewIfNeeded();
  const groupBox=await line.boundingBox(),labelBox=await label.boundingBox();
  if(!groupBox||!labelBox)throw new Error(`Transition ${id} has no visible wavelength label`);
  await line.click({position:{x:labelBox.x+labelBox.width/2-groupBox.x,y:labelBox.y+labelBox.height/2-groupBox.y}});
  await expect(line).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#atlasSelectionDetails')).toContainText(id);
  await openPolarizationDiagram(page);
}

test.beforeEach(async ({page})=>{
  const errors=[];
  problems.set(page,errors);
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
    if(response.status()>=400&&/\.(?:js|json|css|csv)(?:\?|$)/.test(response.url()))errors.push(`${response.status()} ${response.url()}`);
  });
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready','true');
  await expect(page.locator('#levelDiagram .transition-line')).toHaveCount(8);
});

test.afterEach(async ({page})=>{
  expect(problems.get(page),'No script errors or missing production resources').toEqual([]);
});

test('the diagram is the only primary transition selector, with no obsolete catalog controls',async ({page})=>{
  await expect(page.locator('#transitionPicker,#transitionComparison,#explorerToolbar')).toHaveCount(0);
  await expect(page.locator('[data-select-transition],[data-compare-transition],.explorer-card')).toHaveCount(0);
  await expect(page.locator('#levelDiagram')).toHaveAttribute('role','group');
  expect(await page.locator('#levelDiagram .transition-line').evaluateAll(lines=>lines.map(line=>line.dataset.id))).toEqual(transitionIds);
  for(const id of transitionIds){
    const line=lineFor(page,id);
    await expect(line).toHaveAttribute('role','button');
    await expect(line).toHaveAttribute('tabindex','0');
    await expect(line).toHaveAccessibleName(new RegExp(id));
  }
});

test('each visible transition selects the same object and opens the shared polarization workspace',async ({page})=>{
  for(const id of transitionIds){
    await choose(page,id);
    await expect(page.getByTestId('current-context').locator('strong')).toContainText(`${id} ·`);
    await expect(page.locator('[data-workflow-object="channels"]')).toContainText(`${id} ·`);
    await expect(page.locator('[data-workflow-object="result"]')).toContainText(`${id} ·`);
    await expect(page.locator('#levelDiagram .transition-line[aria-pressed="true"]')).toHaveCount(1);
  }
});

test('effective F, unsupported M2 and calculated Rydberg evidence remain distinct after direct selection',async ({page})=>{
  await choose(page,'T3');
  await expect(page.locator('#sourcePanel [data-source-field="d_num"]')).toContainText('有效 F 级约化量');
  await expect(page.locator('#hfCGTableBody tr')).toHaveCount(4);

  await choose(page,'T4');
  await expect(page.getByTestId('current-context')).toHaveAttribute('data-status','unsupported');
  await expect(page.locator('#sourcePanel [data-source-field="d_num"]')).toContainText('缺少适用');
  await expect(page.locator('#hfCGTableBody')).toContainText('尚未收录按 F 分辨的超精细诱导 E1 矩阵元');
  await expect(page.locator('#hfTransLines')).toContainText('M2 激发不适用当前单光子 E1 模型');
  await expect(page.locator('#rabiResult strong')).toHaveText('—');

  await goIndexPage(page);
  await page.locator('[data-data-open="R2"]').click();
  await expect(page.locator('#sourcePanel [data-source-field="d_num"]')).toContainText('本工作计算');
  await expect(page.locator('#sourcePanel [data-source-field="wavelength_vac_nm"]')).toContainText('标度估算');
  await expect(page.locator('#hfCGTableBody tr')).toHaveCount(10);
  await expect.poll(async()=>Number(await page.locator('#rpCalcR').inputValue())).toBeGreaterThan(0);
  await expect(page.locator('#ryd65BranchRows tr')).toHaveCount(2);
  await expect(page.locator('#ryd65BranchRows')).toContainText('60.1761270465');
  await expect(page.locator('#ryd65BranchRows')).toContainText('60.5610730290');
  const electronic=page.locator('#ryd65ElectronicDipole');
  await expect(electronic).toBeVisible();
  await expect(electronic).toContainText('D_J = (√3/2) D_F = −0.00302354730001 ea₀');
  await expect(electronic).toContainText('|D_J| = 0.00302354730001 ea₀');
  const tableRegion=page.getByRole('region',{name:'65S 矩阵元表'});
  expect(await tableRegion.evaluate(region=>{
    if (region.scrollWidth<=region.clientWidth) return true;
    region.scrollLeft=region.scrollWidth;
    return region.scrollLeft>0;
  })).toBe(true);
  for (const [key, signed, magnitude] of [
    ['0.5|0.5|0.5|-0.5|-1', '+1.250435e-3', '0.00125043'],
    ['0.5|0.5|1.5|1.5|1', '−1.745646e-3', '0.00174565'],
  ]) {
    const row=page.locator(`#hfCGTableBody tr[data-key="${key}"]`);
    await expect(row).toContainText(signed);
    await row.getByRole('button').click();
    await expect(page.locator('#rabiResult small').first()).toContainText(`d_eff=${magnitude} ea₀`);
  }
});

test('zero power is a valid zero result after a diagram jump',async ({page})=>{
  await choose(page,'T2');
  await page.locator('#rpCalcP').fill('0');
  await expect(page.getByTestId('input-error')).toBeHidden();
  await expect.poll(async()=>Number(await page.locator('#rpCalcR').inputValue())).toBe(0);
  await expect(page.locator('#rabiResult strong')).toHaveText('0 Hz');
});

test('shared-level relations still synchronize the object, channels and selected diagram line',async ({page})=>{
  await choose(page,'T3');
  const knowledge=page.locator('#transitionKnowledge');
  await expect(knowledge.locator('.knowledge-header h3')).toContainText('T3');
  const relatedR2=knowledge.locator('[data-knowledge-transition="R2"]');
  await expect(relatedR2).toBeHidden();
  await knowledge.locator('.knowledge-more > summary').click();
  await expect(relatedR2).toContainText('³P₀');
  await relatedR2.click();
  await expect(page.getByTestId('current-context').locator('strong')).toContainText('R2 ·');
  await expect(page.locator('#hfCGTableBody tr')).toHaveCount(10);
  await expect(page.locator('[data-workflow-object="channels"]')).toContainText('R2 ·');
  await expect(page.locator('[data-workflow-object="result"]')).toContainText('R2 ·');
  await expect(knowledge.locator('.knowledge-header h3')).toContainText('R2');
  await expect(lineFor(page,'NS-65-F12')).toHaveAttribute('aria-pressed','true');
});

test('one sidebar highlights the current page and the current section on it',async ({page})=>{
  const navigation=page.locator('#docsSidebar');
  const pages=navigation.locator('[data-page-link]');
  await expect(pages).toHaveText(['原子图谱','原子数据库','计算工具','原子物理 Wiki','方法与文献','关于项目']);
  await expect(navigation.locator('[data-page-link="levels"]')).toHaveAttribute('aria-current','page');
  await expect(navigation.locator('[data-page-link][aria-current]')).toHaveCount(1);
  const levelSections=navigation.locator('[data-menu-page="levels"] a[data-section-link]');
  await expect(levelSections).toHaveText(['能级图','超精细结构','里德堡光谱']);
  await expect(navigation.locator('[data-menu-page="levels"] a[href="#secCalc"], [data-menu-page="levels"] a[href="#secRabi"]')).toHaveCount(0);
  await expect(levelSections.nth(0)).toHaveAttribute('aria-current','location');
  await choose(page,'T2');
  const toolSections=navigation.locator('[data-menu-page="tools"] a[data-section-link]');
  await expect(page.locator('[data-page-link="tools"]')).toHaveAttribute('aria-current','page');
  await expect(toolSections.nth(1)).toHaveAttribute('aria-current','location');
  await expect(navigation.locator('a[data-section-link][aria-current]')).toHaveCount(1);
  await sidebarLink(page,'[data-menu-page="tools"] a[href="#secRabi"]').click();
  await expect(toolSections.nth(2)).toHaveAttribute('aria-current','location');
  await expect(navigation.locator('a[data-section-link][aria-current]')).toHaveCount(1);
});

test('each sidebar page shows alone with breadcrumbs, pager and working back navigation',async ({page})=>{
  const titles={
    properties:['原子数据库','原子数据库'],
    tools:['计算工具','计算工具'],
    wiki:['原子物理 Wiki','原子物理 Wiki'],
    reference:['方法与文献','方法与文献'],
    about:['关于项目','关于项目'],
  };
  for (const [id,[label,title]] of Object.entries(titles)) {
    await sidebarLink(page,`[data-page-link="${id}"]`).click();
    const current=page.locator(`.docs-page[data-page="${id}"]`);
    await expect(current).toBeVisible();
    await expect(current.locator('.section-title').first()).toHaveText(title);
    await expect(page.locator('.docs-page:visible')).toHaveCount(1);
    await expect(page.locator('#secLevel')).toBeHidden();
    await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText(label);
  }
  await expect(page.locator('#docsPager a')).toHaveCount(1);
  await expect(page.locator('#docsPager a[rel="prev"]')).toContainText('方法与文献');
  await page.locator('#docsPager a[rel="prev"]').click();
  await expect(page.locator('#pageDevelopment')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#pageAboutPage')).toBeVisible();
  await expect(page.locator('#updateDiary')).toBeVisible();
  await expect(page.locator('#developmentUpdateList > li').first()).toContainText('2026-12-04');
  await expect(page.locator('#developmentUpdateList > li')).toHaveCount(16);
});

test('physical properties keep values, evidence and applicability boundaries together',async ({page})=>{
  await sidebarLink(page,'[data-page-link="properties"]').click();

  const lifetime=page.locator('#lifetimeRows');
  await expect(lifetime.locator('tr')).toHaveCount(8);
  await expect(lifetime.locator('tr[data-level-id="yb171-6s6p-1p1"]')).toContainText('5.464 ± 0.011 ns');
  await expect(lifetime.locator('tr[data-level-id="yb171-6s6p-3p0"]')).toContainText('21 ± 1.8 s');
  await expect(lifetime.locator('tr[data-level-id="yb171-6s6p-3p2"]')).toContainText('8.9 s');
  await expect(lifetime.locator('tr[data-level-id="yb171-6s6p-3p2"]')).toContainText('理论');
  await expect(lifetime.locator('tr[data-level-id="yb171-6s65s-3s1-triplet-connected"]')).toContainText('—');
  await expect(lifetime.locator('tr[data-level-id="yb171-6s65s-3s1-triplet-connected"]')).toContainText('待核查');
  await expect(page.locator('#lifetime-yb171-6s6p-3p2')).toContainText('非 F 分辨');
  await expect(page.locator('#lifetime-yb171-6s65s-3s1-triplet-connected')).toContainText('历史标度估算已过滤');

  await expect(page.locator('#staticPolarizabilityRows tr')).toHaveCount(7);
  await expect(page.locator('#staticPolarizabilityRows tr[data-property-id="static-6s6p-3p1"]')).toContainText('278 ± 15 a.u.');
  await expect(page.locator('#staticPolarizabilityRows tr[data-property-id="static-6s6p-3p1"]')).toContainText('24.3 ± 1.5 a.u.');
  await expect(page.locator('#staticPolarizabilityRows tr[data-property-id="static-6s2-1s0"]')).toContainText('J = 0，张量项不适用');
  await expect(page.locator('#property-static-6s7s-3s1')).toContainText('不得将此值外推到 65S');

  await expect(page.locator('#magicWavelengthRows tr')).toHaveCount(4);
  await expect(page.locator('#magicWavelengthRows tr[data-property-id="triple-magic-759"]')).toContainText('759.3560633 ± 0.0000031 nm');
  await expect(page.locator('#magicWavelengthRows tr[data-property-id="triple-magic-759"]')).toContainText('F=3/2, mF=−1/2');
  await expect(page.locator('#property-triple-magic-759')).toContainText('188 a.u. 是 ¹S₀ 模型值');
  await expect(page.locator('#property-operational-magic-1036')).toContainText('残余宽带激光成分敏感');

  await expect(page.locator('#interactionFacts')).toContainText('ν=54.28');
  await expect(page.locator('#interactionFacts')).toContainText('≈ 34 GHz·µm⁶');
  await expect(page.locator('#interactionFacts')).toContainText('B = 4.88 ± 0.06 G');
  await expect(page.locator('#interactionFacts')).toContainText('θ = π/2');
  await expect(page.locator('#interactionDetails')).toContainText('n¹¹ 外推或阻塞半径');
  await expect(page.locator('#interactionDetails')).toContainText('n = 57 曲线属于对比用 Rb');
});

test('property tables remain contained and scrollable on narrow screens',async ({page})=>{
  await sidebarLink(page,'[data-page-link="properties"]').click();
  for(const id of ['lifetimeTable','staticPolarizabilityTable','magicWavelengthTable']){
    const region=page.locator(`#${id}`).locator('..');
    expect(await region.evaluate(element=>{
      if(element.scrollWidth<=element.clientWidth)return true;
      element.scrollLeft=element.scrollWidth;
      return element.scrollLeft>0;
    }),`${id} should fit or scroll within its wrapper`).toBe(true);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth)).toBe(true);
});

test('page frame uses the DIRAC palette while preserving the current layout',async ({page})=>{
  await page.emulateMedia({colorScheme:'light'});
  const rgb=hex=>`rgb(${[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(', ')})`;
  await expect(page.locator('body')).toHaveCSS('background-color',rgb('#edf0f2'));
  await expect(page.locator('body')).toHaveCSS('color',rgb('#404040'));
  await expect(page.locator('.docs-breadcrumbs')).toHaveCSS('border-bottom-color',rgb('#e1e4e5'));
  await expect(page.locator('.docs-breadcrumbs a').first()).toHaveCSS('color',rgb('#2472a4'));
  const sidebar=page.locator('#docsSidebar');
  const mobile=await page.locator('#docsMenuToggle').isVisible();
  await expect(sidebar).toHaveCSS('width',mobile?'320px':'286px');
  await expect(sidebar).toHaveCSS('background-color',rgb('#343131'));
  await expect(page.locator('#docsContent .container')).toHaveCSS('background-color',rgb('#fcfcfc'));
  await expect(sidebar.locator('.docs-sidebar-head')).toHaveCSS('background-color',rgb('#2472a4'));
  await expect(page.locator('#docsSearch')).toHaveCSS('border-radius','10px');
  await expect(sidebar.locator('[data-menu-page="properties"] .docs-menu-row > a')).toHaveCSS('color',rgb('#d9d9d9'));
  await expect(sidebar.locator('[data-menu-page="levels"]')).toHaveCSS('background-color','rgba(0, 0, 0, 0)');
  await expect(sidebar.locator('[data-menu-page="levels"] .docs-menu-row > a')).toHaveCSS('background-color',rgb('#fcfcfc'));
  await expect(sidebar.locator('[data-menu-page="levels"] a[aria-current="location"]')).toHaveCSS('background-color',rgb('#c9c9c9'));
  await expect(page.locator('.original-diagram-wrap')).toHaveCSS('color-scheme','light');
  await expect(page.locator('.original-diagram-wrap')).toHaveCSS('background-color',rgb('#f6f8fa'));
  await expect(page.locator('#atlasViewport')).toHaveCSS('background-color',rgb('#ffffff'));
  await page.emulateMedia({colorScheme:'dark'});
  await expect(page.locator('body')).toHaveCSS('background-color',rgb('#edf0f2'));
  if(mobile){
    await expect(page.locator('#docsTopbar')).toHaveCSS('background-color',rgb('#2472a4'));
    await expect(page.locator('#docsTopbar')).toHaveCSS('min-height','54px');
    await expect(page.locator('#docsContent')).toHaveCSS('margin-left','0px');
  }
});

test('a link to a hidden page reveals it on first load and selecting a transition returns to the levels page',async ({page})=>{
  await page.goto('./#lifetime-yb171-6s5d-3d1');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready','true');
  await expect(page.locator('#pageLifetime')).toBeVisible();
  await expect(page.locator('#lifetime-yb171-6s5d-3d1 h3')).toBeInViewport();
  await page.goto('./#secRabi');
  await expect(page.locator('#secRabi')).toBeVisible();
  await sidebarLink(page,'[data-page-link="properties"]').click();
  await expect(page.locator('#secRabi')).toBeHidden();
  await page.goBack();
  await expect(page.locator('#secRabi')).toBeVisible();
});

async function selectExplicitChannel(page){
  await choose(page,'T2');
  await page.locator('#hfCGTableBody .channel-select').first().click();
  await expect(page).toHaveURL(/#rabiResult$/);
  await expect(page.locator('#selectionContext')).toHaveAttribute('data-selection-mode','explicit');
}
const calculationIdentity=page=>page.evaluate(()=>({
  power:document.getElementById('rpCalcP').value,
  waist:document.getElementById('rpCalcW').value,
  frequency:document.getElementById('rpCalcR').value,
  channel:document.querySelector('#hfCGTableBody .channel-select[aria-pressed="true"]')?.dataset.channelKey,
  transition:document.querySelector('#selectionContext').dataset.selectionTransition,
  selectedState:document.querySelector('[data-selection-channel]').textContent
}));
async function setAxisMaximum(page,id,value){
  const input=page.locator(`#${id}`);
  await input.fill(String(value));
  await input.press('Enter');
  await expect(input).not.toHaveAttribute('aria-invalid','true');
}
async function expectAxisNumber(page,id,value){
  await expect.poll(async()=>Number(await page.locator(`#${id}`).inputValue())).toBeCloseTo(value,6);
}

test('axis power units convert manual limits in both plots without changing the selected calculation',async ({page})=>{
  await selectExplicitChannel(page);
  const before=await calculationIdentity(page);
  await setAxisMaximum(page,'rpCurveXMax',400);
  await setAxisMaximum(page,'rpHeatXMax',600);
  await page.locator('#rpCurveXUnit').selectOption('W');
  await expectAxisNumber(page,'rpCurveXMax',.4);
  await expectAxisNumber(page,'rpHeatXMax',.6);
  expect(Number(await page.locator('#rpCurveXMax').inputValue())*1000).toBeCloseTo(400,6);
  await expect(page.locator('#rpHeatXUnit')).toHaveValue('W');

  // The unit in either power-axis title controls the same display convention.
  await page.locator('#rpHeatXUnit').selectOption('µW');
  await expectAxisNumber(page,'rpCurveXMax',400000);
  await expectAxisNumber(page,'rpHeatXMax',600000);
  await expect(page.locator('#rpCurveXUnit')).toHaveValue('µW');
  expect(await calculationIdentity(page)).toEqual(before);
});

test('heatmap waist-axis units preserve the physical range and selected mF channel',async ({page})=>{
  await selectExplicitChannel(page);
  const before=await calculationIdentity(page);
  await setAxisMaximum(page,'rpHeatYMax',300);
  await page.locator('#rpHeatYUnit').selectOption('mm');
  await expectAxisNumber(page,'rpHeatYMax',.3);
  await page.locator('#rpHeatYUnit').selectOption('nm');
  await expectAxisNumber(page,'rpHeatYMax',300000);
  await page.locator('#rpHeatYUnit').selectOption('µm');
  await expectAxisNumber(page,'rpHeatYMax',300);
  expect(await calculationIdentity(page)).toEqual(before);
});

test('invalid endpoint limits preserve the last valid display range and clearing restores a visible automatic limit',async ({page})=>{
  await selectExplicitChannel(page);
  const before=await calculationIdentity(page);
  await setAxisMaximum(page,'rpCurveXMax',400);
  const powerMaximum=page.locator('#rpCurveXMax');
  await powerMaximum.fill('0');
  await powerMaximum.press('Enter');
  await expect(powerMaximum).toHaveAttribute('aria-invalid','true');
  // A unit conversion exposes the retained range, rather than accepting zero.
  await page.locator('#rpCurveXUnit').selectOption('W');
  await expectAxisNumber(page,'rpCurveXMax',.4);
  await expect(powerMaximum).not.toHaveAttribute('aria-invalid','true');
  await powerMaximum.fill('');
  await powerMaximum.press('Enter');
  await expect(powerMaximum).toHaveAttribute('data-axis-mode','auto');
  await expect.poll(async()=>Number(await powerMaximum.inputValue())).toBeGreaterThan(0);

  const waistMaximum=page.locator('#rpHeatYMax');
  await setAxisMaximum(page,'rpHeatYMax',300);
  await waistMaximum.fill('1');
  await waistMaximum.press('Enter');
  await expect(waistMaximum).toHaveAttribute('aria-invalid','true');
  await waistMaximum.fill('');
  await waistMaximum.press('Enter');
  await expect(waistMaximum).not.toHaveAttribute('aria-invalid','true');
  await expect(waistMaximum).toHaveAttribute('data-axis-mode','auto');
  await expect.poll(async()=>Number(await waistMaximum.inputValue())).toBeGreaterThan(12.5);
  expect(await calculationIdentity(page)).toEqual(before);
});
