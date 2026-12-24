import {test, expect} from '@playwright/test';
import {goIndexPage, sidebarLink, openPolarizationDiagram} from './docs-sidebar.js';
import {NAV_GROUPS} from '../../src/ui/nav-config.js';

const color = value => value.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(Number);
const luminance = rgb => {
  const channels = rgb.map(value => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
};
const contrast = (a, b) => {
  const [l1, l2] = [luminance(color(a)), luminance(color(b))].sort((x, y) => y - x);
  return (l1 + .05) / (l2 + .05);
};

async function ready(page) {
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
}

test('the sidebar exposes six two-level groups, collapses independently and keeps one page visible', async ({page}) => {
  await page.goto('./');
  await ready(page);
  const menuToggle = page.locator('#docsMenuToggle');
  if (await menuToggle.isVisible()) await menuToggle.click();
  const navigation = page.locator('#docsSidebar');
  await expect(navigation.locator('[data-page-link]')).toHaveText(['原子图谱', '原子数据库', '计算工具', '原子物理 Wiki', '方法与文献', '关于项目']);
  const levels = navigation.locator('[data-menu-page="levels"]');
  const tools = navigation.locator('[data-menu-page="tools"]');
  await expect(levels).toHaveAttribute('data-expanded', 'true');
  await expect(levels.locator('[data-group-toggle]')).toHaveAttribute('aria-expanded', 'true');
  await expect(levels.locator('[data-group-items]')).toBeVisible();
  await expect(tools).toHaveAttribute('data-expanded', 'false');
  await expect(tools.locator('[data-group-items]')).toBeHidden();

  await levels.locator('[data-group-toggle]').click();
  await expect(levels).toHaveAttribute('data-expanded', 'false');
  await expect(levels.locator('[data-group-items]')).toBeHidden();
  await expect(tools.locator('[data-group-items]')).toBeHidden();
  await tools.locator('[data-group-toggle]').click();
  await expect(tools.locator('[data-group-items]')).toBeVisible();
  await expect(page.locator('.docs-page:visible')).toHaveCount(1);

  await sidebarLink(page, '[data-page-link="properties"]').click();
  await expect(page.locator('.docs-page[data-page="properties"]')).toBeVisible();
  await expect(page.locator('.docs-page:visible')).toHaveCount(1);
  await expect(navigation.locator('[data-menu-page="properties"] [data-group-toggle]')).toHaveAttribute('aria-expanded', 'true');
  await expect(navigation.locator('[data-page-link="properties"]')).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('原子数据库');
  await expect(page.locator('#docsPager a[rel="next"]')).toContainText('计算工具');
});

test('every TOC entry opens its declared page and target', async ({page}) => {
  await page.goto('./');
  await ready(page);
  for (const group of NAV_GROUPS) {
    for (const item of group.items) {
      const destination = item.page ?? group.id;
      await sidebarLink(page, `[data-menu-page="${group.id}"] a[href="${item.href}"]`).click();
      await expect(page.locator(`.docs-page[data-page="${destination}"]`)).toBeVisible();
      await expect(page.locator(item.href)).toBeInViewport();
      expect(new URL(page.url()).hash).toBe(item.href);
    }
  }
  await expect(page.locator('.docs-page:visible')).toHaveCount(1);
});

test('global search groups real records and supports keyboard, suggestions and no-result states', async ({page}) => {
  await page.goto('./#secLevel');
  await ready(page);
  if (await page.locator('#docsMenuToggle').isVisible()) await page.locator('#docsMenuToggle').click();
  const input = page.locator('#docsSearch');
  const focusSearch = async () => {
    const menuToggle = page.locator('#docsMenuToggle');
    if (await menuToggle.isVisible() && await menuToggle.getAttribute('aria-expanded') !== 'true') await menuToggle.click();
    await input.focus();
  };
  await page.keyboard.press('/');
  await expect(input).toBeFocused();
  await expect(page.locator('#docsSearchResults .docs-search-empty')).toContainText('试试');
  await expect(page.locator('#docsSearchResults .docs-search-suggestions button')).toHaveCount(5);

  await input.fill('寿命');
  await expect(page.locator('#docsSearchResults')).toBeVisible();
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#docsSearchResults .docs-search-group-label').first()).toContainText('数据库记录');
  await expect(page.locator('#docsSearchResults .docs-search-group-label').nth(1)).toContainText('Wiki 专题');
  await expect(page.locator('#docsSearchResults [role="option"]').first()).toHaveAttribute('aria-selected', 'true');
  const first = page.locator('#docsSearchResults [role="option"]').first();
  await expect(first).toContainText('寿命与衰变');
  await first.click();
  await expect(page).toHaveURL(/#lifetime-/);
  await expect(page.locator('.docs-page[data-page="properties"]')).toBeVisible();
  await expect(page.locator('#docsSearchResults')).toBeHidden();

  await focusSearch();
  await input.fill('zzzz-no-such-record');
  await expect(page.locator('#docsSearchResults')).toBeVisible();
  await expect(page.locator('#docsSearchResults .docs-search-empty')).toContainText('没有找到');
  await expect(input).toHaveAttribute('aria-expanded', 'false');
  await input.press('Escape');
  await expect(page.locator('#docsSearchResults')).toBeHidden();

  await page.keyboard.press('Control+K');
  await expect(input).toBeFocused();
  await input.fill('魔幻');
  await input.press('Enter');
  await expect(page).toHaveURL(/#property-magic-/);
  await expect(page.locator('#pagePolarizability')).toBeVisible();
});

test('old deep links, page links and browser history resolve to the owning page', async ({page}) => {
  await page.goto('./#pageDatabaseBasics');
  await ready(page);
  await expect(page.locator('[data-page="properties"]')).toBeVisible();
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('基础数据');

  await page.goto('./#secRabi');
  await expect(page.locator('[data-page="tools"]')).toBeVisible();
  await expect(page.locator('#secRabi')).toBeVisible();
  await expect(page.locator('#docsBreadcrumbCurrent')).toHaveText('Rabi 计算');
  await page.goBack();
  await expect(page.locator('[data-page="properties"]')).toBeVisible();
  await page.goForward();
  await expect(page.locator('[data-page="tools"]')).toBeVisible();

  await page.goto('./#lifetime-yb171-6s6p-1p1');
  await expect(page.locator('#lifetime-yb171-6s6p-1p1')).toBeInViewport();
  await expect(page.locator('[data-page="properties"]')).toBeVisible();
  await page.goto('./#wikiGyromagnetic');
  await expect(page.locator('[data-page="wiki"]')).toBeVisible();
  await expect(page.locator('#wikiGyromagneticTitle')).toBeVisible();
  await page.goto('./#updateDiary');
  await expect(page.locator('[data-page="about"]')).toBeVisible();
  await expect(page.locator('#developmentUpdateList > li')).toHaveCount(16);
});

test('database quick tags open the requested comparison tab without losing the page', async ({page}) => {
  await page.goto('./#pageProperties');
  await ready(page);
  const tags = page.locator('.docs-quick-tags a');
  await expect(tags).toHaveCount(4);
  await tags.filter({hasText: '里德堡跃迁'}).click();
  await expect(page.locator('[data-page="properties"]')).toBeVisible();
  await expect(page.locator('#data-tab-rydberg')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#tab-rydberg')).toBeVisible();
  await expect(page.locator('#pageIndex')).toBeInViewport();
  await page.locator('.docs-quick-tags a[data-database-tab="defects"]').click();
  await expect(page.locator('#data-tab-defects')).toHaveAttribute('aria-selected', 'true');
});

test('atlas selection carries the same transition, channel and Rabi result across pages', async ({page}) => {
  await page.goto('./#secLevel');
  await ready(page);
  const line = page.locator('#levelDiagram .transition-line[data-id="T2"]');
  await line.click();
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await expect(page.locator('#atlasSelectionDetails')).toContainText('T2');
  await openPolarizationDiagram(page);
  await expect(page.locator('[data-page="tools"]')).toBeVisible();
  await expect(page.getByTestId('current-context').locator('strong')).toContainText('T2 ·');
  await expect(page.locator('#toolsContext')).toContainText('T2');
  const result = await page.locator('#rabiResult strong').textContent();
  expect(result).not.toBe('—');
  const power = await page.locator('#rpCalcP').inputValue();
  const waist = await page.locator('#rpCalcW').inputValue();

  await goIndexPage(page);
  await expect(page.locator('[data-page="properties"]')).toBeVisible();
  await sidebarLink(page, '[data-page-link="tools"]').click();
  await expect(page.locator('[data-page="tools"]')).toBeVisible();
  await expect(page.getByTestId('current-context').locator('strong')).toContainText('T2 ·');
  await expect(page.locator('#toolsContext')).toContainText('T2');
  await expect(page.locator('#rabiResult strong')).toHaveText(result);
  await expect(page.locator('#rpCalcP')).toHaveValue(power);
  await expect(page.locator('#rpCalcW')).toHaveValue(waist);
  await expect(page.locator('#selectionContext')).toHaveAttribute('data-selection-transition', 'T2');
});

test('the atlas is a light canvas in light and dark system preferences with accessible line contrast', async ({page}) => {
  await page.goto('./#secLevel');
  await ready(page);
  const wrap = page.locator('.original-diagram-wrap');
  await expect(wrap).toHaveCSS('color-scheme', 'light');
  await expect(wrap).toHaveCSS('background-color', 'rgb(246, 248, 250)');
  await expect(page.locator('#atlasViewport')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(page.locator('#levelDiagram')).toHaveCSS('background-color', 'rgb(255, 255, 255)');

  const contrasts = await page.locator('#levelDiagram .trans-main-line').evaluateAll(lines => lines.map(line => {
    const rgb = value => value.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(Number);
    const lum = values => {
      const c = values.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
      return .2126 * c[0] + .7152 * c[1] + .0722 * c[2];
    };
    const a = lum(rgb(getComputedStyle(line).stroke)), b = lum([255, 255, 255]);
    return (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  }));
  expect(contrasts.length).toBeGreaterThan(0);
  expect(Math.min(...contrasts)).toBeGreaterThanOrEqual(3);

  // Wavelength labels use the same ink as the lines, with full text contrast.
  expect(Math.min(...contrasts)).toBeGreaterThanOrEqual(4.5);
  await expect(page.locator('#levelDiagram .wavelength-label').first()).toHaveCSS('font-family', /system-ui|SF Pro|ui-sans-serif/);
  await expect(page.locator('#atlasZoom, #atlasFilters > summary').first()).toHaveCSS('color-scheme', 'light');

  await page.emulateMedia({colorScheme: 'dark'});
  await expect(wrap).toHaveCSS('background-color', 'rgb(246, 248, 250)');
  await expect(page.locator('#atlasViewport')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(wrap).toHaveCSS('color-scheme', 'light');

  const target = page.locator('#levelDiagram .transition-line[data-id="T2"] .trans-main-line').first();
  const baseWidth = Number.parseFloat(await target.evaluate(line => getComputedStyle(line).strokeWidth));
  await page.locator('#levelDiagram .transition-line[data-id="T2"]').hover();
  await expect.poll(() => target.evaluate(line => Number.parseFloat(getComputedStyle(line).strokeWidth))).toBeGreaterThan(baseWidth);
  await page.locator('#levelDiagram .transition-line[data-id="T7"]').focus();
  await expect(page.locator('#levelDiagram .transition-line[data-id="T7"]')).toBeFocused();
});

test('the main plot keeps wavelength ink and non-color cues when changing selection', async ({page}) => {
  await page.goto('./#secLevel');
  await ready(page);
  const svg = page.locator('#levelDiagram');
  await expect(page.locator('#atlasSpectrumNote')).toHaveCount(0);
  await expect(svg).not.toHaveAttribute('aria-describedby', /.+/);
  await expect(page.locator('#secLevel')).not.toContainText('线色为波长近似色');
  await expect(svg).toHaveAccessibleName(/能级与跃迁图/);
  const readInk = () => svg.locator('.transition-line').evaluateAll(lines => Object.fromEntries(lines.map(line => {
    const segment = getComputedStyle(line.querySelector('.trans-main-line'));
    const label = line.querySelector('.wavelength-label');
    return [line.dataset.id, {
      stroke: segment.stroke,
      label: getComputedStyle(label).fill,
      dash: segment.strokeDasharray,
    }];
  })));
  const ink = await readInk();
  expect(ink.T1.stroke).toBe('rgb(67, 18, 128)'); // 398.91 nm, violet
  expect(ink.T2.stroke).toBe('rgb(60, 128, 18)'); // 555.80 nm, green
  expect(ink.T3.stroke).toBe('rgb(128, 100, 18)'); // 578.42 nm, dark yellow
  expect(ink.T3.dash).not.toBe('none');
  expect(ink.T5.stroke).toBe('rgb(83, 96, 112)'); // IR
  expect(ink['NS-65-F32'].stroke).toBe(ink.T5.stroke); // UV
  expect(new Set(['T1', 'T2', 'T3', 'T4', 'T6', 'T7'].map(id => ink[id].stroke)).size).toBe(6);
  for (const {stroke, label} of Object.values(ink)) expect(label).toBe(stroke);

  const clock = svg.getByRole('button', {name: /T3.*578\.4/});
  await clock.press('Enter');
  await expect(clock).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#atlasMfPolSeg [data-pol="sigmap"]').click();
  await expect(page.locator('#selectionContext [data-selection-channel]')).toContainText('σ⁺');
  expect(await readInk()).toEqual(ink);
});

test('narrow screens use a drawer while search and the light atlas stay usable', async ({page}, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile-390');
  await page.goto('./#secLevel');
  await ready(page);
  const toggle = page.locator('#docsMenuToggle');
  const sidebar = page.locator('#docsSidebar');
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(sidebar).toHaveAttribute('inert', '');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(sidebar).not.toHaveAttribute('inert', '');
  await page.locator('[data-menu-page="properties"] [data-group-toggle]').click();
  await expect(page.locator('[data-menu-page="properties"] [data-group-items]')).toBeVisible();
  await page.locator('[data-page-link="properties"]').click();
  await expect(page.locator('[data-page="properties"]')).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await toggle.click();
  const input = page.locator('#docsSearch');
  await input.fill('65S');
  await expect(page.locator('#docsSearchResults .docs-search-group-label').first()).toContainText('数据库记录');
  await page.locator('#docsSearchResults [role="option"]').first().click();
  await expect(page.locator('.docs-page:visible')).toHaveCount(1);
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');

  await page.goto('./#secLevel');
  await expect(page.locator('#atlasViewport')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth === document.documentElement.clientWidth)).toBe(true);
});
