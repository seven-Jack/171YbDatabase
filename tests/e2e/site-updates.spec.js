import {expect, test} from '@playwright/test';
import {goIndexPage, sidebarLink} from './docs-sidebar.js';

const LATEST = '2026-12-04 · 里德堡跃迁 · 默认展示从 6 条扩展为 144 条 R017 零场分支';
const LATEST_ENTRY = '里德堡跃迁 · 默认展示从 6 条扩展为 144 条 R017 零场分支';

async function ready(page) {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
}

test('the homepage keeps no update log and About owns the complete, unique diary', async ({page}) => {
  await ready(page);
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await expect(page.locator('#siteUpdates > summary, #recentUpdateList, #olderUpdateList, #siteUpdateHistory > ol')).toHaveCount(0);
  await expect(page.locator('#top .site-updates, #top .hero-art, #top .meta-card, #top .header-right')).toHaveCount(0);
  await expect(page.locator('#top .header-facts')).toBeVisible();

  await sidebarLink(page, '[data-page-link="about"]').click();
  await expect(page.locator('.docs-page[data-page="about"]')).toBeVisible();
  const diary = page.locator('#updateDiary');
  await expect(diary).toBeVisible();
  await expect(page.locator('#updateDiary')).toHaveCount(1);
  await expect(page.locator('#siteUpdates')).toHaveCount(1);
  await expect(page.locator('#siteUpdates')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('#aboutVersionRows > div')).not.toHaveCount(0);

  const entries = page.locator('#developmentUpdateList > li');
  await expect(entries).toHaveCount(16);
  await expect(entries.first().locator('a')).toHaveText(LATEST_ENTRY);
  await expect(entries.first().locator('a')).toHaveAttribute('href', /\/pull\/24$/);
  await expect(entries.first().locator('p')).toContainText('零电场、零磁场');
  const dates = await entries.locator('time').evaluateAll(nodes => nodes.map(node => Date.parse(node.dateTime)));
  expect(dates).toEqual([...dates].sort((a, b) => b - a));
});

test('legacy log anchors, footer entry and back/forward all land on the About diary', async ({page}) => {
  for (const hash of ['#siteUpdates', '#siteUpdateHistory']) {
    await page.goto(`./${hash}`);
    await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
    await expect(page.locator('.docs-page[data-page="about"]')).toBeVisible();
    await expect(page.locator('#updateDiary')).toBeInViewport();
    await expect(page.locator('#developmentUpdateList > li')).toHaveCount(16);
    await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('版本与更新');
  }

  await ready(page);
  await goIndexPage(page);
  await page.locator('#data-tab-rydberg').click();
  await expect(page.locator('[data-public-update="r017-all-transitions"]')).toContainText(LATEST);
  await page.locator('.footer-bottom a[href="#updateDiary"]').click();
  await expect(page.locator('.docs-page[data-page="about"]')).toBeVisible();
  await expect(page.locator('#updateDiary')).toBeInViewport();
  await expect(page.locator('#developmentUpdateList > li')).toHaveCount(16);

  await page.goBack();
  await expect(page.locator('.docs-page[data-page="properties"]')).toBeVisible();
  await page.goForward();
  await expect(page.locator('.docs-page[data-page="about"]')).toBeVisible();
  await expect(page.locator('#updateDiary')).toBeInViewport();
  await expect(page.locator('#developmentUpdateList > li')).toHaveCount(16);
});
