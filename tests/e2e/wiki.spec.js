import { test, expect } from '@playwright/test';
import { sidebarLink } from './docs-sidebar.js';

test('Wiki articles support direct links, illustrate branching, and link back to the data', async ({page}) => {
  await page.goto('./#wikiRate');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('原子物理 Wiki');
  await expect(page.locator('#wikiRate math').first()).toBeVisible();
  await expect(page.locator('#wikiEq4')).toHaveCount(1);
  await expect(page.locator('#wikiRatePartial')).toHaveText('1.92 × 10⁶ s⁻¹');
  await expect(page.locator('#wikiRateBranch')).toHaveText('63.8%');
  await expect(page.locator('.wiki-contents ol ol a')).toHaveCount(12);
  const derivation = page.locator('#wikiDerive');
  await expect(derivation.locator('#wikiD1Lifetime')).toHaveText('332 ± 11 ns');
  await expect(derivation.locator('#wikiD1Branches th')).toHaveText(['³P₀', '³P₁', '³P₂']);
  for (const link of await page.locator('.wiki-contents ol ol a').all()) {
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
