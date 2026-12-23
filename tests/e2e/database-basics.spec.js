import {expect, test} from '@playwright/test';
import {sidebarLink, openPolarizationDiagram} from './docs-sidebar.js';

const handbookTables = 'https://physics.nist.gov/PhysRefData/Handbook/Tables/';
const handbookText = 'https://www.nist.gov/pml/handbook-basic-atomic-spectroscopic-data/basic-atomic-spectroscopic-data-handbook';

test('the top channel action follows the atlas and preserves an explicitly selected channel', async ({page}) => {
  const top = page.locator('#selectionContext');
  const trigger = top.locator('[data-selection-trigger]');
  const panel = top.locator('[data-selection-panel]');
  const channelAction = panel.locator('.selection-context-channel-action');
  const channelSummary = top.locator('[data-selection-channel]');

  await page.goto('./#secLevel');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
  await trigger.focus();
  await expect(panel).toBeVisible();
  await expect(channelAction).toBeVisible();
  await channelAction.click();
  await expect(page).toHaveURL(/#secCalc$/);
  await expect(page.locator('[data-page="tools"]')).toBeVisible();
  await trigger.focus();
  await expect(panel).toBeVisible();
  await expect(channelAction).toBeHidden();

  await page.goBack();
  await expect(page.locator('[data-page="levels"]')).toBeVisible();
  const line = page.locator('#levelDiagram .transition-line[data-id="T2"]');
  await line.click();
  await expect(line).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-page="levels"]')).toBeVisible();
  await expect(page.locator('#atlasSelectionDetails')).toContainText('T2');
  await openPolarizationDiagram(page);
  await expect(page).toHaveURL(/#polarizationDiagram$/);
  const channel = page.locator('#hfCGTableBody tr[data-key="0.5|0.5|1.5|0.5|0"] button');
  await channel.click();
  await expect(page).toHaveURL(/#rabiResult$/);
  await expect(channel).toHaveAttribute('aria-pressed', 'true');
  await expect(top).toHaveAttribute('data-selection-mode', 'explicit');
  const selectedChannel = await channelSummary.innerText();
  expect(selectedChannel).toContain('mF′=+1/2 · π');

  for (const module of ['properties', 'tools', 'wiki', 'reference', 'about', 'levels']) {
    await sidebarLink(page, `[data-page-link="${module}"]`).click();
    await expect(page.locator(`[data-page="${module}"]`)).toBeVisible();
    await trigger.focus();
    await expect(panel).toBeVisible();
    await expect(panel.getByRole('link', {name: /更换跃迁/})).toBeVisible();
    await expect(top.locator('[data-selection-transition]')).toContainText('T2 ·');
    await expect(channelSummary).toBeVisible();
    await expect(channelSummary).toHaveText(selectedChannel);
    await expect(top.locator('.selection-context-mode')).toContainText('手动选定');
    if (module === 'levels') await expect(channelAction).toBeVisible();
    else await expect(channelAction).toBeHidden();
  }

  await page.goBack();
  await expect(page.locator('[data-page="about"]')).toBeVisible();
  await trigger.focus();
  await expect(panel).toBeVisible();
  await expect(channelAction).toBeHidden();
  await page.goForward();
  await expect(page.locator('[data-page="levels"]')).toBeVisible();
  await trigger.focus();
  await expect(channelAction).toBeVisible();
  await expect(channelSummary).toHaveText(selectedChannel);
  await page.goBack();
  await sidebarLink(page, '[data-page-link="tools"]').click();
  await expect(channel).toHaveAttribute('aria-pressed', 'true');
});

test('the basics hash opens the sourced NIST data and the orbital diagram fits the viewport', async ({page}) => {
  await page.goto('./#pageDatabaseBasics');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
  const basics = page.locator('#pageDatabaseBasics');
  await expect(basics.getByRole('heading', {name: '基础数据', exact: true})).toBeInViewport();
  await page.locator('[data-selection-trigger]').focus();
  await expect(page.locator('[data-selection-panel]')).toBeVisible();
  await expect(page.locator('.selection-context-channel-action')).toBeHidden();
  const cards = basics.locator('.database-basics-card');
  await expect(cards.locator('h3')).toHaveText(['天然镱（Yb）', '¹⁷¹Yb 同位素', 'Yb I · 中性原子', 'Yb II · 一价离子']);
  await expect(cards.nth(0).locator('dd')).toHaveText(['70', '173.04']);
  await expect(cards.nth(1).locator('dd')).toHaveText(['170.936323 u', '14.3%', '1/2', '+0.4919 μN']);
  await expect(cards.nth(2).locator('dd')).toHaveText(['[Xe] 4f14 6s2 · 1S0', '50443.2 cm−1 （6.25416 eV）']);
  await expect(cards.nth(3).locator('dd')).toHaveText(['[Xe] 4f14 6s · 2S1/2', '98207 cm−1 （12.176 eV）']);
  const sourceLinks = cards.getByRole('link', {name: 'NIST 原表'});
  await expect(sourceLinks).toHaveCount(4);
  for (const link of await sourceLinks.all()) {
    await expect(link).toHaveAttribute('href', `${handbookTables}ytterbiumtable1.htm#start`);
  }
  await expect(cards.nth(1).getByRole('link', {name: 'E95'})).toHaveAttribute('href', `${handbookText}#E95`);
  await expect(cards.nth(1).getByRole('link', {name: '单位约定'})).toHaveAttribute('href', `${handbookText}#II`);
  await expect(cards.nth(2).getByRole('link', {name: /A80/})).toHaveAttribute('href', `${handbookTables}ytterbiumtable7.htm#A80`);
  await expect(cards.nth(3).getByRole('link', {name: /SK79/})).toHaveAttribute('href', `${handbookTables}ytterbiumtable7.htm#SK79`);
  await expect(basics.getByRole('link', {name: '原始论文'}).nth(0)).toHaveAttribute('href', 'https://doi.org/10.1088/0022-3700/13/6/016');
  await expect(basics.getByRole('link', {name: '原始论文'}).nth(1)).toHaveAttribute('href', 'https://doi.org/10.1364/JOSA.69.000141');
  await expect(basics.locator('#databaseCoverageRows')).toContainText('零场里德堡 S 系列');

  const figure = basics.getByRole('figure', {name: '中性 Yb 基态电子排布'});
  await expect(figure).toBeVisible();
  await expect(figure.locator('figcaption')).toContainText('尺寸和间距无物理比例');
  const boxGroups = figure.locator('.database-basics-orbital-boxes');
  await expect(boxGroups.first().locator('span')).toHaveText(Array(7).fill('↑↓'));
  await expect(boxGroups.last().locator('span')).toHaveText(['↑↓']);
  expect(await figure.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
