// Documentation-style shell: one page is visible at a time, each page owns a
// collapsible two-level sidebar group, and every legacy in-page anchor still
// resolves by revealing the page that contains it. This module owns the single
// source of truth for section highlighting and breadcrumbs.

import { DOCS_PAGES, PAGE_IDS } from './nav-config.js';

export { DOCS_PAGES };

const pageIds = new Set(PAGE_IDS);
const DEFAULT_PAGE = 'levels';
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

/** Record and workpoint links use query-shaped fragments; they belong to the atlas page. */
export function isRecordFragment(hash = '') {
  return /^#[^#]*=/.test(hash);
}

function decodedId(hash = '') {
  try { return decodeURIComponent(hash.slice(1)); } catch { return null; }
}

function targetForHash(hash, documentRef = globalThis.document) {
  if (!hash || hash === '#' || hash === '#top' || isRecordFragment(hash)) return null;
  const id = decodedId(hash);
  return id ? documentRef?.getElementById(id) ?? null : null;
}

/** Resolve the page for a fragment, or null when the fragment names nothing on the site. */
export function pageForHash(hash, documentRef = globalThis.document) {
  if (!hash || hash === '#' || hash === '#top' || isRecordFragment(hash)) return DEFAULT_PAGE;
  const id = decodedId(hash);
  if (!id) return null;
  const target = documentRef?.getElementById(id);
  if (!target) return null;
  const page = target.closest?.('.docs-page[data-page]')?.dataset.page;
  return pageIds.has(page) ? page : null;
}

/** The sidebar section link that owns a fragment, following ancestor anchors. */
export function sectionLinkForHash(hash, documentRef = globalThis.document) {
  const id = decodedId(hash);
  if (!id) return null;
  const links = [...documentRef.querySelectorAll('#docsSidebar a[data-section-link]')];
  const byId = new Map(links.map(link => [link.getAttribute('href')?.slice(1), link]));
  let node = documentRef.getElementById(id);
  while (node) {
    const link = node.id ? byId.get(node.id) : null;
    if (link) return link;
    node = node.parentElement;
  }
  return null;
}

export function neighbours(pageId) {
  const index = DOCS_PAGES.findIndex(page => page.id === pageId);
  return {
    previous: index > 0 ? DOCS_PAGES[index - 1] : null,
    next: index >= 0 && index < DOCS_PAGES.length - 1 ? DOCS_PAGES[index + 1] : null,
  };
}

export function initDocsNavigation({documentRef = document, view = window, mobileQuery = '(max-width: 1023px)'} = {}) {
  const root = documentRef.documentElement;
  const sidebar = documentRef.getElementById('docsSidebar');
  const toggle = documentRef.getElementById('docsMenuToggle');
  const overlay = documentRef.getElementById('docsOverlay');
  const pager = documentRef.getElementById('docsPager');
  const crumb = documentRef.getElementById('docsBreadcrumbCurrent');
  const pageCrumb = documentRef.getElementById('docsBreadcrumbPage');
  const pages = [...documentRef.querySelectorAll('.docs-page[data-page]')];
  const menuItems = [...sidebar.querySelectorAll('[data-menu-page]')];
  const pageLinks = [...sidebar.querySelectorAll('[data-page-link]')];
  const sectionLinks = [...sidebar.querySelectorAll('a[data-section-link]')];
  const mobile = view.matchMedia?.(mobileQuery);
  const baseTitle = documentRef.title;
  const scheduleFrame = callback => view.requestAnimationFrame?.(callback) ?? view.setTimeout?.(callback, 0);
  const cancelFrame = id => view.cancelAnimationFrame?.(id) ?? view.clearTimeout?.(id);
  let current = null;
  let activeLink = null;
  let pinned = false;
  let pinnedLink = null;
  let clickScrollHash = null;
  let spyFrame = null;

  const pageIdForLink = link => pageForHash(link.getAttribute('href'), documentRef);
  const targetForLink = link => {
    const id = link?.getAttribute('href')?.slice(1);
    return id ? documentRef.getElementById(id) : null;
  };
  const pageOfNode = node => node?.closest?.('.docs-page[data-page]')?.dataset.page;
  const groupButton = item => item.querySelector('[data-group-toggle]');
  const groupItems = item => item.querySelector('[data-group-items]');

  /** Open the target <details> and every ancestor <details> before scrolling. */
  function openDetails(target) {
    let opened = false;
    for (let node = target; node; node = node.parentElement) {
      if (node.tagName?.toLowerCase() === 'details' && !node.open) {
        node.open = true;
        opened = true;
      }
    }
    return opened;
  }

  function setGroupOpen(item, open) {
    const button = groupButton(item);
    const list = groupItems(item);
    if (list) list.hidden = !open;
    item.dataset.expanded = String(open);
    button?.setAttribute('aria-expanded', String(open));
    if (button) {
      const label = item.querySelector('[data-page-link]')?.textContent?.trim() || '导航分组';
      button.setAttribute('aria-label', `${open ? '收起' : '展开'}${label}`);
    }
  }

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

  function renderBreadcrumb(pageId, matched) {
    const meta = DOCS_PAGES.find(page => page.id === pageId);
    if (!meta) return;
    if (matched) {
      if (pageCrumb) {
        pageCrumb.hidden = false;
        if (pageCrumb.parentElement) pageCrumb.parentElement.hidden = false;
        pageCrumb.textContent = meta.title;
        pageCrumb.href = meta.href;
      }
      crumb.textContent = matched.textContent.replace(/\s+/g, ' ').trim();
      crumb.setAttribute('aria-current', 'location');
    } else {
      if (pageCrumb) {
        pageCrumb.hidden = true;
        if (pageCrumb.parentElement) pageCrumb.parentElement.hidden = true;
      }
      crumb.textContent = meta.title;
      crumb.setAttribute('aria-current', 'page');
    }
  }

  /** Single writer for sidebar section highlight and the matching breadcrumb segment. */
  function applyActiveLink(link, pageId = current) {
    const matched = link && pageIdForLink(link) === pageId ? link : null;
    activeLink = matched;
    for (const item of sectionLinks) {
      if (item === matched) item.setAttribute('aria-current', 'location');
      else item.removeAttribute('aria-current');
    }
    renderBreadcrumb(pageId, matched);
    return matched;
  }

  function show(pageId) {
    const changed = pageId !== current;
    current = pageId;
    for (const page of pages) page.hidden = page.dataset.page !== pageId;
    for (const item of menuItems) {
      const active = item.dataset.menuPage === pageId;
      item.classList.toggle('current', active);
      const link = item.querySelector('[data-page-link]');
      if (active) {
        link?.setAttribute('aria-current', 'page');
        setGroupOpen(item, true);
      } else {
        link?.removeAttribute('aria-current');
      }
    }
    const meta = DOCS_PAGES.find(page => page.id === pageId);
    root.dataset.docsPage = pageId;
    documentRef.title = pageId === DEFAULT_PAGE ? baseTitle : `${meta.title} · ${baseTitle}`;
    renderPager(pageId);
    if (changed) {
      view.dispatchEvent(new CustomEvent('docs-page-change', {detail: {page: pageId}}));
      // Canvas charts measure their container; let them redraw once visible.
      view.requestAnimationFrame?.(() => view.dispatchEvent(new Event('resize')));
    }
    return changed;
  }

  /** Read the real sections on the visible page and choose the one at the snap line. */
  function activeLinkForScroll() {
    if (pinned) return pinnedLink && documentRef.contains(pinnedLink) ? pinnedLink : null;
    const pageId = current;
    const candidates = sectionLinks
      .filter(link => pageIdForLink(link) === pageId)
      .map(link => ({link, target: targetForLink(link)}))
      .filter(({target}) => target && target.getClientRects().length && pageOfNode(target) === pageId);
    if (!candidates.length) return null;
    const scrollPadding = Number.parseFloat(view.getComputedStyle(root).scrollPaddingTop) || 0;
    const ordered = [...candidates].sort((a, b) => {
      const delta = a.target.getBoundingClientRect().top - b.target.getBoundingClientRect().top;
      if (delta) return delta;
      return a.target.compareDocumentPosition(b.target) & 4 ? -1 : 1;
    });
    const reached = ordered.filter(({target}) => {
      const margin = Number.parseFloat(view.getComputedStyle(target).scrollMarginTop) || 0;
      return target.getBoundingClientRect().top <= scrollPadding + margin + 2;
    });
    if (reached.length) return reached.at(-1).link;
    const hash = view.location.hash;
    if (!hash || hash === '#' || hash === '#top') return ordered[0].link;
    const docHeight = Math.max(root.scrollHeight, documentRef.body?.scrollHeight || 0);
    if (view.scrollY > 0 && view.scrollY + view.innerHeight >= docHeight - 2) return ordered.at(-1).link;
    return null;
  }

  function updateScrollSpy() {
    spyFrame = null;
    if (!current) return;
    const link = activeLinkForScroll();
    if (link !== activeLink) applyActiveLink(link, current);
  }

  function scheduleScrollSpy() {
    if (spyFrame !== null) return;
    spyFrame = scheduleFrame(() => { spyFrame = null; updateScrollSpy(); });
  }

  function route({scroll = true, force = false} = {}) {
    const hash = view.location.hash;
    const scrolledByClick = clickScrollHash === hash;
    if (!scrolledByClick) clickScrollHash = null;
    const pageId = pageForHash(hash, documentRef) ?? DEFAULT_PAGE;
    const changed = show(pageId);
    const target = targetForHash(hash, documentRef);
    if (target) openDetails(target);
    const matched = applyActiveLink(sectionLinkForHash(hash, documentRef), pageId);
    const explicitHash = hash && hash !== '#' && hash !== '#top' && !isRecordFragment(hash);
    if (explicitHash) { pinned = true; pinnedLink = matched; }
    else { pinned = false; pinnedLink = null; }
    if (!scroll) return;
    if (target) {
      // The page is visible and target details are open; align below the sticky bars.
      // Click handling already scrolled synchronously so an in-page guide can
      // reposition afterward without this deferred hashchange moving it back.
      if (!scrolledByClick) target.scrollIntoView({block: 'start', behavior: 'instant'});
    } else if (changed || force) {
      view.scrollTo({top: 0, behavior: 'instant'});
    }
    scheduleScrollSpy();
  }

  // Reveal the owning page and open disclosure sections before the default jump.
  documentRef.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = link.getAttribute('href');
    const pageId = pageForHash(hash, documentRef);
    if (pageId) {
      show(pageId);
      const target = targetForHash(hash, documentRef);
      if (target) openDetails(target);
      const sidebarLink = sidebar.contains(link) && link.matches('a[data-section-link]');
      const matched = applyActiveLink(sidebarLink ? link : sectionLinkForHash(hash, documentRef), pageId);
      const explicitHash = hash && hash !== '#' && hash !== '#top' && !isRecordFragment(hash);
      if (explicitHash) { pinned = true; pinnedLink = matched; }
      if (target) {
        target.scrollIntoView({block: 'start', behavior: 'instant'});
        clickScrollHash = hash;
      }
    }
    const tab = link.closest?.('[data-database-tab]')?.dataset.databaseTab;
    if (tab) documentRef.dispatchEvent(new CustomEvent('docs-database-tab', {detail: {tab}}));
    if (sidebar.contains(link)) closeDrawer();
  }, true);

  // Programmatic focus (e.g. after selecting a transition) also reveals its page.
  documentRef.addEventListener('focusin', event => {
    const pageId = event.target.closest?.('.docs-page[data-page]')?.dataset.page;
    if (pageId && pageIds.has(pageId) && pageId !== current) show(pageId);
  });

  // Explicit navigation pins the requested item (including a page link with no
  // section highlight); the next user scroll releases it to the live section spy.
  const releasePin = () => { pinned = false; pinnedLink = null; };
  view.addEventListener('wheel', releasePin, {passive: true});
  view.addEventListener('touchstart', releasePin, {passive: true});
  documentRef.addEventListener('scroll', scheduleScrollSpy, {passive: true});
  view.addEventListener('scroll', scheduleScrollSpy, {passive: true});
  view.addEventListener('resize', scheduleScrollSpy);
  view.addEventListener('docs-page-change', scheduleScrollSpy);
  documentRef.addEventListener('toggle', scheduleScrollSpy, true);
  documentRef.addEventListener('pointerdown', event => {
    if (!event.target.closest?.('#docsSidebar a[data-section-link]')) releasePin();
  }, true);
  const resizeObserver = typeof view.ResizeObserver === 'undefined' ? null : new view.ResizeObserver(scheduleScrollSpy);
  for (const link of sectionLinks) {
    const target = targetForLink(link);
    if (target) resizeObserver?.observe(target);
  }
  for (const item of menuItems) {
    groupButton(item)?.addEventListener('click', () => {
      setGroupOpen(item, groupButton(item).getAttribute('aria-expanded') !== 'true');
    });
  }

  view.addEventListener('hashchange', () => route());
  view.addEventListener('popstate', () => {
    if (clickScrollHash !== view.location.hash) clickScrollHash = null;
    route();
  });
  // pushState does not fire hashchange; channel navigation uses it.
  const pushState = view.history.pushState.bind(view.history);
  view.history.pushState = function (state, title, url) {
    pushState(state, title, url);
    route({scroll: false});
  };

  toggle.addEventListener('click', () => setDrawer(root.dataset.docsDrawer !== 'open'));
  overlay.addEventListener('click', closeDrawer);
  documentRef.addEventListener('keydown', event => {
    if (SCROLL_KEYS.has(event.key) && !event.target.closest?.('input, textarea, select, [contenteditable]')) releasePin();
    if (event.key === 'Escape' && root.dataset.docsDrawer === 'open' && !event.defaultPrevented) {
      closeDrawer();
      toggle.focus({preventScroll: true});
    }
  });
  mobile?.addEventListener?.('change', () => setDrawer(false));

  setDrawer(false);
  route();
  updateScrollSpy();
  return Object.freeze({
    show, route, closeDrawer,
    openDetails, updateScrollSpy,
    get current() { return current; },
    destroy() {
      view.removeEventListener('wheel', releasePin);
      view.removeEventListener('touchstart', releasePin);
      documentRef.removeEventListener('scroll', scheduleScrollSpy);
      view.removeEventListener('scroll', scheduleScrollSpy);
      view.removeEventListener('resize', scheduleScrollSpy);
      view.removeEventListener('docs-page-change', scheduleScrollSpy);
      documentRef.removeEventListener('toggle', scheduleScrollSpy, true);
      resizeObserver?.disconnect();
      if (spyFrame !== null) cancelFrame(spyFrame);
    },
  });
}
