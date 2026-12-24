import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { CORE_TRANSITIONS, RYDBERG_SERIES_TRANSITIONS } from '../../src/data/catalog.js';
import { exportCalculationConfig } from '../../src/state/config.js';
import { goLevelsPage, goRabiPage, openPolarizationDiagram} from './docs-sidebar.js';

test.beforeEach(async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-app-ready', 'true');
});

test('This work follows the branch and the actual magnetic channel from the Rabi source link', async ({page}) => {
  await page.locator('#rydbergDiagramSelection .transition-line').press('Enter');
  await openPolarizationDiagram(page);
  const review = page.getByTestId('evidence-review');
  const details = page.getByTestId('evidence-calculation-record');
  const result = page.locator('#rabiResult');
  await result.getByRole('link', {name:'查看计算记录'}).click();
  await expect(details).toHaveAttribute('open','');
  await expect(review.getByRole('heading')).toHaveText('This work · R017 零场计算');
  await expect(result.locator('.result-validation')).toHaveText('This work · R017 零场计算');
  await expect(review).not.toContainText(/本轮未接入|578 nm|文献核查/);
  await expect(review).toContainText('ν = 60.561073029');
  await expect(review).toContainText('λ = 301.888533 nm');
  await expect(review).toContainText('M_fi = −1.424890 × 10⁻³');
  await expect(details.getByRole('link', {name:/第 367 行/})).toHaveAttribute('href',/channel_matrix_elements\.csv\?plain=1#L367$/);
  const publicFile = details.getByRole('link', {name:'本站分支数据（JSON）'});
  const publicData = await page.request.get(await publicFile.evaluate(link => link.href));
  expect(publicData.ok()).toBe(true);
  expect((await publicData.json()).states.find(row => row.n === 65 && row.Fp === 1.5))
    .toMatchObject({nu:60.561073029, dipole_ea0:-0.003490253670468963});
  await page.locator('#hfCGTableBody [data-channel-key="0.5|0.5|1.5|1.5|1"]').click();
  await expect(details.getByRole('link', {name:/第 371 行/})).toBeVisible();
  await expect(review).toContainText('M_fi = −1.745127 × 10⁻³');
  await page.locator('#hfCGTableBody [data-channel-key="0.5|0.5|0.5|-0.5|-1"]').click();
  await expect(review).toContainText('混合态');
  await expect(review).toContainText('D_F = +2.165173 × 10⁻³');
  await expect(review).toContainText('λ = 301.892033 nm');
  await details.locator('summary').click();
  await expect(details.getByRole('link', {name:/第 364 行/})).toBeVisible();
  await goLevelsPage(page);
  await page.locator('#rydbergN').fill('29');
  await expect(review).toContainText('ν = 24.5448869845');
  await expect(review).not.toContainText('60.1761270465');
  await expect(page.locator('#sourcePanel [data-source-field="d_num"]')).toContainText('计算记录定位');
});

test('switches n in the paired matrix display and uses the chosen R017 channel for Rabi', async ({ page }) => {
  const n = page.locator('#rydbergN');
  const fp12 = page.locator('#atlasMfFpSeg [data-fp="0.5"]');
  const fp32 = page.locator('#atlasMfFpSeg [data-fp="1.5"]');
  const line = page.locator('#rydbergDiagramSelection .transition-line');
  const dipoles = page.locator('#ryd65BranchRows tr');
  const lowGeometry = () => page.locator('#levelDiagram > .transition-line .trans-main-line').evaluateAll(lines =>
    lines.map(line => ['x1', 'y1', 'x2', 'y2', 'stroke'].map(attribute => line.getAttribute(attribute))));
  const before = await lowGeometry();
  await expect(n).toHaveValue('65');
  await expect(line).toHaveAttribute('data-id', 'NS-65-F32');
  await expect(page.locator('#rydbergPairRows tr')).toHaveCount(2);

  await n.fill('29');
  await expect(line).toHaveAttribute('data-id', 'NS-29-F32');
  await expect(page.locator('#rydbergNu')).toHaveValue('24.56697623');
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await expect(page).not.toHaveURL(/#polarizationDiagram/);
  await openPolarizationDiagram(page);
  await expect(page.locator('#hfCGTableBody tr')).toHaveCount(10);
  await expect(page.getByRole('region', {name:'29S 矩阵元表'})).toBeVisible();
  await expect(dipoles).toHaveCount(2);
  await expect(dipoles.nth(0)).toContainText('24.5448869845');
  await expect(dipoles.nth(0)).toContainText('+9.560902015 × 10⁻³');
  await expect(dipoles.nth(1)).toContainText('24.5669762300');
  await expect(dipoles.nth(1)).toContainText('−1.356739900 × 10⁻²');
  await expect(page.locator('#hfTransLines svg')).toContainText('F′=1/2');
  await expect(page.locator('#hfTransLines svg')).toContainText('F′=3/2');
  const frequency = Number(await page.locator('#rpCalcR').inputValue());
  await page.locator('#hfCGTableBody button[data-channel-key="0.5|0.5|0.5|-0.5|-1"]').click();
  await expect(line).toHaveAttribute('data-id', 'NS-29-F12');
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  await expect(fp32).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#rydbergNu')).toHaveValue('24.5448869845');
  await expect(page.locator('#hfCGTableBody tr')).toHaveCount(10);
  await expect(page.locator('#rabiResult')).toContainText('NS-29-F12');
  expect(Number(await page.locator('#rpCalcR').inputValue())).not.toBeCloseTo(frequency, 6);

  await goLevelsPage(page);
  await page.locator('#rydbergSeriesTable summary').click();
  await expect(page.locator('#rydbergAllRows tr')).toHaveCount(144);
  await page.getByLabel('搜索光谱').fill('100');
  await expect(page.locator('#rydbergAllRows tr')).toHaveCount(2);
  await page.locator('#rydbergAllRows button[data-rydberg-id="NS-100-F32"]').click();
  await goRabiPage(page);
  await expect(n).toHaveValue('100');
  await expect(fp32).toHaveAttribute('aria-pressed', 'true');
  await expect(fp12).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#rydbergNu')).toHaveValue('95.561161693');
  await expect(line).toHaveAttribute('data-id', 'NS-100-F32');
  await expect(page.getByRole('region', {name:'100S 矩阵元表'})).toBeVisible();
  await expect(dipoles).toHaveCount(2);
  await expect(line).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#sourcePanel')).toContainText('R017');
  await expect(page.locator('#levelDiagram .transition-line')).toHaveCount(8);
  expect(await lowGeometry()).toEqual(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width + 1);
});

test('n and ν synchronize immediately, using only entries in the current F′', async ({ page }) => {
  const n = page.locator('#rydbergN');
  const nu = page.locator('#rydbergNu');
  const fp12 = page.locator('#atlasMfFpSeg [data-fp="0.5"]');
  const options = page.locator('#rydbergNuChoices option');
  const line = page.locator('#rydbergDiagramSelection .transition-line');
  const message = page.locator('#rydbergInputMessage');
  const savedOptions = fp => RYDBERG_SERIES_TRANSITIONS
    .filter(branch => branch.Fp === fp)
    .map(branch => String(branch.nu));
  const checkOptions = async fp => {
    await expect(options).toHaveCount(72);
    expect(await options.evaluateAll(items => items.map(item => item.value))).toEqual(savedOptions(fp));
  };

  await expect(nu).toHaveAttribute('type', 'number');
  await expect(nu).toHaveAttribute('list', 'rydbergNuChoices');
  await expect(page.locator('#rydbergDetailsTitle')).toHaveText('65S 零场分支');
  await expect(page.locator('#rydbergDetailsTitle + span')).toContainText('R017 模型');
  await checkOptions(1.5);
  const candidate = await page.locator('#rydbergNuChoices option[value="80.561101041"]').getAttribute('value');
  await nu.fill(candidate);
  await expect(n).toHaveValue('85');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F32');
  await expect(page.locator('#rabiResult')).toContainText('NS-85-F32');

  await goLevelsPage(page);
  await fp12.click();
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  await expect(n).toHaveValue('85');
  await expect(nu).toHaveValue('79.7246383569');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F12');
  await checkOptions(0.5);

  await nu.fill('80.561101041');
  await expect(nu).not.toHaveAttribute('aria-invalid', 'true');
  await nu.press('Enter');
  await expect(nu).toHaveAttribute('aria-invalid', 'true');
  await expect(message).toContainText('已收录的 ν');
  await expect(message).toContainText('F′=1/2');
  await expect(n).toHaveValue('85');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F12');
  await expect(page.locator('#rabiResult')).toContainText('NS-85-F12');
  await nu.press('Escape');
  await expect(nu).toHaveValue('79.7246383569');
  await expect(message).toHaveText('');

  for (const invalid of ['28', '85.5', '101']) {
    await n.fill(invalid);
    await n.press('Enter');
    await expect(n).toHaveAttribute('aria-invalid', 'true');
    await expect(message).toContainText('29 到 100 的整数');
    await expect(nu).toHaveValue('79.7246383569');
    await expect(line).toHaveAttribute('data-id', 'NS-85-F12');
  }
  await n.fill('100');
  await expect(n).not.toHaveAttribute('aria-invalid', 'true');
  await expect(message).toHaveText('');
  await expect(nu).toHaveValue('94.6698383275');
  await expect(line).toHaveAttribute('data-id', 'NS-100-F12');

  await goLevelsPage(page);
  await nu.fill('24.5448869845');
  await expect(n).toHaveValue('29');
  await expect(line).toHaveAttribute('data-id', 'NS-29-F12');
});

test('the sole classification row highlights only R017 lines with the 里德堡 filter', async ({ page }) => {
  const line = page.locator('#rydbergDiagramSelection .transition-line');
  await expect(line).toHaveAttribute('data-strength', 'ungraded');
  const filters = page.locator('#atlasFilters');
  if (!(await filters.evaluate(el => el.open))) await filters.locator('summary').click();
  await expect(filters.locator('.original-filter-group')).toHaveCount(1);
  await expect(filters.locator('.original-filter-label')).toHaveText('跃迁分类');
  await expect(filters.getByText('类别', {exact: true})).toHaveCount(0);
  await expect(filters.getByRole('button', {name: '未分级', exact: true})).toHaveCount(0);
  const rydberg = filters.getByRole('button', {name: '里德堡', exact: true});
  await page.locator('[data-fstrength="strong"]').click();
  await expect(line).toHaveCSS('pointer-events', 'none');
  await page.locator('#rydbergN').evaluate(input => {
    // Verify redraw while the filter is active, without focusing the input.
    input.value = '85';
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
  await expect(line).toHaveAttribute('data-id', 'NS-85-F32');
  await expect(line).toHaveAttribute('data-strength', 'ungraded');
  await expect(line).toHaveCSS('pointer-events', 'none');
  await rydberg.press('Space');
  await expect(rydberg).toHaveAttribute('aria-pressed', 'true');
  await expect(rydberg).toHaveClass(/active/);
  await expect(rydberg).toHaveCSS('color', 'rgb(29, 78, 216)');
  await expect(filters.locator('[aria-pressed="true"]')).toHaveCount(1);
  await expect(page.locator('#atlasFilterState')).toHaveText('里德堡');
  await expect(line).toHaveAttribute('data-category', 'rydberg');
  await expect(line).toHaveCSS('pointer-events', 'auto');
  await expect(line).toHaveAttribute('tabindex', '0');
  await expect(line.locator('.trans-main-line').first()).toHaveCSS('stroke', 'rgb(83, 96, 112)');
  const core = page.locator('#levelDiagram .transition-line[data-category="core"]');
  await expect(core).toHaveCount(7);
  for (const transition of await core.all()) {
    await expect(transition).toHaveCSS('pointer-events', 'none');
    await expect(transition).toHaveAttribute('tabindex', '-1');
  }
  await filters.getByRole('button', {name: '全部', exact: true}).click();
  await expect(page.locator('#levelDiagram .transition-line[aria-disabled="false"]')).toHaveCount(8);
});

test('the compact branch form still validates n and ν and opens the chosen branch', async ({page, hasTouch}) => {
  const openBranches = page.locator('a[href="#rydbergSelection"]');
  const form = page.locator('#rydbergSelection');
  const n = page.locator('#rydbergN');
  const nu = page.locator('#rydbergNu');
  const fp12 = page.locator('#atlasMfFpSeg [data-fp="0.5"]');
  const heading = page.getByRole('heading', {name:'偏振分量图', exact:true});
  const pi = page.locator('#hfTransPolSeg [data-pol="pi"]');
  const context = page.locator('#selectionContext');
  const target = RYDBERG_SERIES_TRANSITIONS.find(branch => branch.n === 85 && branch.Fp === 0.5);
  const formBounds = await form.boundingBox();
  const atlasBounds = await page.locator('#levelDiagram').boundingBox();
  expect(formBounds.y + formBounds.height).toBeLessThanOrEqual(atlasBounds.y);
  await expect(form).not.toContainText(/Yb.*B\s*=\s*E|输入\s*n\s*或/);
  await expect(page.locator('#rydbergFp')).toHaveCount(0);
  await expect(form.locator('select')).toHaveCount(0);
  await expect(form).not.toContainText('末态 F′');
  await expect(n).toHaveAccessibleName('主量子数 n');
  await expect(nu).toHaveAccessibleName('有效主量子数 ν');
  await expect(nu).toHaveAttribute('aria-describedby', 'rydbergInputMessage');
  expect(await form.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  if (hasTouch) expect((await nu.boundingBox()).height).toBeGreaterThanOrEqual(44);

  await n.fill('85');
  await expect(page.locator('#atlasMfFpGroup')).toBeVisible();
  await fp12.click();
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  await openBranches.click();
  await n.fill('');
  await n.pressSequentially('10');
  await expect(n).toBeFocused();
  await expect(page).toHaveURL(/#rydbergSelection$/);
  await n.press('0');
  // A valid n updates the branch in place without jumping to the mF diagram.
  await expect(n).toBeFocused();
  await expect(page).toHaveURL(/#rydbergSelection$/);
  await expect(page).not.toHaveURL(/#polarizationDiagram/);
  await expect(context).toHaveAttribute('data-selection-transition', 'NS-100-F12');
  await expect(nu).toHaveValue('94.6698383275');
  await expect(page.locator('#atlasMfFpSeg [data-fp="0.5"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#atlasMfCoefficientRows tr[data-key]')).toHaveCount(10);
  await n.press('Enter');
  await expect(n).toBeFocused();
  await expect(page).toHaveURL(/#rydbergSelection$/);
  await expect(page).not.toHaveURL(/#polarizationDiagram/);
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await expect(n).toBeInViewport();
  await expect(context).toHaveAttribute('data-selection-transition', 'NS-100-F12');

  await goLevelsPage(page);
  await openBranches.click();
  await nu.fill('');
  const digits = String(target.nu);
  const prefix = digits.slice(0, -3);
  await nu.pressSequentially(prefix);
  await expect(nu).toBeFocused();
  await expect(page).toHaveURL(/#rydbergSelection$/);
  await nu.pressSequentially(digits.slice(prefix.length));
  await expect(nu).toBeFocused();
  await expect(page).toHaveURL(/#rydbergSelection$/);
  await expect(page).not.toHaveURL(/#polarizationDiagram/);
  await expect(n).toHaveValue('85');
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  await expect(context).toHaveAttribute('data-selection-transition', target.id);
  await nu.press('Enter');
  await expect(nu).toBeFocused();
  await expect(page).toHaveURL(/#rydbergSelection$/);
  await expect(page).not.toHaveURL(/#polarizationDiagram/);
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await expect(nu).toBeInViewport();
  await expect(n).toHaveValue('85');
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  await expect(context).toHaveAttribute('data-selection-transition', target.id);

  await goLevelsPage(page);
  await openBranches.click();
  await nu.fill(String(target.nu));
  await nu.press('Enter');
  await expect(nu).toBeFocused();
  await expect(page).not.toHaveURL(/#polarizationDiagram/);
  await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
  await openPolarizationDiagram(page);
  await expect(heading).toBeVisible();
  await expect(pi).toBeInViewport({ratio:1});
  await pi.click();
  const line = page.locator('#hfTransLines [role="button"][data-channel-key="0.5|0.5|0.5|0.5|0"]');
  // The stroked SVG line can have zero geometric width; click its center on screen.
  const bounds = await line.boundingBox();
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect(page).toHaveURL(/#rabiResult$/);
  await expect(page.locator('#rabiResult')).toBeFocused();
  await expect(context).toHaveAttribute('data-selection-transition', target.id);
});

test('superseded, invalid and cancelled inputs keep the editor in place', async ({page}) => {
  await page.locator('a[href="#rydbergSelection"]').click();
  await page.clock.install();
  const n = page.locator('#rydbergN');
  const nu = page.locator('#rydbergNu');
  await n.fill('85');
  await n.fill('851');
  await n.press('Enter');
  await page.clock.fastForward(2000);
  await expect(n).toHaveAttribute('aria-invalid', 'true');
  await expect(n).toBeFocused();
  await expect(page).toHaveURL(/#rydbergSelection$/);

  const saved = await nu.inputValue();
  await nu.fill('24.5');
  await nu.press('Escape');
  await page.clock.fastForward(2000);
  await expect(nu).toHaveValue(saved);
  await expect(nu).toBeFocused();
  await expect(page).toHaveURL(/#rydbergSelection$/);
});

test('valid n and ν stay on the Rydberg branch after Enter, submit, and blur', async ({ page }) => {
  const n = page.locator('#rydbergN');
  const nu = page.locator('#rydbergNu');
  const form = page.locator('#rydbergSelection');
  const line = page.locator('#rydbergDiagramSelection .transition-line');
  const context = page.locator('#selectionContext');
  const rows = page.locator('#atlasMfCoefficientRows tr[data-key]');
  const fp12 = page.locator('#atlasMfFpSeg [data-fp="0.5"]');
  const levels = page.locator('.docs-page[data-page="levels"]');
  const tools = page.locator('.docs-page[data-page="tools"]');
  const scrollY = () => page.evaluate(() => window.scrollY);
  const expectOnRydbergBranch = async input => {
    await expect(page).not.toHaveURL(/#polarizationDiagram/);
    await expect(levels).toBeVisible();
    await expect(tools).toBeHidden();
    await expect(input).toBeInViewport();
  };
  const expectBranch = async (id, nValue, nuValue, rowCount) => {
    await expect(line).toHaveAttribute('data-id', id);
    await expect(n).toHaveValue(String(nValue));
    await expect(nu).toHaveValue(String(nuValue));
    await expect(context).toHaveAttribute('data-selection-transition', id);
    await expect(rows).toHaveCount(rowCount);
  };

  await page.locator('#rydbergPairRows button[data-rydberg-id="NS-65-F32"]').click();
  await expectBranch('NS-65-F32', 65, '60.561073029', 10);

  // n + Enter applies the branch and keeps focus, scroll position and the atlas page.
  await n.scrollIntoViewIfNeeded();
  await n.click();
  await page.keyboard.type('85');
  await expectBranch('NS-85-F32', 85, '80.561101041', 10);
  const afterTypingN = await scrollY();
  await n.press('Enter');
  await expect(n).toBeFocused();
  await expectOnRydbergBranch(n);
  expect(await scrollY()).toBe(afterTypingN);
  await expectBranch('NS-85-F32', 85, '80.561101041', 10);

  // n + blur also applies in place without jumping or scrolling.
  await page.locator('#rydbergSelection strong').click();
  await n.click();
  await page.keyboard.type('66');
  await expectBranch('NS-66-F32', 66, '61.561069356', 10);
  const beforeNBlur = await scrollY();
  await page.locator('#rydbergSelection strong').click();
  await expect(n).not.toBeFocused();
  await expectOnRydbergBranch(n);
  expect(await scrollY()).toBe(beforeNBlur);
  await expectBranch('NS-66-F32', 66, '61.561069356', 10);

  // Switch to F′=1/2, then apply a valid ν with Enter.
  await fp12.click();
  await expectBranch('NS-66-F12', 66, '61.1559441426', 10);
  await nu.click();
  await page.keyboard.type('24.5448869845');
  await expectBranch('NS-29-F12', 29, '24.5448869845', 10);
  const afterTypingNu = await scrollY();
  await nu.press('Enter');
  await expect(nu).toBeFocused();
  await expectOnRydbergBranch(nu);
  expect(await scrollY()).toBe(afterTypingNu);
  await expectBranch('NS-29-F12', 29, '24.5448869845', 10);
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');

  // ν + blur applies in place as well.
  await page.locator('#rydbergSelection strong').click();
  await nu.click();
  await page.keyboard.type('94.6698383275');
  await expectBranch('NS-100-F12', 100, '94.6698383275', 10);
  const beforeNuBlur = await scrollY();
  await page.locator('#rydbergSelection strong').click();
  await expect(nu).not.toBeFocused();
  await expectOnRydbergBranch(nu);
  expect(await scrollY()).toBe(beforeNuBlur);
  await expectBranch('NS-100-F12', 100, '94.6698383275', 10);

  // Programmatic form submission also stays on the Rydberg branch.
  await n.click();
  await page.keyboard.type('65');
  await expectBranch('NS-65-F12', 65, '60.1761270465', 10);
  const beforeSubmit = await scrollY();
  await form.evaluate(element => element.requestSubmit());
  await expectOnRydbergBranch(n);
  expect(await scrollY()).toBe(beforeSubmit);
  await expectBranch('NS-65-F12', 65, '60.1761270465', 10);
});

test('restores legacy R2 and round-trips the new selected branch', async ({ page }) => {
  const upload = config => page.locator('#configFile').setInputFiles({
    name: 'yb171-config.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(config))
  });
  const legacy = Fp => exportCalculationConfig({
    transition: CORE_TRANSITIONS.find(transition => transition.id === 'R2'),
    F_lower: 0.5, F_upper: Fp, pol: 'sigmam', P_mW: 12, w_um: 40, solveFor: 'rabi'
  }, { datasetVersion: '2026.11.10.2', datasetHash: '946cabc410ba50e842c5b746fa6a6c149dd514c37c8c94b6ff4350b4a8178271' });
  const line = page.locator('#rydbergDiagramSelection .transition-line');
  await upload(legacy(0.5));
  await expect(page.locator('#configStatus')).toContainText('已恢复计算配置');
  await expect(page.locator('#rabiResult')).toContainText('R2');
  await expect(page.locator('#rydbergLegacyContext')).toBeVisible();
  await expect(line).toHaveAttribute('data-id', 'NS-65-F12');
  await expect(page.locator('#rydbergN')).toHaveValue('65');
  await expect(page.locator('#rydbergNu')).toHaveValue('60.1761270465');
  await expect(line).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#hfCGTableBody tr')).toHaveCount(10);

  await page.locator('#atlasMfFpSeg [data-fp="1.5"]').click();
  await expect(page.locator('#rydbergN')).toHaveValue('65');
  await expect(page.locator('#rydbergNu')).toHaveValue('60.561073029');
  await expect(page.locator('#rydbergLegacyContext')).toBeHidden();
  await goRabiPage(page);
  const pending = page.waitForEvent('download');
  await page.locator('#configExport').click();
  const downloaded = await pending;
  const saved = JSON.parse(await readFile(await downloaded.path(), 'utf8'));
  expect(saved.transitionId).toBe('NS-65-F32');
  expect(saved.selection.F_upper).toBe(1.5);
  expect(saved.matrixElement.reduced_ea0).toBeCloseTo(-0.003490253670468963, 15);
  expect(saved.result.frequency_Hz).toBeGreaterThan(0);
  await goLevelsPage(page);
  await page.locator('#atlasMfFpSeg [data-fp="0.5"]').click();
  await upload(saved);
  await expect(line).toHaveAttribute('data-id', 'NS-65-F32');
  const result = page.locator('#rabiResult');
  await expect(result).toContainText('NS-65-F32');

  await goLevelsPage(page);
  const nu = page.locator('#rydbergNu');
  await nu.fill('0');
  await nu.press('Enter');
  await expect(nu).toHaveAttribute('aria-invalid', 'true');
  const beforePowerChange = await result.innerText();
  await goRabiPage(page);
  await page.locator('#rpCalcP').fill('5');
  await expect(result).not.toHaveText(beforePowerChange);
  await expect(nu).toHaveValue('60.561073029');
  await expect(nu).not.toHaveAttribute('aria-invalid', 'true');

  await upload(legacy(1.5));
  await expect(result).toContainText('R2');
  await expect(line).toHaveAttribute('data-id', 'NS-65-F32');
  await expect(nu).toHaveValue('60.561073029');
  await expect(nu).not.toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#rydbergInputMessage')).toHaveText('');
});

test('n and ν inputs ignore wheel steps, clear on focus, restore on blur, and keep the branch when cleared', async ({ page }) => {
  const n = page.locator('#rydbergN');
  const nu = page.locator('#rydbergNu');
  const line = page.locator('#rydbergDiagramSelection .transition-line');
  const message = page.locator('#rydbergInputMessage');
  const context = page.locator('#selectionContext');
  const fp12 = page.locator('#atlasMfFpSeg [data-fp="0.5"]');
  const fp32 = page.locator('#atlasMfFpSeg [data-fp="1.5"]');
  const rows = page.locator('#atlasMfCoefficientRows tr[data-key]');
  const onRydbergBranch = async () => {
    await expect(page.locator('.docs-page[data-page="levels"]')).toBeVisible();
    await expect(page).not.toHaveURL(/#polarizationDiagram/);
  };

  await page.locator('#rydbergPairRows button[data-rydberg-id="NS-65-F32"]').click();
  await expect(line).toHaveAttribute('data-id', 'NS-65-F32');
  await expect(n).toHaveValue('65');
  await expect(nu).toHaveValue('60.561073029');

  // Only the Rydberg inputs lose their number spinners; other modules keep theirs.
  const appearances = await page.evaluate(() => ({
    n: getComputedStyle(document.getElementById('rydbergN')).appearance,
    nu: getComputedStyle(document.getElementById('rydbergNu')).appearance,
    other: getComputedStyle(document.getElementById('rpCalcP')).appearance,
  }));
  expect(appearances).toEqual({ n: 'textfield', nu: 'textfield', other: 'auto' });

  // Focus clears the field; leaving it empty restores the value it had before focus.
  await n.focus();
  await expect(n).toHaveValue('');
  await nu.focus();
  await expect(n).toHaveValue('65');
  await expect(nu).toHaveValue('');
  await page.locator('#rydbergDetailsTitle').click();
  await expect(nu).toHaveValue('60.561073029');
  await expect(line).toHaveAttribute('data-id', 'NS-65-F32');

  // Clearing stays on the Rydberg branch, and a valid new n syncs in place without navigating.
  await n.focus();
  await expect(n).toHaveValue('');
  await page.waitForTimeout(700);
  await onRydbergBranch();
  await expect(line).toHaveAttribute('data-id', 'NS-65-F32');
  await n.fill('85');
  await page.waitForTimeout(700);
  await expect(n).toBeFocused();
  await onRydbergBranch();
  await expect(line).toHaveAttribute('data-id', 'NS-85-F32');
  await expect(n).toHaveValue('85');
  await expect(nu).toHaveValue('80.561101041');
  await expect(page.locator('#rydbergDetailsTitle')).toHaveText('85S 零场分支');
  await expect(context).toHaveAttribute('data-selection-transition', 'NS-85-F32');
  await expect(fp32).toHaveAttribute('aria-pressed', 'true');
  await expect(rows).toHaveCount(10);

  // An invalid draft reports the error while focused and reverts on blur.
  await n.fill('28');
  await n.press('Enter');
  await expect(n).toHaveAttribute('aria-invalid', 'true');
  await expect(message).toContainText('29 到 100 的整数');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F32');
  await page.locator('#rydbergDetailsTitle').click();
  await expect(n).toHaveValue('85');
  await expect(n).not.toHaveAttribute('aria-invalid', 'true');
  await expect(message).toHaveText('');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F32');

  // ν behaves the same way, using the active F′ branch.
  await nu.focus();
  await expect(nu).toHaveValue('');
  await nu.fill('79.7246383569');
  await nu.press('Enter');
  await expect(nu).toHaveAttribute('aria-invalid', 'true');
  await expect(message).toContainText('F′=3/2');
  await page.locator('#rydbergDetailsTitle').click();
  await expect(nu).toHaveValue('80.561101041');
  await expect(nu).not.toHaveAttribute('aria-invalid', 'true');
  await expect(message).toHaveText('');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F32');

  await fp12.click();
  await expect(fp12).toHaveAttribute('aria-pressed', 'true');
  await nu.fill('60.1761270465');
  await page.waitForTimeout(700);
  await expect(nu).toBeFocused();
  await onRydbergBranch();
  await expect(n).toHaveValue('65');
  await expect(nu).toHaveValue('60.1761270465');
  await expect(line).toHaveAttribute('data-id', 'NS-65-F12');
  await expect(page.locator('#rydbergDetailsTitle')).toHaveText('65S 零场分支');
  await expect(context).toHaveAttribute('data-selection-transition', 'NS-65-F12');
  await expect(rows).toHaveCount(10);

  // Wheel scrolling over either input never steps the value, focused or not.
  const nBox = await n.boundingBox();
  await page.mouse.move(nBox.x + nBox.width / 2, nBox.y + nBox.height / 2);
  await page.mouse.wheel(0, 120);
  await page.mouse.wheel(0, -120);
  await expect(n).toHaveValue('65');
  await expect(line).toHaveAttribute('data-id', 'NS-65-F12');

  await n.click();
  await n.fill('85');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F12');
  const focusedBox = await n.boundingBox();
  await page.mouse.move(focusedBox.x + focusedBox.width / 2, focusedBox.y + focusedBox.height / 2);
  await page.mouse.wheel(0, 120);
  await expect(n).toHaveValue('85');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F12');

  await nu.click();
  await expect(nu).toHaveValue('');
  const nuBox = await nu.boundingBox();
  await page.mouse.move(nuBox.x + nuBox.width / 2, nuBox.y + nuBox.height / 2);
  await page.mouse.wheel(0, 120);
  await page.mouse.wheel(0, -120);
  await expect(nu).toHaveValue('79.7246383569');
  await expect(n).toHaveValue('85');
  await expect(line).toHaveAttribute('data-id', 'NS-85-F12');
});
