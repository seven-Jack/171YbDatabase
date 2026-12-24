import {test, expect} from '@playwright/test';

async function ready(page) {
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
}

const boxOf = async locator => locator.boundingBox();

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

test('the sidebar copyright is a single fixed, accessible body-level badge that never changes coordinates', async ({page}, testInfo) => {
  await page.goto('./#secLevel');
  await ready(page);
  const foot = page.locator('#docsSidebarFoot');
  const viewport = page.viewportSize();
  await expect(foot).toHaveCount(1);
  await expect(foot).toHaveText('© 太一量生 · 研发-理论部');
  expect(await foot.evaluate(element => element.parentElement === document.body)).toBe(true);
  await expect(page.locator('#docsSidebar #docsSidebarFoot')).toHaveCount(0);
  await expect(page.locator('#pageFooter .footer-bottom')).toContainText('© 太一量生 · 研发-理论部');

  const style = await foot.evaluate(element => {
    const computed = getComputedStyle(element);
    return {
      position: computed.position,
      pointerEvents: computed.pointerEvents,
      fontSize: Number.parseFloat(computed.fontSize),
      color: computed.color,
      backgroundColor: computed.backgroundColor,
      backdropFilter: computed.backdropFilter,
      zIndex: Number(computed.zIndex),
    };
  });
  expect(style.position).toBe('fixed');
  expect(style.pointerEvents).toBe('none');
  expect(style.fontSize).toBeGreaterThanOrEqual(11);
  expect(style.fontSize).toBeLessThanOrEqual(12);
  expect(style.color).toBe('rgb(217, 217, 217)');
  expect(style.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');

  const closed = await boxOf(foot);
  expect(closed.x).toBeCloseTo(0, 1);
  expect(closed.y + closed.height).toBeCloseTo(viewport.height, 1);

  if (testInfo.project.name === 'mobile-390') {
    expect(style.backgroundColor).not.toBe('rgb(52, 49, 49)');
    expect(style.backdropFilter).not.toBe('none');
    expect(closed.width).toBeLessThan(viewport.width / 2);
  } else {
    expect(closed.width).toBeCloseTo(286, 1);
    expect(style.backgroundColor).toBe('rgb(52, 49, 49)');
  }

  const toggle = page.locator('#docsMenuToggle');
  if (await toggle.isVisible()) {
    expect(await toggle.getAttribute('aria-expanded')).toBe('false');
    await expect(foot).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(foot).toBeVisible();
    const open = await boxOf(foot);
    expect(open.x).toBeCloseTo(closed.x, 2);
    expect(open.y).toBeCloseTo(closed.y, 2);
    expect(open.width).toBeCloseTo(closed.width, 2);
    expect(open.height).toBeCloseTo(closed.height, 2);
    const layers = await page.evaluate(() => ({
      foot: Number(getComputedStyle(document.getElementById('docsSidebarFoot')).zIndex),
      sidebar: Number(getComputedStyle(document.getElementById('docsSidebar')).zIndex),
      overlay: Number(getComputedStyle(document.getElementById('docsOverlay')).zIndex),
    }));
    expect(layers.foot).toBeGreaterThan(layers.sidebar);
    expect(layers.foot).toBeGreaterThan(layers.overlay);
    await page.keyboard.press('Escape');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const closedAgain = await boxOf(foot);
    expect(closedAgain.y).toBeCloseTo(closed.y, 2);
  }
});

test('the sidebar scrolls clear of the badge and its last menu item stays clickable', async ({page}) => {
  await page.goto('./#secLevel');
  await ready(page);
  const toggle = page.locator('#docsMenuToggle');
  if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
  for (const toggleButton of await page.locator('#docsSidebar [data-group-toggle]').all()) {
    if (await toggleButton.getAttribute('aria-expanded') !== 'true') await toggleButton.click();
  }
  const scroll = page.locator('#docsSidebar .docs-sidebar-scroll');
  await scroll.evaluate(element => { element.scrollTop = element.scrollHeight; });
  expect(await scroll.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  const lastLink = page.locator('#docsSidebar [data-menu-page="about"] a[href="#updateDiary"]');
  await expect(lastLink).toBeVisible();
  await expect(lastLink).toBeInViewport();
  const footBox = await boxOf(page.locator('#docsSidebarFoot'));
  const lastBox = await boxOf(lastLink);
  expect(lastBox.y + lastBox.height).toBeLessThanOrEqual(footBox.y + 1);
  expect(overlaps(lastBox, footBox)).toBe(false);
  await lastLink.click();
  await expect(page.locator('.docs-page[data-page="about"]')).toBeVisible();
  await expect(page.locator('#updateDiary')).toBeInViewport();
  if (await toggle.isVisible()) await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const footAfter = await boxOf(page.locator('#docsSidebarFoot'));
  expect(footAfter.y).toBeCloseTo(footBox.y, 2);
});

test('the narrow badge leaves bottom page actions usable and is hidden in print', async ({page}, testInfo) => {
  await page.goto('./#secLevel');
  await ready(page);
  if (testInfo.project.name === 'mobile-390') {
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const footerBottom = page.locator('#pageFooter .footer-bottom');
    await expect(footerBottom).toBeInViewport();
    const footBox = await boxOf(page.locator('#docsSidebarFoot'));
    const bottomBox = await boxOf(footerBottom);
    expect(overlaps(bottomBox, footBox)).toBe(false);
    expect(bottomBox.y + bottomBox.height).toBeLessThanOrEqual(footBox.y + 1);
  }
  await page.emulateMedia({media: 'print'});
  await expect(page.locator('#docsSidebarFoot')).toBeHidden();
});
