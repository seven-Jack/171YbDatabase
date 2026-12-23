import { test, expect } from '@playwright/test';
import {goIndexPage, goRabiPage, sidebarLink} from './docs-sidebar.js';

test('formula dialog closes with Escape and returns focus', async ({page})=>{
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready','true');
  await goRabiPage(page);
  const trigger=page.locator('#rabiFormulaOpen');
  await trigger.click();
  await expect(page.locator('#rabiFormulaDialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#rabiFormulaDialog')).toBeHidden();
  await expect(trigger).toBeFocused();
});

for(const [id,key,rows] of [['T3','Enter',4],['NS-65-F32','Space',10]]){
  test(`${key} activates the ${id} diagram line and refreshes the paired atlas panels`,async ({page})=>{
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-app-ready','true');
    await expect(page.locator('#transitionPicker')).toHaveCount(0);
    const target=page.locator(`#levelDiagram .transition-line[data-id="${id}"]`);
    await expect(target).toHaveAttribute('role','button');
    await expect(target).toHaveAttribute('tabindex','0');
    await expect(target).toHaveAttribute('aria-controls','atlasMfPanel');
    await expect(target).toHaveAccessibleName(new RegExp(id));
    await target.focus();
    await page.keyboard.press(key);
    await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
    await expect(target).toHaveAttribute('aria-pressed','true');
    await expect(target).toBeFocused();
    await expect(page.getByTestId('current-context').locator('strong')).toContainText(`${id} ·`);
    await expect(page.locator('#atlasMfContext')).toContainText(id);
    await expect(page.locator('#atlasSelectionDetails')).toContainText(id);
    await expect(page.locator('#atlasMfDiagram svg')).toBeVisible();
    await expect(page.locator('#hfCGTableBody tr')).toHaveCount(rows);
  });
}

test('navigation search restores the core tab and keeps keyboard focus below the sticky bar', async ({page})=>{
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready','true');
  await goIndexPage(page);
  await page.locator('#data-tab-states').click();
  await sidebarLink(page,'[data-page-link="levels"]').click();
  await sidebarLink(page,'a[data-section-link][href="#secData"]').press('Enter');
  const search=page.locator('#dataSearch');
  await expect(search).toBeFocused();
  await expect(page.locator('#data-tab-core')).toHaveAttribute('aria-selected','true');
  const [inputBox,topBox]=await Promise.all([search.boundingBox(),page.locator('#docsTopbar').boundingBox()]);
  expect(inputBox.y).toBeGreaterThanOrEqual(topBox?topBox.y+topBox.height:0);
  await expect(page.locator('#pageIndex')).toBeVisible();
  await expect(page.locator('#secLevel')).toBeHidden();
  await goRabiPage(page);
  await expect(page.locator('#hfCGTableBody .channel-select').first()).toHaveAccessibleName(/F=.*mF=.*F′=.*mF′=.*[πσ]/);
});
