import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {DOCS_PAGES, isRecordFragment, neighbours, pageForHash} from '../../src/ui/docs-navigation.js';

const html = fs.readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

// Minimal document: ids are attributed to the page wrapper that is open at their position.
function documentFor(markup) {
  const owners = new Map(), stack = [];
  for (const match of markup.matchAll(/<(\/?)(div|section|header|nav|article|aside|details|[a-z][a-z0-9]*)\b([^>]*?)(\/?)>/g)) {
    const [, closing, tag, attrs, selfClosing] = match;
    const container = /^(div|section|header|nav|article|aside|details)$/.test(tag);
    if (closing) { if (container) stack.pop(); continue; }
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    const page = attrs.match(/data-page="([^"]+)"/)?.[1] ?? null;
    if (container && !selfClosing) stack.push(page);
    if (id) owners.set(id, [...stack].reverse().find(Boolean) ?? page);
  }
  return {getElementById(id) {
    if (!owners.has(id)) return null;
    return {closest: () => owners.get(id) ? {dataset: {page: owners.get(id)}} : null};
  }};
}

test('every sidebar page has one target in the shipped page and a unique order', () => {
  assert.deepEqual(DOCS_PAGES.map(page => page.id), ['levels', 'properties', 'tools', 'wiki', 'reference', 'about']);
  assert.deepEqual(DOCS_PAGES.map(page => page.title), ['原子图谱', '原子数据库', '计算工具', '原子物理 Wiki', '方法与文献', '关于项目']);
  for (const page of DOCS_PAGES) {
    assert.match(html, new RegExp(`data-page-link="${page.id}"`), page.id);
    assert.match(html, new RegExp(`data-page="${page.id}"`), page.id);
    assert.match(html, new RegExp(`id="${page.href.slice(1)}"`), page.href);
  }
});

test('existing anchors resolve to the page that now holds them', () => {
  const doc = documentFor(html);
  for (const [hash, page] of [
    ['#secLevel', 'levels'], ['#ryd65HyperfineData', 'levels'], ['#rydbergSeriesTable', 'levels'], ['#rydbergSelection', 'levels'],
    ['#pageProperties', 'properties'], ['#pageDatabaseBasics', 'properties'], ['#databaseTransitions', 'properties'],
    ['#pageLifetime', 'properties'], ['#pagePolarizability', 'properties'], ['#pageInteraction', 'properties'],
    ['#pageRydbergPhysics', 'properties'], ['#databaseScope', 'properties'], ['#secData', 'properties'], ['#pageIndex', 'properties'],
    ['#pageTools', 'tools'], ['#toolsContext', 'tools'], ['#secCalc', 'tools'], ['#polarizationDiagram', 'tools'], ['#rabiResult', 'tools'], ['#secRabi', 'tools'],
    ['#pageWiki', 'wiki'], ['#wikiTopics', 'wiki'], ['#wikiLifetime', 'wiki'], ['#wikiGyromagnetic', 'wiki'],
    ['#pageDevelopment', 'reference'], ['#pageReference', 'reference'], ['#secReference', 'reference'], ['#secBibliography', 'reference'], ['#pageScope', 'reference'],
    ['#pageAboutPage', 'about'], ['#pageAbout', 'about'], ['#aboutIntro', 'about'], ['#aboutGuide', 'about'], ['#aboutCoverage', 'about'], ['#updateDiary', 'about'], ['#siteUpdates', 'about'], ['#siteUpdateHistory', 'about'],
  ]) assert.equal(pageForHash(hash, doc), page, hash);
});

test('empty, top and record fragments open the atlas; unknown fragments resolve to nothing', () => {
  const doc = documentFor(html);
  for (const hash of ['', '#', '#top', '#record=T2&fp=1.5&v=1']) assert.equal(pageForHash(hash, doc), 'levels', hash);
  assert.equal(isRecordFragment('#record=T2&fp=1.5'), true);
  assert.equal(isRecordFragment('#secRabi'), false);
  assert.equal(pageForHash('#doesNotExist', doc), null);
  assert.equal(pageForHash('#%E0%A4%A', doc), null);
});

test('the pager follows the two-level sidebar order', () => {
  assert.deepEqual(neighbours('levels'), {previous: null, next: DOCS_PAGES[1]});
  assert.deepEqual(neighbours('properties'), {previous: DOCS_PAGES[0], next: DOCS_PAGES[2]});
  assert.deepEqual(neighbours('tools'), {previous: DOCS_PAGES[1], next: DOCS_PAGES[3]});
  assert.deepEqual(neighbours('wiki'), {previous: DOCS_PAGES[2], next: DOCS_PAGES[4]});
  assert.deepEqual(neighbours('about'), {previous: DOCS_PAGES[4], next: null});
});

test('the documentation styles keep their compatibility, structure and presentation order', () => {
  const styles=['src/styles/docs-theme.css','src/styles/docs-layout.css','src/styles/apple-hig.css','src/styles/atomic-navigation.css','src/wiki/wiki.css'];
  const positions=styles.map(name=>html.indexOf(name));
  assert.ok(positions.every(position=>position>=0));
  assert.deepEqual([...positions].sort((a,b)=>a-b),positions);
});

test('the light theme override is current with the stylesheets it was generated from', async () => {
  const {execFileSync} = await import('node:child_process');
  const output = execFileSync('python3', ['-B', 'scripts/generate-light-theme.py', '--check'], {cwd: new URL('../..', import.meta.url), encoding: 'utf8'});
  assert.match(output, /current/);
});
