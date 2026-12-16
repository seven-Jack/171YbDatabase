// Documentation-style shell: one page is visible at a time and every existing
// in-page anchor still resolves by revealing the page that contains it.

export const DOCS_PAGES = Object.freeze([
  Object.freeze({id:'levels', title:'能级', href:'#secLevel'}),
  Object.freeze({id:'lifetime', title:'寿命', href:'#pageLifetime'}),
  Object.freeze({id:'polarizability', title:'极化率', href:'#pagePolarizability'}),
  Object.freeze({id:'interaction', title:'相互作用', href:'#pageInteraction'}),
  Object.freeze({id:'development', title:'发展', href:'#pageDevelopment'}),
  Object.freeze({id:'index', title:'索引', href:'#secData'}),
]);

const pageIds = new Set(DOCS_PAGES.map(page => page.id));
const DEFAULT_PAGE = 'levels';

/** Record and workpoint links use query-shaped fragments; they belong to the levels page. */
export function isRecordFragment(hash = '') {
  return /^#[^#]*=/.test(hash);
}

/** Resolve the page for a fragment, or null when the fragment names nothing on the site. */
export function pageForHash(hash, documentRef = globalThis.document) {
  if (!hash || hash === '#' || hash === '#top' || isRecordFragment(hash)) return DEFAULT_PAGE;
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch { return null; }
  const target = documentRef?.getElementById(id);
  if (!target) return null;
  const page = target.closest('[data-page]')?.dataset.page;
  return pageIds.has(page) ? page : null;
}

export function neighbours(pageId) {
  const index = DOCS_PAGES.findIndex(page => page.id === pageId);
  return {previous: index > 0 ? DOCS_PAGES[index - 1] : null, next: index >= 0 && index < DOCS_PAGES.length - 1 ? DOCS_PAGES[index + 1] : null};
}

export function initDocsNavigation({documentRef = document, view = window, mobileQuery = '(max-width: 899px)'} = {}) {
  const root = documentRef.documentElement;
  const sidebar = documentRef.getElementById('docsSidebar');
  const toggle = documentRef.getElementById('docsMenuToggle');
  const overlay = documentRef.getElementById('docsOverlay');
  const pager = documentRef.getElementById('docsPager');
  const crumb = documentRef.getElementById('docsBreadcrumbCurrent');
  const search = documentRef.getElementById('docsSearch');
  const searchForm = documentRef.getElementById('docsSearchForm');
  const pages = [...documentRef.querySelectorAll('[data-page]')];
  const menuItems = [...sidebar.querySelectorAll('[data-menu-page]')];
  const mobile = view.matchMedia?.(mobileQuery);
  const baseTitle = documentRef.title;
  let current = null;

  function setDrawer(open) {
    root.dataset.docsDrawer = open ? 'open' : 'closed';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '关闭站点导航' : '打开站点导航');
    overlay.hidden = !open;
    if (mobile?.matches) sidebar.inert = !open; else sidebar.inert = false;
  }
  const closeDrawer = () => { if (root.dataset.docsDrawer === 'open') setDrawer(false); };

  function renderPager(pageId) {
    const {previous, next} = neighbours(pageId);
    const link = (page, rel, label) => page
      ? `<a class="docs-pager-${rel}" href="${page.href}" rel="${rel === 'previous' ? 'prev' : 'next'}"><small>${label}</small><span>${page.title}</span></a>`
      : '<span></span>';
    pager.innerHTML = link(previous, 'previous', '上一页') + link(next, 'next', '下一页');
  }

  function show(pageId) {
    if (pageId === current) return false;
    current = pageId;
    for (const page of pages) page.hidden = page.dataset.page !== pageId;
    for (const item of menuItems) {
      const active = item.dataset.menuPage === pageId;
      item.classList.toggle('current', active);
      const link = item.querySelector('[data-page-link]');
      if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
    }
    const meta = DOCS_PAGES.find(page => page.id === pageId);
    crumb.textContent = meta.title;
    root.dataset.docsPage = pageId;
    documentRef.title = pageId === DEFAULT_PAGE ? baseTitle : `${meta.title} · ${baseTitle}`;
    renderPager(pageId);
    view.dispatchEvent(new CustomEvent('docs-page-change', {detail: {page: pageId}}));
    // Canvas charts measure their container; let them redraw once visible.
    view.requestAnimationFrame?.(() => view.dispatchEvent(new Event('resize')));
    return true;
  }

  function route({scroll = true, force = false} = {}) {
    const hash = view.location.hash;
    const pageId = pageForHash(hash, documentRef) ?? DEFAULT_PAGE;
    const changed = show(pageId);
    if (!scroll) return;
    const known = hash && !isRecordFragment(hash) && pageForHash(hash, documentRef);
    if (known && hash !== '#top') {
      // The browser may already have tried to scroll while the page was hidden.
      const target = documentRef.getElementById(decodeURIComponent(hash.slice(1)));
      if (changed || force) target?.scrollIntoView({block: 'start', behavior: 'instant'});
    } else if (changed) {
      view.scrollTo({top: 0, behavior: 'instant'});
    }
  }

  // Reveal the owning page before the default jump, so the browser can scroll to it.
  documentRef.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const pageId = pageForHash(link.getAttribute('href'), documentRef);
    if (pageId) show(pageId);
    if (sidebar.contains(link)) closeDrawer();
  }, true);
  // Programmatic focus (e.g. after selecting a transition) also reveals its page.
  documentRef.addEventListener('focusin', event => {
    const pageId = event.target.closest?.('[data-page]')?.dataset.page;
    if (pageId && pageIds.has(pageId) && pageId !== current) show(pageId);
  });
  view.addEventListener('hashchange', () => route());
  view.addEventListener('popstate', () => route());
  // pushState does not fire hashchange; channel navigation uses it.
  const pushState = view.history.pushState.bind(view.history);
  view.history.pushState = function (state, title, url) {
    pushState(state, title, url);
    route({scroll: false});
  };

  toggle.addEventListener('click', () => setDrawer(root.dataset.docsDrawer !== 'open'));
  overlay.addEventListener('click', closeDrawer);
  documentRef.addEventListener('keydown', event => {
    if (event.key === 'Escape' && root.dataset.docsDrawer === 'open') {
      closeDrawer();
      toggle.focus({preventScroll: true});
    }
  });
  mobile?.addEventListener?.('change', () => setDrawer(false));

  searchForm.addEventListener('submit', event => {
    event.preventDefault();
    const target = documentRef.getElementById('dataSearch');
    if (!target) return;
    const core = documentRef.getElementById('data-tab-core');
    if (core?.getAttribute('aria-selected') === 'false') core.click();
    view.history.pushState(null, '', '#secData');
    target.value = search.value;
    target.dispatchEvent(new Event('input', {bubbles: true}));
    closeDrawer();
    target.focus({preventScroll: true});
    documentRef.getElementById('secData').scrollIntoView({block: 'start', behavior: 'instant'});
  });

  setDrawer(false);
  route();
  return Object.freeze({show, route, get current() { return current; }});
}
