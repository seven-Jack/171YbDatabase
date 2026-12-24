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
  await expect(page.locator('#atlasMfContext')).toHaveCount(0);
  await expect(page.locator('#atlasSelectionDetails')).toContainText(id);
  await expect(page.locator('#levelDiagram .transition-line[aria-pressed="true"]')).toHaveCount(1);
}

test.beforeEach(async ({ page }) => {
  await page.goto('./#secLevel');
  await ready(page);
});

test('the default and energy-level entry lead directly to the atlas controls', async ({ page }) => {
  for (const route of ['./#secLevel', './']) {
    await page.goto(route);
    await ready(page);
    await expect(page.getByRole('heading', { level: 1, name: '能级与跃迁' })).toBeInViewport();
    await expect(page.getByRole('form', { name: '里德堡跃迁选择' })).toBeInViewport({ ratio: 1 });
    await expect(page.locator('.page-header, .header-facts, .hero-actions, #guideInvite')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '新手向导' })).toHaveCount(0);
  }
});

test('the selection strip comes before the branch form and diagram in visual, DOM and keyboard order', async ({ page }) => {
  const section = page.locator('#secLevel');
  const strip = section.getByRole('complementary', { name: '当前计算对象' });
  const form = section.getByRole('form', { name: '里德堡跃迁选择' });
  const main = section.locator('.atlas-merged-main');
  await expect(strip).toBeInViewport({ ratio: 1 });
  await expect(form).toBeInViewport({ ratio: 1 });
  const order = await strip.evaluate(el => [
    el.nextElementSibling.id,
    el.nextElementSibling.nextElementSibling.querySelector('svg').id,
  ]);
  expect(order).toEqual(['rydbergSelection', 'levelDiagram']);
  const [stripBounds, formBounds, mainBounds] = await Promise.all([
    strip.boundingBox(), form.boundingBox(), main.boundingBox(),
  ]);
  expect(stripBounds.y + stripBounds.height).toBeLessThanOrEqual(formBounds.y);
  expect(formBounds.y + formBounds.height).toBeLessThan(mainBounds.y);

  await section.focus();
  await page.keyboard.press('Tab');
  await expect(strip.getByRole('button')).toBeFocused();
  await page.keyboard.press('Escape');
  const diagramControl = main.locator('#atlasFilters > summary:visible, [data-fstrength="all"]:visible');
  await expect(form.locator('#rydbergFp')).toHaveCount(0);
  await expect(form.locator('select')).toHaveCount(0);
  await expect(form).not.toContainText('末态 F′');
  for (const control of [form.locator('#rydbergN'), form.locator('#rydbergNu'), diagramControl.first()]) {
    await page.keyboard.press('Tab');
    await expect(control).toBeFocused();
  }
});

test('the selection strip sticks below the live header and leaves atlas deep links usable', async ({ page, hasTouch }) => {
  const strip = page.locator('#selectionContext');
  const trigger = strip.locator('[data-selection-trigger]');
  const panel = page.locator('#selectionContextPanel');
  await expect(strip).toHaveCount(1);
  await expect(trigger).toBeInViewport({ ratio: 1 });
  const header = page.locator('#docsTopbar:visible, .docs-breadcrumbs').first();
  const headerBottom = async () => {
    const rect = await header.boundingBox();
    return rect.y + rect.height;
  };
  expect((await strip.boundingBox()).y).toBeGreaterThan(await headerBottom());
  if (!hasTouch) {
    await trigger.hover();
    await expect(panel).toBeHidden();
  }

  const expectStuck = async () => {
    await expect.poll(async () => Math.abs((await strip.boundingBox()).y - await headerBottom())).toBeLessThan(1);
    await expect(trigger).toBeInViewport({ ratio: 1 });
  };
  const expectUncovered = async locator => {
    const rect = await locator.boundingBox();
    const overlay = await strip.boundingBox();
    expect(rect.y).toBeGreaterThanOrEqual(overlay.y + overlay.height);
    expect(await locator.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })).toBe(true);
  };
  const branchInput = page.locator('#rydbergN');
  await branchInput.evaluate(input => {
    const strip = document.getElementById('selectionContext');
    const stickyBottom = parseFloat(getComputedStyle(strip).top) + strip.offsetHeight;
    const top = input.getBoundingClientRect().top - stickyBottom + input.offsetHeight / 2;
    window.scrollBy({ top, behavior: 'instant' });
  });
  await expectStuck();
  await trigger.press('Space');
  await expect(panel).toBeVisible();
  for (const link of await panel.getByRole('link').all()) {
    await page.keyboard.press('Tab');
    await expect(link).toBeFocused();
  }
  await page.keyboard.press('Tab');
  await expect(branchInput).toBeFocused();
  await expect(panel).toBeHidden();
  await expectUncovered(branchInput);

  for (const [target, control] of [
    ['rydbergSelection', '#rydbergN'],
    ['levelDiagram', '#levelDiagram'],
    ['atlasMfPanel', '#atlasMfPolSeg [data-pol="sigmap"]'],
    ['atlasMfCoefficients', '#atlasMfCoefficientTitle'],
    ['atlasSelectionPanel', '#atlasSelectionTitle'],
    ['ryd65HyperfineData', '#ryd65HyperfineData > summary'],
  ]) {
    await page.goto('about:blank');
    await page.goto('./#' + target);
    await ready(page);
    if (target !== 'rydbergSelection') await expectStuck();
    await expectUncovered(page.locator(control));
  }

  await header.evaluate(el => el.style.minHeight = '84px');
  await expectStuck();
  if (hasTouch) await trigger.tap();
  else await trigger.click();
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('link', { name: /调整 mF 通道/ })).toBeInViewport();
  const bounds = await panel.boundingBox();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(page.viewportSize().width);
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  const summary = page.locator('#ryd65HyperfineData > summary');
  const details = page.locator('#ryd65HyperfineData');
  await summary.evaluate(el => el.scrollIntoView({ block: 'start' }));
  await expectUncovered(summary);
  await expect(details).toHaveAttribute('open', '');
  await summary.click();
  await expect(details).not.toHaveAttribute('open', '');
  await summary.click();
  await expect(details).toHaveAttribute('open', '');

  // Once the atlas boundary scrolls up, the strip moves out with its section.
  await page.locator('#pageFooter').evaluate(el => {
    el.style.minHeight = '100vh';
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  });
  const atlasBounds = await page.locator('#secLevel').boundingBox();
  const stripBounds = await strip.boundingBox();
  expect(stripBounds.y + stripBounds.height).toBeLessThanOrEqual(atlasBounds.y + atlasBounds.height + 1);
  expect(stripBounds.y).toBeLessThan(await headerBottom());
});

test('two selected transitions refresh the mF diagram and the data panel in place', async ({ page }) => {
  const strip = page.locator('#selectionContext');
  await pick(page, 'T2');
  await expect(strip).toHaveAttribute('data-selection-transition', 'T2');
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await expect(page.locator('.docs-page[data-page="tools"]')).toBeHidden();
  await expect(page.locator('#atlasMfDiagram svg')).toBeVisible();
  const t2Details = await page.locator('#atlasSelectionDetails').innerText();
  expect(t2Details).toContain('555.8');
  expect(t2Details).toContain('³P₁');

  await pick(page, 'T3', ' ');
  await expect(strip).toHaveAttribute('data-selection-transition', 'T3');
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
  await expect(page.locator('#atlasSelectionDetails')).toContainText('当前通道');
  await expect(page.locator('#atlasSelectionDetails')).toContainText('mF=');
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await expect(strip.locator('[data-selection-channel]')).toContainText('σ⁺');
  await expect(strip).toHaveAttribute('data-selection-mode', 'explicit');

  for (const [hash, module] of [['#polarizationDiagram', 'tools'], ['#wikiLifetime', 'wiki'], ['#secData', 'properties']]) {
    await page.evaluate(hash => { location.hash = hash; }, hash);
    await expect(page.locator(`.docs-page[data-page="${module}"]`)).toBeVisible();
    await expect(strip).toBeHidden();
    await page.goBack();
    await expect(strip).toBeVisible();
  }
  await expect(strip).toHaveAttribute('data-selection-transition', 'T3');
  await expect(strip).toHaveAttribute('data-selection-mode', 'explicit');
  await expect(strip.locator('[data-selection-channel]')).toContainText('σ⁺');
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

test('hovering an energy level shows no card or native title but focus and click still open it', async ({ page }) => {
  const level = page.locator('#levelDiagram .core-level-group[data-term="¹S₀"]').first();
  const levelLabel = level.locator('.core-level-label');
  await level.scrollIntoViewIfNeeded();
  await levelLabel.hover();
  await page.waitForTimeout(500);
  await expect(page.locator('#hfsPanel')).not.toHaveClass(/active/);
  await expect(level).not.toHaveAttribute('title');
  await expect(level.locator('title')).toHaveCount(0);
  await expect(level).toHaveAttribute('aria-label', /¹S₀，能级与超精细结构/);
  await expect(level).toHaveAttribute('aria-controls', 'hfsPanel');

  // A mouse click still focuses the level and opens its panel.
  await levelLabel.click();
  await expect(page.locator('#hfsPanel')).toHaveClass(/active/);
  await expect(level).toBeFocused();

  // Keyboard focus moves the same panel between levels; Escape closes it.
  await page.keyboard.press('Escape');
  await expect(page.locator('#hfsPanel')).not.toHaveClass(/active/);
  const otherLevel = page.locator('#levelDiagram .core-level-group[data-term="³P₀"]').first();
  await otherLevel.focus();
  await expect(page.locator('#hfsPanel')).toHaveClass(/active/);
  await expect(otherLevel).toBeFocused();
});

test('both merged diagrams expand with the page instead of scrolling inside', async ({ page }) => {
  await pick(page, 'T2');
  const layout = await page.evaluate(() => {
    const metric = selector => {
      const el = document.querySelector(selector);
      const style = getComputedStyle(el);
      return {
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        overflowX: style.overflowX,
        overflowY: style.overflowY,
      };
    };
    const box = selector => {
      const rect = document.querySelector(selector).getBoundingClientRect();
      return {left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom, width: rect.width, height: rect.height};
    };
    const viewport = document.querySelector('#atlasViewport').getBoundingClientRect();
    const mfWrap = document.querySelector('#atlasMfDiagram').getBoundingClientRect();
    const chrome = selector => {
      const style = getComputedStyle(document.querySelector(selector));
      return {
        background: style.backgroundColor,
        borderTop: style.borderTopWidth,
        borderLeft: style.borderLeftWidth,
        borderRight: style.borderRightWidth,
        borderBottom: style.borderBottomWidth,
        padding: style.padding,
        paddingTop: style.paddingTop,
        paddingRight: style.paddingRight,
        paddingBottom: style.paddingBottom,
        paddingLeft: style.paddingLeft,
        radius: style.borderTopLeftRadius,
      };
    };
    const escaped = (root, area) => [...root.querySelectorAll('text')]
      .map(node => ({text: node.textContent.trim(), rect: node.getBoundingClientRect()}))
      .filter(({rect}) => rect.right > area.right + 1 || rect.left < area.left - 1 || rect.bottom > area.bottom + 1 || rect.top < area.top - 1)
      .map(({text}) => text);
    return {
      mainMetric: metric('.atlas-merged-main'),
      mfPanelMetric: metric('#atlasMfPanel'),
      selectionMetric: metric('#atlasSelectionPanel'),
      viewport: metric('#atlasViewport'),
      mfWrap: metric('#atlasMfDiagram'),
      mainBox: box('.atlas-merged-main'),
      selectionBox: box('#atlasSelectionPanel'),
      mainSvg: box('#levelDiagram'),
      mfSvg: box('#atlasMfDiagram svg'),
      mfPanel: box('#atlasMfPanel'),
      bottomPadding: box('.original-diagram-wrap').bottom - box('#atlasViewport').bottom,
      mainOutside: escaped(document.querySelector('#levelDiagram'), viewport),
      mfOutside: escaped(document.querySelector('#atlasMfDiagram'), mfWrap),
      parityLabels: [...document.querySelectorAll('#levelDiagram .diagram-column-parity')].map(node => node.textContent.trim()),
      container: box('.atlas-merged-layout'),
      containerStyle: chrome('.atlas-merged-layout'),
      mfChrome: chrome('.atlas-mf-panel'),
      selectionChrome: chrome('.atlas-selection-panel'),
      sources: box('#atlasSourceIndex'),
      page: {
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        innerWidth,
        innerHeight,
      },
    };
  });

  const wide = await page.evaluate(() => {
    const cols = getComputedStyle(document.querySelector('.atlas-merged-grid')).gridTemplateColumns;
    return cols.trim().split(/\s+/).length >= 2;
  });
  for (const region of [layout.mainMetric, layout.mfPanelMetric, layout.selectionMetric, layout.viewport, layout.mfWrap]) {
    expect(region.overflowX).toBe('visible');
    expect(region.overflowY).toBe('visible');
    expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth + 1);
    expect(region.scrollHeight).toBeLessThanOrEqual(region.clientHeight + 1);
  }
  // The main diagram always stays above the mF component diagram in one column,
  // with the same width and no overlap.
  expect(layout.mfPanel.top).toBeGreaterThanOrEqual(layout.mainBox.bottom + 16);
  expect(Math.abs(layout.mfPanel.left - layout.mainBox.left)).toBeLessThanOrEqual(1);
  expect(Math.abs(layout.mfPanel.width - layout.mainBox.width)).toBeLessThanOrEqual(1);
  if (wide) {
    // Wide layouts read main + mF on the left and data top-aligned on the right.
    expect(layout.selectionBox.left).toBeGreaterThanOrEqual(layout.mainBox.right + 8);
    expect(Math.abs(layout.selectionBox.top - layout.mainBox.top)).toBeLessThanOrEqual(1);
    expect(layout.selectionBox.width).toBeGreaterThanOrEqual(340);
  } else {
    // The frame stacks main → mF → data at the same column width.
    expect(layout.selectionBox.top).toBeGreaterThanOrEqual(layout.mfPanel.bottom + 16);
    expect(Math.abs(layout.selectionBox.left - layout.mainBox.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(layout.selectionBox.width - layout.mainBox.width)).toBeLessThanOrEqual(1);
  }
  // The main SVG keeps its 820×760 viewBox ratio instead of a fixed pixel height.
  expect(Math.abs(layout.mainSvg.width / layout.mainSvg.height - 820 / 760)).toBeLessThan(0.02);
  expect(layout.mainOutside).toEqual([]);
  expect(layout.mfOutside).toEqual([]);
  expect(layout.parityLabels.length).toBeGreaterThan(0);
  expect(layout.parityLabels.join(' ')).toContain('宇称');
  await expect(page.locator('.original-diagram-wrap .original-legend')).toHaveCount(0);
  expect(layout.bottomPadding).toBeLessThan(20);
  expect(layout.mfSvg.left).toBeGreaterThanOrEqual(layout.mfPanel.left);
  expect(layout.mfSvg.right).toBeLessThanOrEqual(layout.mfPanel.right);
  // Only the page itself scrolls.
  expect(layout.page.scrollWidth).toBeLessThanOrEqual(layout.page.innerWidth + 1);
  expect(layout.page.scrollHeight).toBeGreaterThan(layout.page.innerHeight);

  // The three blocks share one framed container instead of three separate cards.
  expect(layout.containerStyle.borderTop).toBe('1px');
  expect(layout.containerStyle.radius).not.toBe('0px');
  expect(parseFloat(layout.containerStyle.padding)).toBe(16);
  expect(layout.mfChrome.background).toBe('rgba(0, 0, 0, 0)');
  expect(layout.selectionChrome.background).toBe('rgba(0, 0, 0, 0)');
  expect(layout.mfChrome.borderTop).toBe('1px');
  expect(layout.mfChrome.borderRight).toBe('0px');
  expect(layout.mfChrome.borderBottom).toBe('0px');
  expect(layout.mfChrome.paddingTop).toBe('14px');
  expect(layout.mfChrome.paddingRight).toBe('0px');
  expect(layout.mfChrome.paddingBottom).toBe('0px');
  expect(layout.selectionChrome.borderTop).toBe(wide ? '0px' : '1px');
  expect(layout.selectionChrome.borderLeft).toBe(wide ? '1px' : '0px');
  expect(layout.selectionChrome.paddingTop).toBe(wide ? '0px' : '16px');
  // The source index closes the shared frame and spans both columns.
  expect(layout.sources.width).toBeGreaterThan(layout.mainSvg.width);
  expect(Math.abs(layout.sources.width - (layout.container.width - 34))).toBeLessThanOrEqual(2);
  expect(layout.sources.bottom).toBeLessThanOrEqual(layout.container.bottom + 1);
});

test('selected data is a compact key/value table with per-level and per-field rows', async ({ page }) => {
  const panel = page.locator('#atlasSelectionDetails');
  await pick(page, 'T2');
  const fields = panel.locator('table.atlas-field-table tbody tr');
  const levels = panel.locator('table.atlas-level-table tbody tr');
  await expect(fields).toHaveCount(9);
  await expect(levels).toHaveCount(2);
  for (const row of [await levels.nth(0), await levels.nth(1), await fields.nth(0), await fields.nth(8)]) {
    await expect(row.locator('th[scope="row"]')).toHaveCount(1);
    await expect(row.locator('td')).toHaveCount(1);
  }
  await expect(levels.nth(0)).toContainText('初态');
  await expect(levels.nth(0)).toContainText('¹S₀');
  await expect(levels.nth(1)).toContainText('末态');
  await expect(levels.nth(1)).toContainText('17992.06126 cm⁻¹');
  const wavelength = fields.filter({hasText: '真空重心波长'});
  await expect(wavelength).toContainText('555.80069 nm');
  await expect(wavelength).toContainText('±');
  await expect(wavelength.locator('.diagram-source-marks a')).toHaveAttribute('href', '#diagram-source-ref-01');
  await expect(wavelength.locator('.diagram-source-marks a')).toHaveText('[1]');
  await expect(panel).toContainText('矩阵元约定');
  await expect(panel).not.toContainText('默认选当前 F 对与偏振内最强允许通道');
  await expect(page.locator('#atlasSourceIndex')).toBeVisible();
  await expect(page.locator('#atlasSourceIndex')).toContainText('[1]');
  await expect(page.locator('#atlasSourceIndex')).toContainText('Kroeze');

  await pick(page, 'T3', ' ');
  await expect(panel).toContainText('578.41958 nm');
  const oscillator = fields.filter({hasText: '振子强度'});
  await expect(oscillator).toHaveAttribute('data-missing', 'true');
  await expect(oscillator).toContainText('未提供');
  await expect(oscillator.locator('td')).toHaveCount(1);
  await expect(panel.locator('table.atlas-kv-table')).toHaveCount(2);
  const dipole = fields.filter({hasText: '约化矩阵元'});
  await expect(dipole.locator('.diagram-source-marks a')).toHaveAttribute('href', '#diagram-source-internal-t3-20260908');
  await expect(dipole.locator('.diagram-source-marks a')).toHaveText('[34]');
  await expect(page.locator('#atlasSourceIndex')).toContainText('[34]');
});

test('source superscripts open the bibliography and follow the selected transition', async ({ page }) => {
  await pick(page, 'T2');
  const wavelength = page.locator('#atlasSelectionDetails tr[data-field="wavelength_vac_nm"]');
  const mark = wavelength.locator('.diagram-source-marks a');
  await expect(mark).toHaveText('[1]');
  await mark.click();
  await expect(page.locator('.docs-page[data-page="reference"]')).toBeVisible();
  await expect(page.locator('#bibliographyDisclosure')).toHaveAttribute('open', '');
  const target = page.locator('#diagram-source-ref-01');
  await expect(target).toBeVisible();
  await expect(target).toContainText('Kroeze');

  await page.evaluate(() => { location.hash = '#secLevel'; });
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await pick(page, 'T3', ' ');
  await expect(wavelength).toContainText('578.41958 nm');
  await expect(wavelength.locator('.diagram-source-marks a')).toHaveText('[1]');
  const dipole = page.locator('#atlasSelectionDetails tr[data-field="d_num"]');
  await expect(dipole.locator('.diagram-source-marks a')).toHaveText('[34]');
  await expect(dipole.locator('.diagram-source-marks a')).toHaveAttribute('href', '#diagram-source-internal-t3-20260908');
  await expect(page.locator('#atlasSourceIndex')).toContainText('[34]');
});

test('the merged view drops the F-pair row but keeps its mF interactions and the tool selector', async ({ page }) => {
  await pick(page, 'T2');
  await expect(page.locator('#atlasMfFLower')).toHaveCount(0);
  await expect(page.locator('#atlasMfFUpper')).toHaveCount(0);
  await expect(page.locator('#atlasMfPanel .hf-filter-field')).toHaveCount(0);
  await expect(page.locator('#atlasMfDiagram [role="button"][data-channel-key]')).not.toHaveCount(0);
  await page.locator('#atlasMfPolSeg [data-pol="sigmap"]').click();
  await expect(page.locator('#atlasMfRule')).toContainText('+1');
  await expect(page.locator('#atlasMfDiagram svg')).toBeVisible();
  // T2 still draws both upper hyperfine branches without the F-pair row.
  await expect(page.locator('#atlasMfDiagram')).toContainText('F′=3/2');
  await expect(page.locator('#atlasMfDiagram')).toContainText('F′=1/2');
  await expect(page.locator('#rydbergFp')).toHaveCount(0);
  await expect(page.locator('#atlasMfFpGroup')).toBeHidden();
  await expect(page.locator('#atlasMfFpSeg button:visible')).toHaveCount(0);
  await expect(page.locator('#atlasMfDiagram .hf-mf-group[role="button"]')).toHaveCount(0);

  await page.evaluate(() => { location.hash = '#polarizationDiagram'; });
  await expect(page.locator('.docs-page[data-page="tools"]')).toBeVisible();
  await expect(page.locator('#hfDiagFLower')).toBeVisible();
  await expect(page.locator('#hfDiagFUpper')).toBeVisible();
});

test('atlas coefficient table lists every polarization and F→F′ branch of the selected transition', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  const table = page.getByRole('table', { name: /分量系数/ });
  const rows = page.locator('#atlasMfCoefficientRows');
  const full = page.locator('#hfCGTableBody');
  const strip = page.locator('#selectionContext');
  const graph = page.locator('#atlasMfDiagram');
  const count = page.locator('#atlasMfCoefficientCount');
  const readRows = body => body.locator('tr[data-key]').evaluateAll(items =>
    items.map(row => ({ key: row.dataset.key, cells: Array.from(row.cells).map(cell => cell.textContent.trim()) })));
  const readFactors = body => body.locator('tr[data-key]').evaluateAll(items =>
    items.map(row => [row.dataset.key, row.cells[3].textContent.trim()]));
  const polarizations = list => [...new Set(list.map(row => row.cells[2]))].sort();
  const checkComplete = async expected => {
    await expect(table).toBeVisible();
    await expect(table.getByRole('columnheader')).toHaveCount(4);
    await expect(table).not.toHaveAttribute('aria-describedby', /.+/);
    await expect(page.locator('#atlasMfCoefficientPair, #atlasMfContext, #atlasMfCoefficients .atlas-mf-context')).toHaveCount(0);
    await expect(rows.locator('tr[data-key]')).toHaveCount(expected);
    await expect(full.locator('tr[data-key]')).toHaveCount(expected);
    await expect(count).toHaveText(`全部偏振 · ${expected} 条允许通道`);
    const factors = await readFactors(rows);
    // The atlas table and the full CG matrix in #secCalc share the same row set and signed values
    // (the atlas table groups rows by F→F′ and polarization, so compare by channel key).
    const factorMap = list => Object.fromEntries(list);
    expect(factorMap(factors)).toEqual(factorMap(await readFactors(full)));
    const labels = Object.fromEntries(await graph.locator('.hf-trans-cg[data-key]').evaluateAll(items =>
      items.map(item => [item.dataset.key, item.textContent.trim()])));
    for (const [key, value] of factors.filter(([key]) => key in labels)) expect(labels[key]).toBe(value);
    return readRows(rows);
  };

  await pick(page, 'T2');
  const t2Rows = await checkComplete(10);
  // A single ordinary transition (¹S₀→³P₁) carries both upper F′ branches and all three polarizations.
  expect(polarizations(t2Rows)).toEqual(['π', 'σ⁺', 'σ⁻'].sort());
  expect(t2Rows.map(row => row.cells[3])).toContain('−1/3');
  const t2Groups = rows.locator('tr.atlas-cg-group');
  await expect(t2Groups).toHaveCount(2);
  await expect(t2Groups.nth(0)).toContainText('F = 1/2 → F′ = 1/2');
  await expect(t2Groups.nth(0)).toContainText('4 条');
  await expect(t2Groups.nth(1)).toContainText('F = 1/2 → F′ = 3/2');
  await expect(t2Groups.nth(1)).toContainText('6 条');
  const t2F32 = t2Rows.filter(row => row.key.split('|')[2] === '1.5');
  expect(t2F32.map(row => row.key).sort()).toEqual([
    '0.5|-0.5|1.5|-1.5|-1',
    '0.5|-0.5|1.5|-0.5|0',
    '0.5|-0.5|1.5|0.5|1',
    '0.5|0.5|1.5|-0.5|-1',
    '0.5|0.5|1.5|0.5|0',
    '0.5|0.5|1.5|1.5|1',
  ].sort());
  expect(polarizations(t2F32)).toEqual(['π', 'σ⁺', 'σ⁻'].sort());
  expect(t2F32.map(row => row.cells[3])).toContain('√2/3');

  // Clicking a row selects its channel; the complete table stays in place.
  const t2Channel = '0.5|0.5|1.5|1.5|1';
  await rows.locator(`[data-channel-key="${t2Channel}"]`).click();
  await expect(rows.locator(`[data-channel-key="${t2Channel}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.locator(`tr[data-key="${t2Channel}"]`)).toHaveClass(/selected-cg/);
  await expect(graph.locator(`[data-channel-key="${t2Channel}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#atlasMfRule')).toContainText('+1');
  await expect(page.locator('#atlasMfPolSeg [data-pol="sigmap"]')).toHaveAttribute('aria-pressed', 'true');
  await checkComplete(10);
  // Selecting another line on the diagram moves the table highlight back to that row.
  const t2Other = '0.5|-0.5|1.5|0.5|1';
  await graph.locator(`[data-channel-key="${t2Other}"]`).press('Enter');
  await expect(rows.locator(`[data-channel-key="${t2Other}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.locator(`tr[data-key="${t2Other}"]`)).toHaveClass(/selected-cg/);
  await expect(rows.locator(`[data-channel-key="${t2Channel}"]`)).toHaveAttribute('aria-pressed', 'false');
  await checkComplete(10);

  await pick(page, 'T3');
  const t3Rows = await checkComplete(4);
  expect(polarizations(t3Rows)).toEqual(['π', 'σ⁺', 'σ⁻'].sort());
  expect(t3Rows.map(row => row.cells[3])).toContain('−√6/6');
  const t3Channel = rows.locator('[data-channel-key="0.5|0.5|0.5|-0.5|-1"]');
  await t3Channel.press('Space');
  await expect(t3Channel).toBeFocused();
  await expect(t3Channel).toHaveAttribute('aria-pressed', 'true');
  await expect(graph.locator('[data-channel-key="0.5|0.5|0.5|-0.5|-1"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#atlasMfRule')).toContainText('−1');
  await expect(strip.locator('[data-selection-channel]')).toContainText('σ⁻');
  await expect(page).toHaveURL(/#secLevel$/);

  // A Rydberg transition with two F′ branches lists both branches before and after switching F′.
  await pick(page, 'NS-65-F32');
  await page.locator('#atlasMfPolSeg [data-pol="pi"]').click();
  const nsRows = await checkComplete(10);
  expect(polarizations(nsRows)).toEqual(['π', 'σ⁺', 'σ⁻'].sort());
  const nsGroups = rows.locator('tr.atlas-cg-group');
  await expect(nsGroups).toHaveCount(2);
  await expect(nsGroups.nth(0)).toContainText('F = 1/2 → F′ = 1/2');
  await expect(nsGroups.nth(0)).toContainText('4 条');
  await expect(nsGroups.nth(1)).toContainText('F = 1/2 → F′ = 3/2');
  await expect(nsGroups.nth(1)).toContainText('6 条');
  await expect(nsGroups.nth(1)).toHaveClass(/is-current/);
  const nsF32 = nsRows.filter(row => row.key.split('|')[2] === '1.5');
  expect(nsF32).toHaveLength(6);
  expect(polarizations(nsF32)).toEqual(['π', 'σ⁺', 'σ⁻'].sort());
  const nsF12 = nsRows.filter(row => row.key.split('|')[2] === '0.5');
  expect(nsF12).toHaveLength(4);
  expect(polarizations(nsF12)).toEqual(['π', 'σ⁺', 'σ⁻'].sort());
  // Choosing a row in the other branch switches the selected branch and highlights it.
  const nsBranchChannel = '0.5|0.5|0.5|0.5|0';
  await rows.locator(`[data-channel-key="${nsBranchChannel}"]`).click();
  await expect(strip).toHaveAttribute('data-selection-transition', 'NS-65-F12');
  await expect(page.locator('#atlasMfFpSeg [data-fp="0.5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(rows.locator(`[data-channel-key="${nsBranchChannel}"]`)).toHaveAttribute('aria-pressed', 'true');
  await expect(graph.locator(`[data-channel-key="${nsBranchChannel}"]`)).toHaveAttribute('aria-pressed', 'true');
  const nsRows12 = await checkComplete(10);
  expect(nsRows12).toEqual(nsRows);
  await expect(rows.locator('tr.atlas-cg-group').nth(0)).toHaveClass(/is-current/);
  await page.locator('#atlasMfFpSeg [data-fp="1.5"]').click();
  await expect(strip).toHaveAttribute('data-selection-transition', 'NS-65-F32');
  await checkComplete(10);

  await page.goto('./#secCalc');
  await expect(table).toBeHidden();
  await expect(page.locator('#hfCGTable')).toBeVisible();
  await expect(full.locator('tr[data-key]')).toHaveCount(10);
  await expect(full.locator('tr[data-key="0.5|0.5|1.5|1.5|1"] td').last()).toHaveText('−1.745127e-3 ea₀');

  await page.goto('./#secLevel');
  await pick(page, 'T4');
  await expect(rows.locator('tr[data-key]')).toHaveCount(0);
  await expect(rows).toContainText('尚未收录按 F 分辨的超精细诱导 E1 矩阵元');
  await expect(count).toHaveText('');
  expect(errors).toEqual([]);
});

test('the mF module owns the Rydberg F′ selector and switches the diagram, coefficients and branch context', async ({ page }) => {
  const form = page.locator('#rydbergSelection');
  const group = page.locator('#atlasMfFpGroup');
  const seg = page.locator('#atlasMfFpSeg');
  const fp12 = seg.locator('[data-fp="0.5"]');
  const fp32 = seg.locator('[data-fp="1.5"]');
  const strip = page.locator('#selectionContext');
  const rows = page.locator('#atlasMfCoefficientRows');
  const graph = page.locator('#atlasMfDiagram');
  const n = page.locator('#rydbergN');
  const nu = page.locator('#rydbergNu');

  await expect(page.locator('#rydbergFp')).toHaveCount(0);
  await expect(form.locator('select')).toHaveCount(0);
  await expect(form).not.toContainText('末态 F′');

  await pick(page, 'T2');
  await expect(group).toBeHidden();
  await expect(seg.locator('button:visible')).toHaveCount(0);
  await expect(graph.locator('.hf-mf-group[role="button"]')).toHaveCount(0);
  await expect(graph.locator('.hf-mf-group.is-static .hf-mf-f-label').first())
    .toHaveCSS('fill', 'rgb(71, 85, 105)');

  await pick(page, 'NS-65-F32');
  await expect(group).toBeVisible();
  await expect(page.locator('#atlasMfFpLabel')).toHaveText('末态 F′');
  await expect(seg).toHaveAttribute('aria-label', '末态 F′选择');
  await expect(fp12).toHaveText('1/2');
  await expect(fp32).toHaveText('3/2');
  await expect(fp32).toHaveAttribute('aria-pressed', 'true');
  await expect(fp12).toHaveAttribute('aria-pressed', 'false');
  await expect(fp32).toHaveClass(/\bactive\b/);
  await expect(fp12).not.toHaveClass(/\bactive\b/);

  const readTable = () => rows.locator('tr[data-key]').evaluateAll(items =>
    items.map(item => [item.dataset.key, ...Array.from(item.cells).map(cell => cell.textContent.trim())]));
  const keysOf = table => table.map(([key]) => key.split('|')[2]);
  const table32 = await readTable();
  expect(table32).toHaveLength(10);
  // Both saved F′ branches stay in the complete table; the selector marks the current branch.
  expect(keysOf(table32).filter(Fp => Fp === '1.5')).toHaveLength(6);
  expect(keysOf(table32).filter(Fp => Fp === '0.5')).toHaveLength(4);
  await expect(rows.locator('tr.atlas-cg-group').nth(1)).toContainText('F = 1/2 → F′ = 3/2');
  await expect(rows.locator('tr.atlas-cg-group').nth(1)).toHaveClass(/is-current/);
  await expect(rows.locator('tr.atlas-cg-group').nth(0)).not.toHaveClass(/is-current/);
  expect(await graph.locator('.hf-trans-cg[data-key]').count()).toBeGreaterThan(0);

  const upper32 = graph.locator('.hf-mf-group[aria-label="末态 F′=3/2"]');
  const upper12 = graph.locator('.hf-mf-group[aria-label="末态 F′=1/2"]');
  await expect(upper32).toHaveCount(1);
  await expect(upper12).toHaveCount(1);
  await expect(upper32).toHaveAttribute('role', 'button');
  await expect(upper32).toHaveAttribute('aria-pressed', 'true');
  await expect(upper32).toHaveAttribute('aria-controls', /atlasMfCoefficientRows/);
  await expect(upper12).toHaveAttribute('aria-pressed', 'false');
  await expect(upper32.locator('.hf-mf-f-label')).toHaveCSS('fill', 'rgb(29, 78, 216)');
  await expect(upper12.locator('.hf-mf-f-label')).toHaveCSS('fill', 'rgb(31, 41, 55)');
  await expect(upper12.locator('.hf-mf-f-label')).toHaveCSS('cursor', 'pointer');
  await expect(upper32.locator('.hf-mf-hit')).toHaveCSS('fill', 'rgba(29, 78, 216, 0.08)');

  // The whole upper F′ group, including its F′ label, switches branches.
  await upper12.locator('.hf-mf-f-label').click();
  await expect(strip).toHaveAttribute('data-selection-transition', 'NS-65-F12');
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  await expect(fp32).toHaveAttribute('aria-pressed', 'false');
  await expect(n).toHaveValue('65');
  await expect(nu).toHaveValue('60.1761270465');
  await expect(page.locator('#rydbergPairRows button[data-rydberg-id="NS-65-F12"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#rydbergPairRows button[data-rydberg-id="NS-65-F32"]')).toHaveAttribute('aria-pressed', 'false');
  const table12 = await readTable();
  expect(table12).toHaveLength(10);
  expect(keysOf(table12).filter(Fp => Fp === '0.5')).toHaveLength(4);
  expect(keysOf(table12).filter(Fp => Fp === '1.5')).toHaveLength(6);
  expect(table12).toEqual(table32);
  await expect(rows.locator('tr.atlas-cg-group').nth(0)).toHaveClass(/is-current/);
  await expect(rows.locator('tr.atlas-cg-group').nth(1)).not.toHaveClass(/is-current/);
  await expect(graph.locator('.hf-mf-group[aria-label="末态 F′=1/2"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(graph.locator('.hf-mf-group[aria-label="末态 F′=3/2"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(graph.locator('.hf-mf-group[aria-label="末态 F′=1/2"] .hf-mf-f-label'))
    .toHaveCSS('fill', 'rgb(29, 78, 216)');

  // The segmented control switches back with a pointer and from the keyboard.
  await fp32.click();
  await expect(strip).toHaveAttribute('data-selection-transition', 'NS-65-F32');
  await expect(fp32).toHaveAttribute('aria-pressed', 'true');
  await expect(fp12).toHaveAttribute('aria-pressed', 'false');
  await expect(n).toHaveValue('65');
  await expect(nu).toHaveValue('60.561073029');
  expect(await readTable()).toEqual(table32);
  await fp12.focus();
  await page.keyboard.press('Enter');
  await expect(strip).toHaveAttribute('data-selection-transition', 'NS-65-F12');
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  expect(await readTable()).toEqual(table12);

  // The upper F′ group is operable with Enter and Space for keyboard users.
  await upper32.focus();
  await page.keyboard.press('Enter');
  await expect(strip).toHaveAttribute('data-selection-transition', 'NS-65-F32');
  await expect(fp32).toHaveAttribute('aria-pressed', 'true');
  expect(await readTable()).toEqual(table32);

  await graph.locator('.hf-mf-group[aria-label="末态 F′=1/2"]').focus();
  await page.keyboard.press('Space');
  await expect(strip).toHaveAttribute('data-selection-transition', 'NS-65-F12');
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  expect(await readTable()).toEqual(table12);
});

test('wide desktop aligns the main diagram with data and the mF diagram with its coefficient table', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1440', 'Checks the wide desktop two-column layout.');
  await pick(page, 'T2');
  const main = await page.locator('.atlas-merged-main').boundingBox();
  const mf = await page.locator('#atlasMfPanel').boundingBox();
  const details = await page.locator('#atlasSelectionPanel').boundingBox();
  const coeff = await page.locator('#atlasMfCoefficients').boundingBox();
  const plot = await page.locator('#atlasMfDiagram').boundingBox();
  const title = await page.locator('#atlasMfCoefficientTitle').boundingBox();
  const header = await page.locator('.atlas-cg-table thead').boundingBox();
  const firstGroup = await page.locator('.atlas-cg-table .atlas-cg-group').first().boundingBox();
  expect(main && mf && details && coeff && plot && title && header && firstGroup).toBeTruthy();
  expect(mf.y).toBeGreaterThanOrEqual(main.y + main.height + 16);
  expect(Math.abs(mf.x - main.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(mf.width - main.width)).toBeLessThanOrEqual(1);
  expect(details.x).toBeGreaterThanOrEqual(main.x + main.width + 8);
  expect(Math.abs(details.y - main.y)).toBeLessThanOrEqual(1);
  expect(Math.abs(coeff.x - details.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(coeff.y - mf.y)).toBeLessThanOrEqual(1);
  // The table is lifted by its header row: the header clears the panel title
  // and the first F→F′ group starts level with the mF diagram frame.
  expect(header.y).toBeGreaterThanOrEqual(title.y + title.height);
  expect(header.y + header.height).toBeLessThanOrEqual(firstGroup.y + 1);
  expect(Math.abs(firstGroup.y - plot.y)).toBeLessThanOrEqual(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(await page.evaluate(() => {
    const svg = document.querySelector('#atlasMfDiagram svg').getBoundingClientRect();
    const wrap = document.querySelector('#atlasMfDiagram').getBoundingClientRect();
    return svg.right <= wrap.right + 1 && svg.left >= wrap.left - 1;
  })).toBe(true);
});

test('every viewport keeps main above mF and stacks data below when narrow', async ({ page }) => {
  await pick(page, 'T2');
  await expect(page.locator('#atlasMfPanel')).toBeVisible();
  const main = await page.locator('.atlas-merged-main').boundingBox();
  const mf = await page.locator('#atlasMfPanel').boundingBox();
  const details = await page.locator('#atlasSelectionPanel').boundingBox();
  expect(main && mf && details).toBeTruthy();
  // Main always stays above mF in the same column.
  expect(mf.y).toBeGreaterThanOrEqual(main.y + main.height + 16);
  expect(Math.abs(mf.x - main.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(mf.width - main.width)).toBeLessThanOrEqual(1);
  const wide = await page.evaluate(() => {
    const cols = getComputedStyle(document.querySelector('.atlas-merged-grid')).gridTemplateColumns;
    return cols.trim().split(/\s+/).length >= 2;
  });
  if (wide) {
    expect(details.x).toBeGreaterThanOrEqual(main.x + main.width + 8);
    expect(Math.abs(details.y - main.y)).toBeLessThanOrEqual(1);
  } else {
    const coeff = await page.locator('#atlasMfCoefficients').boundingBox();
    expect(coeff.y).toBeGreaterThanOrEqual(mf.y + mf.height + 16);
    expect(details.y).toBeGreaterThanOrEqual(coeff.y + coeff.height + 16);
    expect(Math.abs(details.x - main.x)).toBeLessThanOrEqual(1);
    expect(Math.abs(details.width - main.width)).toBeLessThanOrEqual(1);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  expect(await page.evaluate(() => {
    const svg = document.querySelector('#atlasMfDiagram svg').getBoundingClientRect();
    const wrap = document.querySelector('#atlasMfDiagram').getBoundingClientRect();
    return svg.right <= wrap.right + 1 && svg.left >= wrap.left - 1;
  })).toBe(true);
});

test('long multi-branch tables scroll inside the coefficient panel and keep the selected row visible', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1440', 'Checks the wide desktop scroll container.');
  await pick(page, 'T7');
  const scroller = page.locator('.atlas-cg-scroll');
  const rows = page.locator('#atlasMfCoefficientRows');
  await expect(rows.locator('tr[data-key]')).toHaveCount(28);
  const groups = rows.locator('tr.atlas-cg-group');
  await expect(groups).toHaveCount(3);
  await expect(groups.nth(0)).toContainText('F = 3/2 → F′ = 1/2');
  await expect(groups.nth(1)).toContainText('F = 3/2 → F′ = 3/2');
  await expect(groups.nth(2)).toContainText('F = 5/2 → F′ = 3/2');
  await expect(groups.nth(2)).toContainText('12 条');
  const metrics = await scroller.evaluate(el => ({
    overflowY: getComputedStyle(el).overflowY,
    scrollHeight: el.scrollHeight,
    clientHeight: el.clientHeight,
  }));
  expect(metrics.overflowY).toBe('auto');
  expect(metrics.scrollHeight).toBeGreaterThan(metrics.clientHeight + 1);
  await page.locator('#atlasMfPolSeg [data-pol="pi"]').click();
  // Choose a π channel from the last group on the diagram; its table row starts below the fold.
  const key = '2.5|1.5|1.5|1.5|0';
  await page.locator(`#atlasMfDiagram [data-channel-key="${key}"]`).press('Enter');
  await expect(rows.locator(`[data-channel-key="${key}"]`)).toHaveAttribute('aria-pressed', 'true');
  const visible = await page.evaluate(rowKey => {
    const boxEl = document.querySelector('.atlas-cg-scroll');
    const head = boxEl.querySelector('thead');
    const row = boxEl.querySelector(`tr[data-key="${rowKey}"]`);
    const box = boxEl.getBoundingClientRect();
    const rect = row.getBoundingClientRect();
    const headHeight = head ? head.getBoundingClientRect().height : 0;
    return {
      scrollTop: boxEl.scrollTop,
      top: rect.top,
      bottom: rect.bottom,
      visibleTop: box.top + headHeight,
      visibleBottom: box.bottom,
    };
  }, key);
  expect(visible.scrollTop).toBeGreaterThan(0);
  expect(visible.top).toBeGreaterThanOrEqual(visible.visibleTop - 1);
  expect(visible.bottom).toBeLessThanOrEqual(visible.visibleBottom + 1);
});

test('360px and 320px stack both diagrams, coefficients and data without clipping or inner scrolling', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-1440', 'Sets explicit extra-narrow viewports.');
  for (const width of [360, 320]) {
    await page.setViewportSize({ width, height: 780 });
    await page.goto('./#secLevel');
    await ready(page);
    await pick(page, 'T2');
    const geometry = await page.evaluate(() => {
      const rect = selector => document.querySelector(selector).getBoundingClientRect();
      const metric = selector => {
        const el = document.querySelector(selector);
        const style = getComputedStyle(el);
        return {
          scrollWidth: el.scrollWidth,
          clientWidth: el.clientWidth,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
          overflowX: style.overflowX,
          overflowY: style.overflowY,
        };
      };
      const main = rect('.atlas-merged-main');
      const mf = rect('#atlasMfPanel');
      const coeff = rect('#atlasMfCoefficients');
      const details = rect('#atlasSelectionPanel');
      const viewport = rect('#atlasViewport');
      const mfWrap = rect('#atlasMfDiagram');
      const svg = rect('#levelDiagram');
      return {
        mainBottom: main.bottom,
        mfTop: mf.top,
        mfBottom: mf.bottom,
        coefficientTop: coeff.top,
        coefficientBottom: coeff.bottom,
        coefficientLeft: coeff.left,
        coefficientWidth: coeff.width,
        detailsTop: details.top,
        mainLeft: main.left,
        mfLeft: mf.left,
        detailsLeft: details.left,
        mainWidth: main.width,
        mfWidth: mf.width,
        detailsWidth: details.width,
        columns: getComputedStyle(document.querySelector('.atlas-merged-grid')).gridTemplateColumns,
        svgInside: svg.left >= viewport.left - 1 && svg.right <= viewport.right + 1 && svg.top >= viewport.top - 1 && svg.bottom <= viewport.bottom + 1,
        mainMetric: metric('.atlas-merged-main'),
        mfPanelMetric: metric('#atlasMfPanel'),
        coefficientMetric: metric('#atlasMfCoefficients'),
        viewportMetric: metric('#atlasViewport'),
        mfWrapMetric: metric('#atlasMfDiagram'),
        pageWidth: document.documentElement.scrollWidth,
        innerWidth,
      };
    });
    expect(geometry.columns.trim().split(/\s+/)).toHaveLength(1);
    expect(geometry.mfTop).toBeGreaterThanOrEqual(geometry.mainBottom + 16);
    expect(geometry.coefficientTop).toBeGreaterThanOrEqual(geometry.mfBottom + 16);
    expect(geometry.detailsTop).toBeGreaterThanOrEqual(geometry.coefficientBottom + 16);
    expect(Math.abs(geometry.mfLeft - geometry.mainLeft)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.coefficientLeft - geometry.mainLeft)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.detailsLeft - geometry.mainLeft)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.mfWidth - geometry.mainWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.coefficientWidth - geometry.mainWidth)).toBeLessThanOrEqual(1);
    expect(Math.abs(geometry.detailsWidth - geometry.mainWidth)).toBeLessThanOrEqual(1);
    expect(geometry.svgInside).toBe(true);
    for (const region of [geometry.mainMetric, geometry.mfPanelMetric, geometry.coefficientMetric, geometry.viewportMetric, geometry.mfWrapMetric]) {
      expect(region.overflowX).toBe('visible');
      expect(region.overflowY).toBe('visible');
      expect(region.scrollWidth).toBeLessThanOrEqual(region.clientWidth + 1);
      expect(region.scrollHeight).toBeLessThanOrEqual(region.clientHeight + 1);
    }
    expect(geometry.pageWidth).toBeLessThanOrEqual(geometry.innerWidth + 1);
  }
});
