import {expect, test} from '@playwright/test';
import {goIndexPage} from './docs-sidebar.js';

test('homepage shows the latest update and expands a scrollable history in order', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('yb171.onboarding.556.v1', 'skipped'));
  await page.goto('./');
  const trigger = page.locator('#siteUpdates > summary');
  const latest = '2026-12-04 · 里德堡跃迁 · 默认展示从 6 条扩展为 144 条 R017 零场分支';
  const diaryLabel = `更新日记 · ${latest}`;
  await expect(trigger.locator('.site-updates-latest')).toHaveText(diaryLabel);
  await expect(trigger).toHaveText(`${diaryLabel}⌄`);
  await expect(trigger).toHaveAccessibleName(diaryLabel);
  await expect(trigger.locator('.site-updates-latest')).toHaveCSS('white-space', 'nowrap');
  await expect(trigger).toHaveCSS('color', 'rgba(64, 64, 64, 0.64)');
  const subtitle = await page.locator('#top .subtitle').boundingBox();
  expect((await trigger.boundingBox()).y).toBeGreaterThanOrEqual(subtitle.y + subtitle.height - 1);

  const history = page.getByRole('region', {name: '网页更新记录', includeHidden: true});
  await expect(history).toBeHidden();
  const below = page.locator('#top .hero-actions');
  const belowTop = (await below.boundingBox()).y;
  await trigger.press('Enter');
  await expect(history).toBeVisible();
  await expect(history).toHaveCSS('position', 'absolute');
  await expect(history).toHaveCSS('background-color', 'rgba(243, 246, 246, 0.82)');
  await expect(history).toHaveCSS('color', 'rgba(64, 64, 64, 0.64)');
  expect((await below.boundingBox()).y).toBeCloseTo(belowTop, 0);
  expect(await history.evaluate(region => {
    const x = region.getBoundingClientRect().left + 16;
    const y = document.querySelector('#top .hero-actions').getBoundingClientRect().top + 10;
    return region.contains(document.elementFromPoint(x, y));
  })).toBe(true);
  const recent = page.locator('#recentUpdateList > li');
  const older = page.locator('#olderUpdateList > li');
  await expect(recent).toHaveCount(10);
  await expect(older).toHaveCount(6);
  await expect(recent.first().getByRole('link')).toHaveText(latest);
  await expect(recent.first().getByRole('link')).toHaveAttribute('href', /\/pull\/24$/);
  await expect(recent.first().locator('p')).toContainText('零电场、零磁场');
  const dates = await history.locator('time').evaluateAll(nodes => nodes.map(node => Date.parse(node.dateTime)));
  expect(dates).toEqual([...dates].sort((a, b) => b - a));
  await history.evaluate(region => { region.scrollTop = region.scrollHeight; });
  await expect.poll(() => history.evaluate(region => region.scrollTop)).toBeGreaterThan(0);
  await expect(older.last()).toBeInViewport();

  await history.press('Escape');
  await expect(history).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(history).toBeVisible();
  await page.locator('#top h1').click();
  await expect(history).toBeHidden();
  await goIndexPage(page);
  await page.locator('#data-tab-rydberg').click();
  await expect(page.locator('[data-public-update="r017-all-transitions"]')).toHaveText(latest);
  await page.getByRole('link', {name: '查看更新记录'}).click();
  await expect(page.locator('#updateDiary')).toBeVisible();
  await expect(page.locator('#developmentUpdateList > li')).toHaveCount(16);
});
