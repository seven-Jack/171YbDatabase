import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSearchIndex, searchIndex} from '../../src/ui/global-search.js';
import {PAGE_IDS} from '../../src/ui/nav-config.js';

const index = buildSearchIndex();
const groups = result => Object.fromEntries(result.groups.map(group => [group.id, group]));

test('the search index contains real records for every destination group', () => {
  assert.ok(index.length > 300);
  const counts = {};
  for (const item of index) {
    counts[item.group] = (counts[item.group] ?? 0) + 1;
    assert.ok(PAGE_IDS.includes(item.page), item.href);
    assert.match(item.href, /^#[A-Za-z][\w-]*$/, item.href);
    assert.ok(item.title.trim().length > 0);
    assert.ok(item.meta.trim().length > 0);
  }
  for (const group of ['database', 'wiki', 'tools', 'reference', 'about']) assert.ok(counts[group] > 0, group);
  assert.equal(index.filter(item => item.group === 'database' && item.tab === 'states').length, 144);
  assert.equal(index.filter(item => item.group === 'database' && item.tab === 'rydberg').length, 144);
});

test('queries return grouped records in the documented group order', () => {
  const lifetime = searchIndex(index, '寿命');
  assert.equal(lifetime.query, '寿命');
  assert.deepEqual(lifetime.groups.map(group => group.id), ['database', 'wiki']);
  assert.deepEqual(lifetime.groups.map(group => group.label), ['数据库记录', 'Wiki 专题']);
  assert.equal(lifetime.groups[0].items[0].href.startsWith('#lifetime-'), true);
  assert.equal(lifetime.groups[1].items[0].href, '#wikiLifetime');

  const rabi = searchIndex(index, '  rabi  ');
  assert.deepEqual(rabi.groups.map(group => group.id), ['database', 'tools']);
  assert.equal(rabi.groups[1].items[0].href, '#secRabi');
  assert.equal(rabi.groups[1].items[0].page, 'tools');
});

test('normalized searches find transition ids, Rydberg states and topics', () => {
  for (const [query, group, href] of [
    ['T1', 'database', '#secData'],
    ['65s', 'database', '#secData'],
    ['魔幻', 'database', '#property-magic-clock-459'],
    ['旋磁比', 'wiki', '#wikiGyromagnetic'],
    ['参考文献', 'reference', '#secBibliography'],
    ['版本', 'about', '#updateDiary'],
  ]) {
    const result = searchIndex(index, query);
    assert.ok(result.groups.length, query);
    assert.equal(groups(result)[group]?.items.some(item => item.href === href), true, `${query} → ${href}`);
  }
  const t1 = groups(searchIndex(index, 'T1')).database.items[0];
  assert.equal(t1.rowId, 'T1');
  assert.equal(t1.tab, 'core');
});

test('empty and unmatched queries return no fabricated fallback records', () => {
  assert.deepEqual(searchIndex(index, ''), {query:'', total:0, groups:[]});
  assert.deepEqual(searchIndex(index, '   '), {query:'', total:0, groups:[]});
  const none = searchIndex(index, 'zzzz-no-such-record');
  assert.equal(none.total, 0);
  assert.deepEqual(none.groups, []);
});

test('each group is capped while the total reports all matches', () => {
  const states = searchIndex(index, '里德堡态');
  const database = groups(states).database;
  assert.ok(database);
  assert.equal(database.items.length, Math.min(database.total, 8));
  assert.ok(database.total >= database.items.length);
});
