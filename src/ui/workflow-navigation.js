import { buildSourceView } from './source-panel.js';

// Location describes navigation, not completion or scientific validation.
// Section highlighting and breadcrumbs are owned by docs-navigation.js; this
// module keeps the search focus shortcut and the live workflow object labels.
export function initWorkflowNavigation(calculator) {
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

  const unsubscribe = calculator.onChange(state => {
    const view = buildSourceView(state);
    const object = view.transition ? `${view.transition.id} · ${view.transition.lower} → ${view.transition.upper}` : '请先选择跃迁';
    document.querySelector('[data-workflow-object="channels"]').textContent = object;
    document.querySelector('[data-workflow-object="result"]').textContent = view.transition
      ? `${view.transition.id} · ${view.channel}` : '请先选择跃迁与通道';
  });
  return Object.freeze({destroy() {
    searchLinks.forEach(link => link.removeEventListener('click', focusSearch));
    unsubscribe?.();
  }});
}
