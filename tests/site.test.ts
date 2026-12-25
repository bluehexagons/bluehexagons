import assert from 'node:assert/strict';
import { existsSync, globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { navigationLinks, pageFile, pages, resolveSitePath, siteOrigin } from '../src/site.ts';
import { normalizeBasePath } from '../build/entries.ts';
import { galleryPreviewPath } from '../build/gallery.ts';
import { escapeHtml } from '../build/html.ts';
import { renderProfileMarkdown } from '../build/content.ts';
import { experience, profile, socialLinks } from '../src/content/profile.ts';
import { antistaticGallery, githubRepositoryUrl, projects, projectCredits, repositoryGroups } from '../src/content/projects.ts';

const base = normalizeBasePath(process.env.VITE_BASE_PATH || '/');
const readOutput = (path: string) => readFileSync(resolve('dist', path), 'utf8');

test('navigation handles project hosting, index aliases, fragments, and dedicated content pages', () => {
  for (const prefix of ['/', '/bluehexagons/']) {
    for (const home of [prefix, `${prefix}index.html`]) {
      const links = navigationLinks(prefix, home);
      assert.deepEqual(links.filter(link => link.current).map(link => link.href), [prefix]);
      assert.equal(links.find(link => link.label === 'Public repositories')?.href, `${prefix}#open-source`);
      assert.equal(links.find(link => link.label === 'Portfolio')?.href, `${prefix}portfolio.html`);
      assert.equal(links.find(link => link.label === 'Profile / resume')?.href, `${prefix}profile.html`);
    }
    const links = navigationLinks(prefix, `${prefix}basaltwater.html`);
    assert.deepEqual(links.filter(link => link.current).map(link => link.label), ['Basaltwater']);
    assert.equal(navigationLinks(prefix, `${prefix}privacy.html`).some(link => link.current), false);
    assert.equal(navigationLinks(prefix, `${prefix}profile.html`).find(link => link.current)?.label, 'Profile / resume');
  }
  assert.equal(resolveSitePath('/assets/icon.png', '/bluehexagons'), '/bluehexagons/assets/icon.png');
});

test('every public page has complete generated metadata and base-aware assets', () => {
  for (const page of Object.values(pages)) {
    const html = readOutput(pageFile(page.path));
    assert.equal((html.match(/<title>/g) || []).length, 1, page.path);
    assert.ok(html.includes(`<title>${escapeHtml(page.title)}</title>`), page.path);
    assert.ok(html.includes(`content="${escapeHtml(page.description)}"`), page.path);
    assert.ok(html.includes(`rel="canonical" href="${siteOrigin}/${page.path}"`), page.path);
    assert.ok(html.includes(`property="og:url" content="${siteOrigin}/${page.path}"`), page.path);
    assert.ok(html.includes(`property="og:title" content="${escapeHtml(page.title)}"`), page.path);
    const image = page === pages.antistatic ? projects.antistatic.images[0].path : 'assets/b6.png';
    assert.ok(existsSync(resolve('dist', image)), image);
    assert.ok(html.includes(`property="og:image" content="${siteOrigin}/${image}"`), page.path);
    assert.ok(html.includes(`name="twitter:image" content="${siteOrigin}/${image}"`), page.path);
    assert.match(html, /property="og:image:alt" content="[^"]+"/);
    assert.match(html, /name="twitter:image:alt" content="[^"]+"/);
    assert.ok(html.includes(`rel="icon" sizes="64x64" type="image/png" href="${base}assets/icon.png"`), page.path);
    assert.doesNotMatch(html, /<!-- site:|%BASE_URL%/);
    // Links and assets must resolve to real artifacts, including original media
    // used by gallery fallbacks and files copied unchanged from public/.
    const urls = [...html.matchAll(/(?:src|href)="([^"#]+)"/g)].map(match => match[1]);
    for (const url of urls.filter(url => url.startsWith(base) && !url.startsWith('//'))) {
      const path = decodeURIComponent(url.slice(base.length).split(/[?#]/)[0]) || 'index.html';
      assert.ok(existsSync(resolve('dist', path)), url);
    }
  }
});

test('site fonts and their license ship locally under the hosting base', () => {
  const css = globSync('assets/*.css', { cwd: 'dist' }).map(readOutput).join('\n');
  assert.doesNotMatch(css, /url\(["']?https?:/);
  const fonts = [...css.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/g)].map(match => match[1]);
  assert.ok(fonts.length > 0);
  for (const font of fonts) {
    assert.ok(font.startsWith(base), font);
    assert.ok(existsSync(resolve('dist', font.slice(base.length))), font);
  }
  assert.match(readOutput('assets/fira-sans-license.txt'), /SIL OPEN FONT LICENSE/);
});

test('public page IDs are unique and internal fragment links resolve', () => {
  const output = new Map(Object.values(pages).map(page => [pageFile(page.path), readOutput(pageFile(page.path))]));
  const idsByFile = new Map<string, Set<string>>();
  for (const [file, html] of output) {
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(new Set(ids).size, ids.length, `${file}: duplicate IDs`);
    idsByFile.set(file, new Set(ids));
  }
  for (const page of Object.values(pages)) {
    const file = pageFile(page.path);
    for (const [, href] of output.get(file)!.matchAll(/\bhref="([^"]+)"/g)) {
      const url = new URL(href, `https://example.test${base}${page.path}`);
      if (url.origin !== 'https://example.test' || !url.hash || !url.pathname.startsWith(base)) continue;
      const target = pageFile(decodeURIComponent(url.pathname.slice(base.length)));
      if (!idsByFile.has(target)) continue;
      assert.ok(idsByFile.get(target)!.has(decodeURIComponent(url.hash.slice(1))), `${file}: ${href}`);
    }
  }
});

test('all public pages ship content and accessible navigation without JavaScript', () => {
  for (const page of Object.values(pages)) {
    const html = readOutput(pageFile(page.path));
    assert.equal((html.match(/<main\b/g) || []).length, 1);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.match(html, /<main id="main-content"[^>]*tabindex="-1">/);
    assert.match(html, /href="#main-content">Skip to main content/);
    assert.match(html, /<nav\b[^>]*aria-label="Primary navigation">/);
    assert.ok(html.includes(`href="${base}basaltwater.html"`));
    assert.ok(html.includes(`href="${base}portfolio.html"`));
    assert.ok(html.includes(`href="${base}profile.html"`));
    assert.ok(html.includes(`href="${base}#open-source"`));
    assert.doesNotMatch(html, /<site-link|<content-area|<page-header|<page-footer|id="app"/);
    if (page.layout === 'article') assert.doesNotMatch(html, /<script[^>]+type="module"/);
  }
  assert.match(readOutput('privacy.html'), /<h1>Privacy Policy<\/h1>/);
  assert.match(readOutput('privacy.html'), /Effective Date: April 11, 2025/);
  assert.ok(readOutput('basaltwater.html').includes(`href="${base}basaltwater.html" aria-current="page"`));
});

test('homepage and profile README include the same repository catalogue and demos', () => {
  const html = readOutput('index.html');
  const readme = readFileSync('README.md', 'utf8').replace(/\s+/g, ' ');
  for (const group of repositoryGroups) {
    assert.ok(html.includes(`href="#${group.id}"`), group.title);
    assert.ok(readme.includes(`### ${group.title}`), group.title);
    const listing = html.match(new RegExp(`<article aria-labelledby="${group.id}">([\\s\\S]*?)</article>`))?.[1];
    assert.ok(listing, group.title);
    for (const project of group.projects) {
      const url = githubRepositoryUrl(project);
      assert.ok(listing.includes(`href="${url}"`), project.name);
      assert.ok(listing.includes(escapeHtml(project.description)), project.name);
      assert.ok(readme.includes(`[${project.name}](${url}) — ${project.description}`), project.name);
      if (project.id) assert.ok(listing.includes(`id="${project.id}"`), project.name);
      if (project.demo) {
        assert.ok(listing.includes(`href="${project.demo}"`), project.name);
        assert.ok(readme.includes(`](${project.demo})`), project.name);
      }
      if (project.screenshot) {
        const galleryLabel = escapeHtml(`${project.name} screenshot`);
        const gallery: string | undefined = listing.split(`<image-scroller aria-label="${galleryLabel}" compact>`)[1]?.split('</image-scroller>')[0];
        const thumb = resolveSitePath(project.screenshot.path.replace('assets/', 'assets/thumbs/'), base);
        assert.ok(gallery, project.name);
        assert.ok(gallery.includes(`src="${thumb}" alt="${escapeHtml(project.screenshot.alt)}"`), project.name);
        assert.ok(gallery.includes(`href="${resolveSitePath(project.screenshot.path, base)}"`), project.name);
      }
    }
  }
  assert.match(html, /id="basaltwater"/);
  assert.match(html, /id="open-source"/);
});

test('game listings share public links and the Antistatic gallery has working video fallbacks', () => {
  const readme = readFileSync('README.md', 'utf8');
  const home = readOutput('index.html');
  for (const [game, detail] of [[projects.antistatic, 'antistatic.html'], [projects.blackjack, 'portfolio.html']] as const) {
    for (const { href } of game.links.filter(link => link.href.startsWith('https://'))) {
      assert.ok(readme.includes(`](${href})`), href);
      for (const html of [home, readOutput(detail)]) assert.ok(html.includes(`href="${href}"`), href);
    }
  }
  for (const path of ['antistatic.html', 'portfolio.html']) {
    const gallery = readOutput(path).split('<image-scroller aria-label="Antistatic">')[1]?.split('</image-scroller>')[0];
    assert.ok(gallery, path);
    for (const image of antistaticGallery) {
      assert.ok(gallery.includes(`href="${image.video ?? resolveSitePath(image.path, base)}"`), image.path);
    }
  }
});

test('portfolio content retains career details, guide anchors, and usable gallery fallbacks', () => {
  const portfolio = readOutput('portfolio.html');
  assert.match(portfolio, /Senior UI Engineer @ Zazzle.com/);
  assert.match(portfolio, /Application Developer @ Dexter Solutions/);
  for (const id of ['antistatic', 'end-of-blackjack', 'vector-pose', 'basaltwater', 'foodguide', 'website', 'zazzle', 'dexter', 'air-dash-online', 'work-samples']) {
    assert.ok(portfolio.includes(`id="${id}"`), id);
  }
  const game = readOutput('antistatic.html');
  for (const id of ['refresh', 'guide', 'energy', 'familiar', 'differences', 'shields-and-energy', 'controllers', 'control-rebinding']) {
    assert.ok(game.includes(`id="${id}"`), id);
  }
  for (const html of [portfolio, game, readOutput('index.html')]) {
    const fallbackImages = [...html.matchAll(/<image-scroller\b[^>]*>([\s\S]*?)<\/image-scroller>/g)];
    assert.ok(fallbackImages.length > 0);
    for (const [, gallery] of fallbackImages) {
      const images = [...gallery.matchAll(/<img\b([^>]+)>/g)];
      assert.ok(images.length > 0);
      assert.equal((gallery.match(/<a\b/g) || []).length, images.length);
      for (const [, attrs] of images) {
        assert.match(attrs, /alt="[^"]+"/);
        const source = attrs.match(/src="([^"]+)"/)![1];
        assert.ok(source.startsWith(`${base}assets/thumbs/`), source);
        assert.ok(existsSync(resolve('dist', decodeURIComponent(source.slice(base.length)))), source);
        const original = decodeURIComponent(source.slice(base.length)).replace('assets/thumbs/', 'assets/');
        const preview = galleryPreviewPath(original);
        const declared = attrs.match(/data-preview="([^"]+)"/)?.[1];
        assert.equal(declared, preview ? base + preview : undefined, original);
        if (preview) assert.ok(existsSync(resolve('dist', preview)), preview);
      }
    }
    assert.doesNotMatch(html, /\{sitePath|\{' '\}|slot="content"/);
  }
});

test('home focuses on playable projects and links to separate career pages', () => {
  const home = readOutput('index.html');
  for (const project of Object.values(projects)) {
    assert.ok(home.includes(`id="${project.id}"`), project.name);
    assert.ok(home.includes(escapeHtml(project.name)), project.name);
    assert.ok(home.includes(escapeHtml(project.description)), project.name);
    assert.ok(home.includes(escapeHtml(project.credit.label)), project.name);
  }
  assert.doesNotMatch(home, /Senior UI Engineer|Application Developer/);
  assert.ok(home.indexOf('id="games"') < home.indexOf('id="tools"'));
  assert.ok(home.includes(`href="${base}portfolio.html"`));
  assert.ok(home.includes(`href="${base}profile.html"`));
});

test('profile HTML and Markdown use shared career records and accurate project credits', () => {
  const html = readOutput('profile.html');
  const markdown = readOutput('profile.md');
  assert.equal(markdown, renderProfileMarkdown());
  assert.ok(html.includes(escapeHtml(profile.summary)));
  assert.ok(markdown.includes(profile.summary));
  for (const job of experience) {
    assert.ok(html.includes(escapeHtml(job.title)), job.title);
    assert.ok(html.includes(escapeHtml(job.description)), job.title);
    assert.ok(markdown.includes(job.description), job.title);
    assert.ok(html.includes(escapeHtml(job.contribution)), job.title);
    assert.ok(markdown.includes(job.contribution), job.title);
  }
  for (const social of socialLinks) assert.ok(html.includes(social.href));
  assert.match(html, /application\/ld\+json/);
  assert.ok(html.includes(`"url":"${siteOrigin}/profile.html"`));
  for (const content of [html, markdown, readOutput('portfolio.html'), readOutput('index.html')]) {
    assert.ok(content.includes('https://kikiala.bandcamp.com/'));
    assert.ok(content.includes('kikiala'));
  }
  assert.ok(readOutput('portfolio.html').includes(escapeHtml(projectCredits['air-dash-online'].detail)));
  assert.ok(readOutput('antistatic.html').includes(escapeHtml(projectCredits.antistatic.detail)));
  assert.match(html, /Sole programmer/);
  assert.match(markdown, /community contributions/);
});

test('sitemap uses canonical URLs and excludes optional shop routes', () => {
  const sitemap = readOutput('sitemap.xml');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls, Object.values(pages).filter(page => page.sitemap).map(page => `${siteOrigin}/${page.path}`));
  assert.doesNotMatch(sitemap, /shop/);
});

test('shop artifacts appear only in an explicitly enabled build', () => {
  const enabled = process.env.VITE_SHOP === '1';
  for (const path of ['shop/index.html', 'shop/admin.html', 'shop/success.html']) {
    assert.equal(existsSync(resolve('dist', path)), enabled, path);
    if (enabled) assert.match(readOutput(path), /name="robots" content="noindex"/);
  }
});
