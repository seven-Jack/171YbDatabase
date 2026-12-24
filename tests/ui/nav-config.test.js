import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DOCS_PAGES, NAV_GROUPS, PAGE_IDS} from '../../src/ui/nav-config.js';

const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('the sidebar and page list share one six-page order', () => {
  assert.deepEqual(PAGE_IDS, ['levels', 'properties', 'tools', 'wiki', 'reference', 'about']);
  assert.deepEqual(NAV_GROUPS.map(group => group.id), PAGE_IDS);
  assert.deepEqual(NAV_GROUPS.map(group => group.title), DOCS_PAGES.map(page => page.title));
  assert.deepEqual(NAV_GROUPS.map(group => group.href), DOCS_PAGES.map(page => page.href));
});

test('every navigation group and item points at a real target with no empty entries', () => {
  for (const group of NAV_GROUPS) {
    assert.ok(group.items.length > 0, group.id);
    for (const item of group.items) {
      assert.ok(item.label.trim().length > 0, group.id);
      assert.match(item.href, /^#[A-Za-z][\w-]*$/, `${group.id}: ${item.href}`);
      assert.match(html, new RegExp(`id="${item.href.slice(1)}"`), `${group.id}: ${item.href}`);
      if (item.page) assert.ok(PAGE_IDS.includes(item.page), `${group.id}: ${item.page}`);
    }
  }
});

test('the shipped sidebar renders exactly the configured two-level structure', () => {
  const groups = [...html.matchAll(/data-menu-page="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(groups, PAGE_IDS);
  const toggles = [...html.matchAll(/data-group-toggle aria-expanded="([^"]+)" aria-controls="([^"]+)"/g)];
  assert.equal(toggles.length, PAGE_IDS.length);
  for (const [, expanded, controls] of toggles) {
    assert.match(expanded, /^(?:true|false)$/);
    assert.match(html, new RegExp(`id="${controls}" data-group-items`));
  }
  assert.equal((html.match(/docs-menu-about/g) ?? []).length, 1, 'about is separated at the sidebar bottom');
  assert.equal((html.match(/data-group-toggle/g) ?? []).length, PAGE_IDS.length);
});

test('each sidebar group lists only its own unique section links', () => {
  const levels = NAV_GROUPS.find(group => group.id === 'levels');
  const tools = NAV_GROUPS.find(group => group.id === 'tools');
  assert.deepEqual(levels.items.map(item => [item.label, item.href]), [
    ['能级图', '#secLevel'],
    ['超精细结构', '#ryd65HyperfineData'],
    ['里德堡光谱', '#rydbergSeriesTable'],
  ]);
  assert.deepEqual(tools.items.map(item => [item.label, item.href]), [
    ['当前对象', '#toolsContextSection'],
    ['mF 通道', '#secCalc'],
    ['Rabi 计算', '#secRabi'],
  ]);
  const hrefs = NAV_GROUPS.flatMap(group => group.items.map(item => item.href));
  assert.equal(new Set(hrefs).size, hrefs.length, 'every sidebar section href is unique');
  for (const group of NAV_GROUPS) {
    for (const item of group.items) assert.equal(item.page ?? group.id, group.id, `${group.id}: ${item.href}`);
  }
  const levelsHtml = html.match(/data-menu-page="levels"[\s\S]*?<\/ul>\s*<\/li>/)?.[0] ?? '';
  assert.match(levelsHtml, /href="#secLevel"/);
  assert.doesNotMatch(levelsHtml, /href="#secCalc"|href="#secRabi"/);
});
