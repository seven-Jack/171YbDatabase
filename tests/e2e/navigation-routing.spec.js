import {test, expect} from '@playwright/test';
import {sidebarLink} from './docs-sidebar.js';
import {NAV_GROUPS, DOCS_PAGES} from '../../src/ui/nav-config.js';

async function ready(page) {
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
}

async function targetClearance(page, selector) {
  return page.evaluate(sel => {
    const target = document.querySelector(sel);
    const rect = target.getBoundingClientRect();
    const bars = ['#docsTopbar', '.docs-breadcrumbs', '#selectionContext']
      .map(bar => document.querySelector(bar))
      .filter(bar => bar && !bar.hidden && bar.getClientRects().length && ['sticky', 'fixed'].includes(getComputedStyle(bar).position))
      .map(bar => bar.getBoundingClientRect())
      .filter(bar => bar.height > 0 && bar.top < rect.top);
    return {top: rect.top, barBottom: bars.length ? Math.max(...bars.map(bar => bar.bottom)) : 0};
  }, selector);
}

async function detailsOpen(target) {
  return target.evaluate(element => {
    const details = element.closest('details');
    return !details || details.open;
  });
}

test('every atlas and tools sidebar item routes, opens details, and owns the unique highlight and breadcrumb', async ({page}) => {
  await page.goto('./');
  await ready(page);
  const groups = NAV_GROUPS.filter(group => group.id === 'levels' || group.id === 'tools');
  expect(groups.map(group => group.id)).toEqual(['levels', 'tools']);
  for (const group of groups) {
    const pageMeta = DOCS_PAGES.find(item => item.id === group.id);
    for (const item of group.items) {
      const link = page.locator(`#docsSidebar [data-menu-page="${group.id}"] a[href="${item.href}"]`);
      await sidebarLink(page, `[data-menu-page="${group.id}"] a[href="${item.href}"]`).click();
      await expect(page.locator(`.docs-page[data-page="${pageMeta.id}"]`)).toBeVisible();
      await expect(page.locator('.docs-page:visible')).toHaveCount(1);
      expect(new URL(page.url()).hash).toBe(item.href);

      const target = page.locator(item.href);
      await expect(target).toBeVisible();
      await expect(target).toBeInViewport();
      expect(await detailsOpen(target)).toBe(true);
      const clearance = await targetClearance(page, item.href);
      expect(clearance.top).toBeGreaterThanOrEqual(clearance.barBottom - 1);

      await expect(page.locator('#docsSidebar [data-page-link][aria-current="page"]')).toHaveCount(1);
      await expect(page.locator(`#docsSidebar [data-page-link="${group.id}"]`)).toHaveAttribute('aria-current', 'page');
      await expect(page.locator('#docsSidebar a[data-section-link][aria-current]')).toHaveCount(1);
      await expect(link).toHaveAttribute('aria-current', 'location');
      await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText(item.label);
      await expect(page.locator('#docsBreadcrumbCurrent')).toHaveAttribute('aria-current', 'location');
    }
  }
});

test('direct URLs for collapsed details open them and keep the first rows clear of sticky bars', async ({page}) => {
  for (const {hash, rowSelector} of [
    {hash: '#ryd65HyperfineData', rowSelector: '#ryd65HyperfineRows tr'},
    {hash: '#rydbergSeriesTable', rowSelector: '#rydbergAllRows tr'},
  ]) {
    await page.goto(`./${hash}`);
    await ready(page);
    const details = page.locator(hash);
    await expect(details).toHaveAttribute('open', '');
    await expect(details.locator('summary')).toBeInViewport();
    const target = page.locator(hash);
    expect(await detailsOpen(target)).toBe(true);
    const clearance = await targetClearance(page, hash);
    expect(clearance.top).toBeGreaterThanOrEqual(clearance.barBottom - 1);
    const rowTop = await page.locator(rowSelector).first().evaluate(element => element.getBoundingClientRect().top);
    expect(rowTop).toBeGreaterThanOrEqual(clearance.barBottom - 1);
    await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText(hash === '#ryd65HyperfineData' ? '超精细结构' : '里德堡光谱');
  }
});

test('browser history restores the detail route and highlight, and legacy #toolsContext resolves to 当前对象', async ({page}) => {
  await page.goto('./#secLevel');
  await ready(page);
  await sidebarLink(page, '[data-menu-page="levels"] a[href="#rydbergSeriesTable"]').click();
  await expect(page.locator('#rydbergSeriesTable')).toHaveAttribute('open', '');
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('里德堡光谱');

  await sidebarLink(page, '[data-page-link="about"]').click();
  await expect(page.locator('.docs-page[data-page="about"]')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  expect(new URL(page.url()).hash).toBe('#rydbergSeriesTable');
  await expect(page.locator('#rydbergSeriesTable')).toHaveAttribute('open', '');
  await expect(page.locator('#docsSidebar [data-menu-page="levels"] a[href="#rydbergSeriesTable"]')).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('里德堡光谱');
  await page.goForward();
  await expect(page.locator('.docs-page[data-page="about"]')).toBeVisible();

  await page.goto('./#toolsContext');
  await ready(page);
  await expect(page.locator('.docs-page[data-page="tools"]')).toBeVisible();
  await expect(page.locator('#toolsContext')).toBeInViewport();
  await expect(page.locator('#docsSidebar [data-menu-page="tools"] a[href="#toolsContextSection"]')).toHaveAttribute('aria-current', 'location');
  await expect(page.locator('#docsSidebar a[data-section-link][aria-current]')).toHaveCount(1);
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('当前对象');
});
