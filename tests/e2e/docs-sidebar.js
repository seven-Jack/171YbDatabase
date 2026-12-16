// Sidebar links are always in the DOM. On narrow screens the drawer must be opened first,
// and a section link is only listed under its page once that page is current.
async function reveal(page, selector) {
  const toggle = page.locator('#docsMenuToggle');
  const openDrawer = async () => {
    if (await toggle.isVisible() && await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
  };
  await openDrawer();
  const link = page.locator(`#docsSidebar ${selector}`);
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
export const goIndexPage = page => sidebarLink(page, 'a[data-page-link="index"]').click();
