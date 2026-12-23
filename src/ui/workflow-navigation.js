import { buildSourceView } from './source-panel.js';

// Location describes navigation, not completion or scientific validation.
export function initWorkflowNavigation(calculator) {
  const navigation = document.getElementById('docsSidebar');
  const links = [...navigation.querySelectorAll('a[data-section-link]')];
  function focusSearch(event) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const search = document.getElementById('dataSearch');
    if (!search) return;
    const core = document.getElementById('data-tab-core');
    if (core?.getAttribute('aria-selected') === 'false') core.click();
    requestAnimationFrame(() => {
      search.focus({preventScroll:true});
      search.scrollIntoView({block:'nearest', behavior:'instant'});
    });
  }
  const searchLinks = [...document.querySelectorAll('[data-open-search]')];
  searchLinks.forEach(link => link.addEventListener('click', focusSearch));
  const sections = links.map(link => document.querySelector(link.getAttribute('href'))).filter(Boolean);
  let frame = null;
  const currentPage = () => document.documentElement.dataset.docsPage;
  const pageOf = section => section.closest('.docs-page[data-page]')?.dataset.page;
  const belongsToCurrentPage = link => {
    const group = link.closest('[data-menu-page]')?.dataset.menuPage;
    const target = document.querySelector(link.getAttribute('href'));
    return group === currentPage() && pageOf(target) === currentPage();
  };
  const updateLocation = () => {
    frame = null;
    const anchorInset = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    // Only sections on the visible page take part; hidden pages report zero-size boxes.
    const visible = sections.filter(section => section.getClientRects().length);
    // Match the browser's anchor snap line. Each section adds scroll-margin-top to the
    // document scroll padding so its heading clears the stacked sticky toolbars.
    const reached = visible.filter(section => {
      const margin = Number.parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
      return section.getBoundingClientRect().top <= anchorInset + margin + 2;
    }).at(-1);
    // At the top of an unanchored document the hero precedes the first section;
    // keep that first section identified without inventing a location elsewhere.
    const active = reached ?? ((!location.hash || location.hash === '#top')
      ? visible.find(section => pageOf(section) === currentPage()) : null);
    for (const link of links) {
      if (active && belongsToCurrentPage(link) && link.getAttribute('href') === `#${active.id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  };
  const schedule = () => { if (frame === null) frame = requestAnimationFrame(updateLocation); };
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', schedule);
  window.addEventListener('docs-page-change', schedule);
  const resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
  sections.forEach(section => resizeObserver?.observe(section));
  updateLocation();

  const unsubscribe = calculator.onChange(state => {
    const view = buildSourceView(state);
    const object = view.transition ? `${view.transition.id} · ${view.transition.lower} → ${view.transition.upper}` : '请先选择跃迁';
    document.querySelector('[data-workflow-object="channels"]').textContent = object;
    document.querySelector('[data-workflow-object="result"]').textContent = view.transition
      ? `${view.transition.id} · ${view.channel}` : '请先选择跃迁与通道';
  });
  return Object.freeze({destroy() {
    searchLinks.forEach(link => link.removeEventListener('click', focusSearch));
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    window.removeEventListener('docs-page-change', schedule);
    resizeObserver?.disconnect();
    if (frame !== null) cancelAnimationFrame(frame);
    unsubscribe?.();
  }});
}
