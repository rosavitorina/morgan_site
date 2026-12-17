// Testes do site da Morgan Tattoo: rodam no GitHub a cada push e PR (.github/workflows/testes.yml) e no PC com
// `node --test test/`. O Playwright vem do node_modules do repositório (no GitHub) ou de ../ui-kit (no PC).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const pw = require.resolve('playwright', { paths: [raiz, path.join(raiz, '../ui-kit'), path.join(raiz, '../../ui-kit')] });
const { chromium } = require(pw);

const SITE = 'https://morgantattoo.com.br';
const ler = f => fs.readFileSync(path.join(raiz, f), 'utf8');
const itens = () => { const ctx = { window: {} }; vm.runInNewContext(ler('data/items.js'), ctx); return ctx.window.SITE_ITEMS; };
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp',
  '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain' };

// Abre o site como se fosse o endereço público (https: o upgrade-insecure-requests da CSP quebra http fora de localhost).
async function abrir(largura = 1440, altura = 900) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: largura, height: altura } });
  const erros = [];
  page.on('pageerror', e => erros.push(e.message));
  await page.route('**/*', r => {
    const u = new URL(r.request().url());
    if (u.origin !== SITE) return r.abort();   // Spotify, Instagram: fora do teste
    let f = decodeURIComponent(u.pathname); if (f.endsWith('/')) f += 'index.html';
    const arq = path.join(raiz, f);
    if (!arq.startsWith(raiz) || !fs.existsSync(arq)) return r.fulfill({ status: 404, body: 'não achei' });
    r.fulfill({ status: 200, contentType: TIPOS[path.extname(arq)] || 'application/octet-stream', body: fs.readFileSync(arq) });
  });
  await page.goto(SITE + '/', { waitUntil: 'load' });
  return { browser, page, erros };
}

test('a página abre sem erro de JavaScript', async () => {
  const { browser, page, erros } = await abrir();
  try { await page.waitForTimeout(800); assert.deepEqual(erros, []); } finally { await browser.close(); }
});

test('o painel "Gerenciar conteúdo" não aparece no endereço público, nem com ?admin', async () => {
  const { browser, page } = await abrir();
  try {
    assert.equal(await page.isVisible('#adminAccess'), false);
    await page.goto(SITE + '/?admin=1', { waitUntil: 'load' });
    assert.equal(await page.isVisible('#adminAccess'), false);
    assert.equal(await page.isVisible('#adminModal'), false);
  } finally { await browser.close(); }
});

test('no celular (390 px) a página não rola para o lado', async () => {
  const { browser, page } = await abrir(390, 844);
  try {
    await page.waitForTimeout(800);
    const largura = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(largura <= 391, `largura da página: ${largura}px`);
  } finally { await browser.close(); }
});

test('flashes e portfólio: campos certos e toda imagem local existe', () => {
  const { flashes, portfolio } = itens();
  assert.ok(flashes.length > 0 && portfolio.length > 0);
  for (const f of flashes) {
    assert.ok(f.id && f.title, `flash sem id ou título: ${JSON.stringify(f)}`);
    assert.ok(Number.isFinite(f.price) && f.price > 0, `preço inválido em ${f.title}`);
    assert.ok(Number.isFinite(f.cm) && f.cm > 0, `tamanho inválido em ${f.title}`);
    assert.ok(fs.existsSync(path.join(raiz, f.image)), `imagem que falta: ${f.image}`);
  }
  for (const p of portfolio) {
    if (!/^https?:/.test(p.imageUrl)) assert.ok(fs.existsSync(path.join(raiz, p.imageUrl)), `imagem que falta: ${p.imageUrl}`);
    if (p.url) assert.match(p.url, /^https:\/\/(www\.)?instagram\.com\//, `link fora do Instagram: ${p.url}`);
  }
});

test('nada privado no site: sem telefone nem e-mail nos arquivos publicados', () => {
  for (const f of ['index.html', 'data/items.js', 'README.md']) {
    const t = ler(f);
    assert.doesNotMatch(t, /\(?\b\d{2}\)?\s?9?\d{4}[-\s]\d{4}\b/, `parece telefone em ${f}`);
    assert.doesNotMatch(t, /[\w.+-]+@(gmail|hotmail|outlook|yahoo|icloud)\.com/i, `parece e-mail pessoal em ${f}`);
  }
});

test('Google: canonical, sitemap e robots no endereço oficial', () => {
  assert.match(ler('index.html'), /<link rel="canonical" href="https:\/\/morgantattoo\.com\.br\/"/);
  assert.match(ler('sitemap.xml'), /<loc>https:\/\/morgantattoo\.com\.br\/<\/loc>/);
  assert.match(ler('robots.txt'), /Sitemap: https:\/\/morgantattoo\.com\.br\/sitemap\.xml/);
});
