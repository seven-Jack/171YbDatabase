import { test, expect } from '@playwright/test';
import { sidebarLink } from './docs-sidebar.js';

test('Wiki articles support direct links, illustrate branching, and link back to the data', async ({page}) => {
  await page.goto('./#wikiRate');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('原子寿命与分支比');
  await expect(page.locator('#wikiRate math').first()).toBeVisible();
  await expect(page.locator('#wikiEq4')).toHaveCount(1);
  await expect(page.locator('#wikiRatePartial')).toHaveText('1.92 × 10⁶ s⁻¹');
  await expect(page.locator('#wikiRateBranch')).toHaveText('63.8%');
  await expect(page.locator('.wiki-contents > ol > li')).toHaveCount(4);
  await expect(page.locator('.wiki-contents ol ol a')).toHaveCount(8);
  await expect(page.locator('.wiki-extra ol a')).toHaveCount(4);
  const derivation = page.locator('#wikiDerive');
  await expect(derivation.locator('#wikiD1Lifetime')).toHaveText('332 ± 11 ns');
  await expect(derivation.locator('#wikiD1Branches th')).toHaveText(['³P₀', '³P₁', '³P₂']);
  for (const link of await page.locator('.wiki-contents a').all()) {
    const target = await link.getAttribute('href');
    await expect(page.locator(target)).toHaveCount(1);
  }
  await sidebarLink(page, 'a[href="#wikiLifetime"]').click();
  await expect(page.locator('#wikiLifetimeTitle')).toBeVisible();
  await expect(page.locator('#docsMenuToggle')).toHaveAttribute('aria-expanded', 'false');

  const article = page.locator('#wikiLifetime');
  const lifetime = article.locator('#wikiLife');
  const branch = article.locator('#wikiB1');
  await expect(lifetime).toHaveText('τ = 0.333 μs');
  await expect(branch).toHaveText('66.7%');
  await article.getByRole('button', {name: '两路都加倍'}).click();
  await expect(lifetime).toHaveText('τ = 0.167 μs');
  await expect(branch).toHaveText('66.7%');
  await article.getByRole('button', {name: '总率不变，平分'}).click();
  await expect(lifetime).toHaveText('τ = 0.333 μs');
  await expect(branch).toHaveText('50%');

  await article.getByRole('link', {name: '查看寿命与衰变数据'}).click();
  await expect(page.locator('#pageLifetime')).toBeVisible();
  await page.getByRole('link', {name: '在 Wiki 查看寿命与分支比推导'}).click();
  await expect(article).toBeVisible();
});

test('D1 waiting time, predicted rates and cascade remain distinct', async ({page}) => {
  await page.goto('./#wikiD1Example');
  await expect(page.locator('#wikiTime')).toHaveText('1.00 τ ≈ 332 ns');
  await expect(page.locator('#wikiCounts')).toContainText('368 个仍在');
  await expect(page.locator('#wikiCounts')).toContainText('403 个首次');
  const slider = page.locator('#wikiWait');
  await slider.press('Home');
  await expect(page.locator('#wikiSurvivalLabel')).toHaveText('剩余 100.0%');
  await slider.press('End');
  await expect(page.locator('#wikiSurvivalLabel')).toHaveText('剩余 1.8%');
  await expect(page.locator('#wikiBeta0')).toHaveText('63.8%');
  await page.locator('#wikiLifetime .wiki-contents a[href="#wikiApplication"]').click();
  await expect(page.locator('#wikiApplication h2')).toBeInViewport();
  await expect(page.locator('#wikiPredictedLife')).toHaveText('372 ns');
  await expect(page.locator('#wikiPrediction tr td:last-child')).toHaveText(['63.8%', '35.2%', '0.986%']);
  await expect(page.locator('#wikiInferred tr td:last-child')).toHaveText(['1.92 × 10⁶', '1.06 × 10⁶', '2.98 × 10⁴']);
  await expect(page.locator('#wikiExperiment figcaption').first()).toContainText('518 ns');
  await expect(page.locator('.wiki-cascade .fluorescence')).toHaveAttribute('d', /^M62\.00,198\.00L/);
  expect(await page.locator('#wikiLifetime').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('gyromagnetic-ratio module derives g factors and reproduces 171Yb Zeeman coefficients', async ({page}) => {
  await page.goto('./#wikiGyromagnetic');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('旋磁比与 Zeeman 劈裂');
  await expect(page.locator('#wikiGyromagneticTitle')).toBeVisible();
  await expect(page.locator('#wikiGyromagnetic math')).toHaveCount(5);
  await expect(page.locator('#wikiGyroLSExample')).toHaveText('g_J = 1.501160');
  await expect(page.locator('#wikiGyroWorkedGF')).toContainText('0.995034');
  await expect(page.locator('#wikiGyroWorkedGamma')).toHaveText('1392.675');
  await expect(page.locator('#wikiGyroWorkedSplit')).toHaveText('6.963');
  await expect(page.locator('#wikiGyroRows tr')).toHaveCount(10);
  await expect(page.locator('#wikiGyroRows tr').nth(2).locator('td').nth(3)).toHaveText('2786.1');
  await expect(page.locator('#wikiGyroRows tr').nth(3).locator('td').nth(4)).toHaveText('1392.674 ± 0.029');
  for (const link of await page.locator('#wikiGyromagnetic .wiki-topic-nav a').all()) {
    const target = await link.getAttribute('href');
    await expect(page.locator(target)).toHaveCount(1);
  }
  expect(await page.locator('#wikiGyromagnetic').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('75S lifetime and first-jump diagrams count the same atoms', async ({page}) => {
  await page.goto('./#wikiRydberg');
  const section = page.locator('#wikiRydberg');
  await expect(section.locator('.plots > figure')).toHaveCount(2);
  await expect(section.locator('#wikiRydbergTime')).toHaveText('1.00 τ ≈ 176 μs');
  const counts = section.locator('#wikiRydbergStill, #wikiRydbergLeft, #wikiRydbergNearby, #wikiRydbergLow');
  await expect(counts).toHaveText(['剩余 368 个', '632 个', '387 个', '245 个']);
  const slider = section.getByRole('slider');
  await slider.press('Home');
  await expect(counts).toHaveText(['剩余 1000 个', '0 个', '0 个', '0 个']);
  await slider.press('End');
  await expect(counts).toHaveText(['剩余 18 个', '982 个', '602 个', '380 个']);
  await expect(section.locator('#wikiRydbergBranches')).toContainText('61%');
  await expect(section.locator('#wikiRydbergBranches')).toContainText('39%');
  await section.getByText('首跳分支比与级联后的末态比例有什么区别？').click();
  await expect(section.locator('#wikiRydbergCascade')).toBeVisible();
  expect(await section.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});
