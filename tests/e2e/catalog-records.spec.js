import {test,expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {goIndexPage} from './docs-sidebar.js';

async function downloadJSON(page,button){
  const pending=page.waitForEvent('download');
  await button.click();
  const download=await pending;
  return JSON.parse(await readFile(await download.path(),'utf8'));
}

test('Rydberg table defaults to all 144 R017 branches and keeps legacy estimates under historical comparison',async({page})=>{
  await page.addInitScript(()=>localStorage.setItem('yb171.onboarding.556.v1','skipped'));
  await page.goto('./#secData');
  const tab=page.getByRole('tab',{name:/里德堡跃迁/});
  await tab.click();
  await expect(tab).toHaveText('里德堡跃迁 144');
  const table=page.locator('#rydberg-data-table');
  const rows=table.locator(':scope > tbody > tr[data-row-id]');
  await expect(rows).toHaveCount(144);
  await expect(table.locator('[data-adoption="current"]')).toHaveCount(144);
  for (const n of [29,50,65,80,100]) {
    await expect(table.locator(`[data-row-id="NS-${n}-F12"]`)).toContainText(`${n}S · F′=1/2`);
    await expect(table.locator(`[data-row-id="NS-${n}-F32"]`)).toContainText(`${n}S · F′=3/2`);
  }
  const f12=table.locator('[data-row-id="NS-65-F12"]');
  await expect(f12.locator('[data-column="wavelength_vac_nm"]')).toHaveText('301.892033 nm');
  await expect(f12.locator('[data-column="energy_cm"]')).toHaveText('33124.424997 cm⁻¹');
  await expect(f12.locator('[data-column="rab_freq"]')).toContainText('+2.16517 × 10⁻³ ea₀');
  await expect(table.locator('[data-row-id="NS-65-F32"] [data-column="wavelength_vac_nm"]')).toHaveText('301.888533 nm');
  const history=page.getByRole('button',{name:'显示历史对照（7 条）'});
  await history.click();
  await expect(rows).toHaveCount(151);
  const oldR2=table.locator('[data-row-id="R2"]');
  await expect(oldR2.locator('[data-adoption="historical"]')).toHaveText('历史对照');
  await expect(oldR2.locator('[data-column="wavelength_vac_nm"]')).toHaveText('301.87 nm');
  await expect.poll(()=>page.getByRole('region',{name:'R017 零场里德堡跃迁表'}).evaluate(region=>region.scrollTop)).toBeGreaterThan(0);
  await page.getByRole('button',{name:'收起历史对照'}).click();
  await expect(oldR2).toHaveCount(0);
  await expect(rows).toHaveCount(144);
});

test('65S search distinguishes adopted and archived records, exports scopes and loads the requested branch',async({page})=>{
  test.slow(); // Three downloads, two calculator loads and catalogue selection in one session.
  await page.addInitScript(()=>localStorage.setItem('yb171.onboarding.556.v1','skipped'));
  await page.goto('./#secData');
  const rows=page.locator('#core-data-table > tbody > tr[data-row-id]');
  const search=page.locator('#dataSearch');
  await search.fill('301.888533 nm');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute('data-row-id','NS-65-F32');
  await search.fill('65S');
  await expect(rows).toHaveCount(3);
  await expect(rows.first()).toHaveAttribute('data-row-id','NS-65-F12');
  await expect(rows.last()).toHaveAttribute('data-row-id','R2');
  await expect(rows.first()).toContainText('当前版本采用');
  await expect(rows.last()).toContainText('历史对照');
  const exported=await downloadJSON(page,page.locator('#dataExportFiltered'));
  expect(exported.scope).toBe('filtered');
  expect(exported.records.map(row=>row.id)).toEqual(['NS-65-F12','NS-65-F32','R2']);
  const row=rows.first();
  await row.locator('.table-source-details > summary').click();
  expect((await downloadJSON(page,row.locator('[data-data-export]'))).records).toHaveLength(1);
  await row.locator('.table-source-details > summary').click();
  const current=await page.locator('#selectionContext').getAttribute('data-selection-transition');
  await row.locator('[data-data-compare]').click();
  await rows.last().locator('[data-data-compare]').click();
  expect((await downloadJSON(page,page.locator('#dataExportComparison'))).comparison.rows.map(r=>r.id)).toEqual(['NS-65-F12','R2']);
  await expect(page.locator('#selectionContext')).toHaveAttribute('data-selection-transition',current);
  await row.locator('[data-data-open]').click();
  await expect(page.locator('#selectionContext')).toHaveAttribute('data-selection-transition','NS-65-F12');
  await expect(page.locator('#rydbergFp')).toHaveCount(0);
  await expect(page.locator('#atlasMfFpSeg [data-fp="0.5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#atlasMfFpSeg [data-fp="1.5"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#rydbergDiagramSelection .transition-line')).toHaveAttribute('data-id','NS-65-F12');
  await expect(page.locator('#sourcePanel')).toContainText('delivery_20261111T085031Z');
  await goIndexPage(page); // opening a row moves to the channel view on the levels page
  await rows.last().locator('[data-data-open]').click();
  await expect(page.locator('#selectionContext')).toHaveAttribute('data-selection-transition','R2');
  await expect(page.locator('#sourcePanel .source-record-heading')).toContainText('local_20261110T025200Z');
  await expect(page.locator('#diagram-source-ref-17')).toContainText('历史对照');
  // Changing the live branch changes which R2 matrix element the comparison actually used.
  await goIndexPage(page); // opening a row moves to the channel view on the levels page
  await rows.nth(1).locator('[data-data-open]').click();
  await expect(page.locator('#selectionContext')).toHaveAttribute('data-selection-transition','NS-65-F32');
  await goIndexPage(page);
  const branchExport=await downloadJSON(page,page.locator('#dataExportComparison'));
  const historical=branchExport.records.find(record=>record.id==='R2');
  expect(branchExport.comparison.rows.find(record=>record.id==='R2').channel.Fp).toBe(1.5);
  expect(historical.adoption.conditions.Fp).toBe(1.5);
  expect(branchExport.comparison.rows.find(record=>record.id==='NS-65-F12').rabi_Hz).toBeNull();
});
