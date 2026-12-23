// Sidebar links are always in the DOM. On narrow screens the drawer must be opened first,
// and an item in a collapsed group is revealed by opening its owning page group.
async function reveal(page, selector) {
  const toggle = page.locator('#docsMenuToggle');
  const openDrawer = async () => {
    if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
  };
  await openDrawer();
  const link = page.locator(`#docsSidebar ${selector}`).first();
  if (!await link.isVisible()) {
    const pageId = await link.evaluate(element => element.closest('[data-menu-page]')?.dataset.menuPage);
    await page.locator(`#docsSidebar [data-page-link="${pageId}"]`).click();
    await openDrawer();
  }
  return link;
}

export function sidebarLink(page, selector) {
  return {
    async click() { await (await reveal(page, selector)).click(); },
    async press(key) { await (await reveal(page, selector)).press(key); },
  };
}
export const goRabiPage = page => sidebarLink(page, 'a[href="#secRabi"]').click();
export const goIndexPage = page => sidebarLink(page, 'a[data-section-link][href="#secData"]').click();
export const goLevelsPage = page => sidebarLink(page, '[data-page-link="levels"]').click();
// Main-diagram selection now refreshes the atlas rail in place. Workspace tests
// can still open the existing polarization deep link after that selection.
export async function openPolarizationDiagram(page) {
  await page.evaluate(() => {
    if (location.hash !== '#polarizationDiagram') location.hash = '#polarizationDiagram';
  });
  await page.locator('.docs-page[data-page="tools"]').waitFor({state: 'visible'});
}
