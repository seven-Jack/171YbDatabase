import { test, expect } from '@playwright/test';

const lineFor = (page, id) => page.locator(`#levelDiagram .transition-line[data-id="${id}"]`);

async function ready(page) {
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
  await expect(page.locator('#levelDiagram .transition-line')).toHaveCount(8);
}

async function pick(page, id, key = 'Enter') {
  const line = lineFor(page, id);
  await line.scrollIntoViewIfNeeded();
  await line.focus();
  await page.keyboard.press(key);
  await expect(line).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#atlasMfContext')).toContainText(id);
  await expect(page.locator('#atlasSelectionDetails')).toContainText(id);
  await expect(page.locator('#levelDiagram .transition-line[aria-pressed="true"]')).toHaveCount(1);
}

test.beforeEach(async ({ page }) => {
  await page.goto('./#secLevel');
  await ready(page);
});

test('two selected transitions refresh the mF diagram and the data panel in place', async ({ page }) => {
  await pick(page, 'T2');
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await expect(page.locator('.docs-page[data-page="tools"]')).toBeHidden();
  await expect(page.locator('#atlasMfDiagram svg')).toBeVisible();
  const t2Details = await page.locator('#atlasSelectionDetails').innerText();
  expect(t2Details).toContain('555.8');
  expect(t2Details).toContain('³P₁');

  await pick(page, 'T3', ' ');
  await expect(page.locator('#atlasMfDiagram svg')).toBeVisible();
  const t3Details = await page.locator('#atlasSelectionDetails').innerText();
  expect(t3Details).not.toBe(t2Details);
  expect(t3Details).toContain('578.4');
  expect(t3Details).toContain('³P₀');
  await expect(page.locator('#atlasMfDiagram svg')).toHaveAttribute('aria-label', /¹S₀ → ³P₀/);
  await expect(page).not.toHaveURL(/#polarizationDiagram$/);

  // A channel chosen in the rail keeps its details consistent without leaving the atlas.
  await page.locator('#atlasMfPolSeg [data-pol="sigmap"]').click();
  await expect(page.locator('#atlasMfRule')).toContainText('+1');
  const channel = page.locator('#atlasMfDiagram [role="button"][data-channel-key]').first();
  await channel.scrollIntoViewIfNeeded();
  const channelBox = await channel.boundingBox();
  await page.mouse.click(channelBox.x + channelBox.width / 2, channelBox.y + channelBox.height / 2);
  await expect(page.locator('#atlasMfContext')).toContainText('σ⁺');
  await expect(page.locator('#atlasSelectionDetails')).toContainText('当前通道');
  await expect(page.locator('#atlasSelectionDetails')).toContainText('mF=');
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();

  // The same selection remains available through the existing workspace deep link.
  await page.evaluate(() => { location.hash = '#polarizationDiagram'; });
  await expect(page.locator('.docs-page[data-page="tools"]')).toBeVisible();
  await expect(page.locator('#selectionContext')).toHaveAttribute('data-selection-transition', 'T3');
});

test('hovering a transition line shows no floating card and keeps its accessible name', async ({ page }) => {
  const line = lineFor(page, 'T2');
  await line.scrollIntoViewIfNeeded();
  await line.hover();
  await expect(page.locator('#tooltip')).not.toHaveClass(/show/);
  await expect(line).not.toHaveAttribute('title');
  await expect(line.locator('title')).toHaveCount(0);
  await expect(line).toHaveAccessibleName(/T2/);

  const channel = page.locator('#atlasMfDiagram [role="button"][data-channel-key]').first();
  await channel.scrollIntoViewIfNeeded();
  const channelBox = await channel.boundingBox();
  await page.mouse.move(channelBox.x + channelBox.width / 2, channelBox.y + channelBox.height / 2);
  await expect(page.locator('#tooltip')).not.toHaveClass(/show/);
});

test('desktop keeps the main diagram left and the mF/data rail right', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1440', 'Checks the wide desktop two-column layout.');
  await pick(page, 'T2');
  const main = await page.locator('.atlas-merged-main').boundingBox();
  const mf = await page.locator('#atlasMfPanel').boundingBox();
  const details = await page.locator('#atlasSelectionPanel').boundingBox();
  expect(main && mf && details).toBeTruthy();
  expect(mf.x).toBeGreaterThan(main.x + main.width - 1);
  expect(details.x).toBeGreaterThan(main.x + main.width - 1);
  expect(details.y).toBeGreaterThan(mf.y + mf.height - 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(await page.evaluate(() => {
    const svg = document.querySelector('#atlasMfDiagram svg').getBoundingClientRect();
    const wrap = document.querySelector('#atlasMfDiagram').getBoundingClientRect();
    return svg.right <= wrap.right + 1 && svg.left >= wrap.left - 1;
  })).toBe(true);
});

test('narrow screens stack main diagram, mF diagram and data without horizontal overflow', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name === 'desktop-1440', 'Checks the stacked narrow layouts.');
  await pick(page, 'T2');
  await expect(page.locator('#atlasMfPanel')).toBeVisible();
  const main = await page.locator('.atlas-merged-main').boundingBox();
  const mf = await page.locator('#atlasMfPanel').boundingBox();
  const details = await page.locator('#atlasSelectionPanel').boundingBox();
  expect(main && mf && details).toBeTruthy();
  expect(mf.y).toBeGreaterThanOrEqual(main.y + main.height - 1);
  expect(details.y).toBeGreaterThanOrEqual(mf.y + mf.height - 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(await page.evaluate(() => {
    const svg = document.querySelector('#atlasMfDiagram svg').getBoundingClientRect();
    const wrap = document.querySelector('#atlasMfDiagram').getBoundingClientRect();
    return svg.right <= wrap.right + 1 && svg.left >= wrap.left - 1;
  })).toBe(true);
});
