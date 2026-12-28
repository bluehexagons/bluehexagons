import assert from 'node:assert/strict';
import { existsSync, globSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import test from 'node:test';
import { navigationLinks, pageFile, pages, resolveSitePath, siteOrigin } from '../src/site.ts';
import { normalizeBasePath } from '../build/entries.ts';
import sharp from 'sharp';
import { encodeImage, imageVariantPath, imageVariants, logoPath } from '../build/gallery.ts';
import { escapeHtml } from '../build/html.ts';
import { renderProfileMarkdown } from '../build/content.ts';
import { emailContact, experience, profile, socialLinks } from '../src/content/profile.ts';
import { airDashGallery, antistaticArchive, antistaticGallery, antistaticTrailers, githubRepositoryUrl, projects, projectCredits, repositoryGroups } from '../src/content/projects.ts';

const base = normalizeBasePath(process.env.VITE_BASE_PATH || '/');
const readOutput = (path: string) => readFileSync(resolve('dist', path), 'utf8');

test('navigation handles project hosting, index aliases, fragments, and dedicated content pages', () => {
  for (const prefix of ['/', '/bluehexagons/']) {
    for (const home of [prefix, `${prefix}index.html`]) {
      const links = navigationLinks(prefix, home);
      assert.deepEqual(links.filter(link => link.current).map(link => link.href), [prefix]);
      assert.equal(links.find(link => link.label === 'Projects')?.href, `${prefix}projects.html`);
      assert.equal(links.find(link => link.label === 'Work samples')?.href, `${prefix}portfolio.html`);
      assert.equal(links.find(link => link.label === 'Résumé')?.href, `${prefix}profile.html`);
    }
    const links = navigationLinks(prefix, `${prefix}projects.html`);
    assert.deepEqual(links.filter(link => link.current).map(link => link.label), ['Projects']);
    assert.equal(navigationLinks(prefix, `${prefix}privacy.html`).some(link => link.current), false);
    assert.equal(navigationLinks(prefix, `${prefix}profile.html`).find(link => link.current)?.label, 'Résumé');
  }
  assert.equal(resolveSitePath('/assets/icon.png', '/bluehexagons'), '/bluehexagons/assets/icon.png');
});

test('every public page has complete generated metadata and base-aware assets', () => {
  for (const page of Object.values(pages)) {
    const html = readOutput(pageFile(page.path));
    assert.equal((html.match(/<title>/g) || []).length, 1, page.path);
    assert.ok(html.includes(`<title>${escapeHtml(page.title)}</title>`), page.path);
    assert.ok(html.includes(`content="${escapeHtml(page.description)}"`), page.path);
    assert.equal(html.includes(`rel="canonical" href="${siteOrigin}/${page.path}"`), page !== pages.notFound, page.path);
    assert.equal(html.includes('name="robots" content="noindex"'), page === pages.notFound, page.path);
    assert.ok(html.includes(`property="og:url" content="${siteOrigin}/${page.path}"`), page.path);
    assert.ok(html.includes(`property="og:title" content="${escapeHtml(page.title)}"`), page.path);
    const featured = [projects.antistatic, projects.blackjack, projects.foodguide, projects.vectorPose];
    const image = featured.find(item => item.page === page.path)?.images[0].path ?? 'assets/b6.png';
    assert.ok(existsSync(resolve('dist', image)), image);
    assert.ok(html.includes(`property="og:image" content="${siteOrigin}/${image}"`), page.path);
    assert.ok(html.includes(`name="twitter:image" content="${siteOrigin}/${image}"`), page.path);
    assert.match(html, /property="og:image:alt" content="[^"]+"/);
    assert.match(html, /name="twitter:image:alt" content="[^"]+"/);
    assert.ok(html.includes(`rel="icon" sizes="64x64" type="image/png" href="${base}assets/icon.png"`), page.path);
    assert.ok(html.includes(`<img src="${base}${logoPath()}"`), page.path);
    const rules = JSON.parse(html.match(/<script type="speculationrules">([^<]+)</)![1]);
    const destinations = rules.prefetch[0].where.href_matches;
    assert.ok(destinations.includes(base) && destinations.includes(`${base}projects.html`), page.path);
    assert.ok(destinations.every((path: string) => path.startsWith(base) && !path.includes('*')), page.path);
    assert.ok(!destinations.includes(`${base}404.html`), page.path);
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

test('files that browsers keep for a year have fingerprinted names and nothing else needs one', () => {
  const files = globSync('_immutable/**/*.*', { cwd: 'dist' });
  assert.ok(files.length > 0);
  // Basaltwater's cache rule. Vite and the image generator both have to satisfy it.
  for (const file of files) assert.match(`/${file}`, /\/_immutable\/[^?]+[.-][a-z0-9_-]{8,64}\.(?:js|css|woff2|png|webp|svg)$/i);
  for (const page of Object.values(pages)) {
    const html = readOutput(pageFile(page.path));
    // Everything a page loads by itself must need no check on a later visit.
    const loaded = [...html.matchAll(/<(?:img|script)\b[^>]*?\ssrc="([^"]+)"|<link rel="(?:stylesheet|modulepreload|preload)"[^>]*href="([^"]+)"/g)];
    assert.ok(loaded.length > 0, page.path);
    for (const [, source, href] of loaded) assert.ok((source ?? href).startsWith(`${base}_immutable/`), `${page.path}: ${source ?? href}`);
  }
});

test('a smaller WebP file is still resized when its dimensions exceed the variant', async t => {
  const directory = mkdtempSync(resolve(tmpdir(), 'site-webp-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const source = resolve(directory, 'source.webp');
  const width = 320;
  const height = 220;
  const pixels = Buffer.from(Array.from({ length: width * height * 3 }, (_, index) => (index * 67) % 251));
  await sharp(pixels, { raw: { width, height, channels: 3 } }).webp({ quality: 1 }).toFile(source);
  const output = await encodeImage(source, 'thumb');
  assert.ok(statSync(source).size < output.length, 'the smaller original would have been reused');
  const resized = await sharp(output).metadata();
  assert.ok(resized.width <= imageVariants.thumb.width && resized.height <= imageVariants.thumb.height);
});

test('site fonts and their license ship locally under the hosting base', () => {
  const css = globSync('_immutable/*.css', { cwd: 'dist' }).map(readOutput).join('\n');
  assert.doesNotMatch(css, /url\(["']?https?:/);
  const fonts = [...css.matchAll(/url\(["']?([^"')]+\.woff2)["']?\)/g)].map(match => match[1]);
  assert.ok(fonts.length > 0);
  for (const font of fonts) {
    assert.ok(font.startsWith(base), font);
    assert.ok(existsSync(resolve('dist', font.slice(base.length))), font);
  }
  for (const page of Object.values(pages)) {
    const html = readOutput(pageFile(page.path));
    const preloads = [...html.matchAll(/<link rel="preload" as="font"[^>]*href="([^"]+)"/g)];
    assert.deepEqual(new Set(preloads.map(match => match[1])), new Set(fonts.filter(font => /-(?:basic|titles)-/.test(font))), page.path);
    assert.equal(preloads.length, 3, page.path);
  }
  assert.match(readOutput('assets/fira-sans-license.txt'), /SIL OPEN FONT LICENSE/);
});

test('the preloaded font subsets cover the text on every public page', () => {
  const css = readFileSync('src/fonts.css', 'utf8');
  function covers(file: string) {
    const ranges = css.split('@font-face').find(rule => rule.includes(file))!.match(/unicode-range:([^;]+)/)![1]
      .split(',').map(range => range.trim().slice(2).split('-').map(code => parseInt(code, 16)));
    return (character: string) => ranges.some(([from, to = from]) => character.codePointAt(0)! >= from && character.codePointAt(0)! <= to);
  }
  const [latin, basic, titles] = ['latin-400', 'basic-400', 'titles-800'].map(covers);
  for (const [complete, subset] of [['latin-400', 'basic-400'], ['latin-700', 'basic-700'], ['latin-800', 'titles-800']]) {
    const [inComplete, inSubset] = [complete, subset].map(covers);
    const shared = Array.from({ length: 0x10000 }, (_, code) => String.fromCharCode(code)).filter(character => inComplete(character) && inSubset(character));
    assert.deepEqual(shared, [], `${complete} overlaps ${subset}`);
  }
  const text = (html: string) => new Set(html.replace(/<(script|style)[\s\S]*?<\/\1>|<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/\s/g, ' '));
  for (const page of Object.values(pages)) {
    const html = readOutput(pageFile(page.path));
    // Arrows outside the Latin files already use a system font.
    assert.deepEqual([...text(html)].filter(character => latin(character) && !basic(character)), [], page.path);
    const extraBold = [...html.matchAll(/class="brand"[\s\S]*?<strong>([^<]+)|class="cover-title">([^<]+)/g)].map(match => match[1] ?? match[2]);
    assert.ok(extraBold.length > 0, page.path);
    assert.deepEqual([...text(extraBold.join(''))].filter(character => !titles(character)), [], page.path);
  }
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
    assert.ok(html.includes(`href="${base}projects.html"`));
    assert.ok(html.includes(`href="${base}portfolio.html"`));
    assert.ok(html.includes(`href="${base}profile.html"`));
    assert.ok(html.includes(`href="${base}"`));
    assert.doesNotMatch(html, /<site-link|<content-area|<page-header|<page-footer|id="app"/);
    if (page.layout === 'article') assert.doesNotMatch(html, /<script[^>]+type="module"/);
  }
  const policy = readOutput('privacy.html');
  assert.match(policy, /<h1>Privacy Policy<\/h1>/);
  assert.match(policy, /Effective Date: December 27, 2026/);
  assert.match(policy, /Settings → Privacy → View Privacy Policy/);
  assert.match(policy, /metrics for 30 days, crash and netplay reports for 90 days, and feedback for 365 days/);
  assert.ok(readOutput('projects.html').includes(`href="${base}projects.html" aria-current="page"`));
});

test('published contact links opt out of Cloudflare email rewriting', () => {
  const pagesWithContact = Object.values(pages).map(page => pageFile(page.path));
  const emailLinksOutsideOptOut = /<a\b[^>]*\bhref="mailto:/i;
  for (const file of pagesWithContact) {
    const html = readOutput(file);
    assert.match(html, /<!--email_off--><a href="mailto:/, file);
    const rest = html.replace(/<!--email_off-->[\s\S]*?<!--\/email_off-->/g, '');
    assert.doesNotMatch(rest, emailLinksOutsideOptOut, file);
  }
  const profileHtml = readOutput('profile.html');
  assert.ok(profileHtml.includes(`<!--email_off--><a href="${emailContact.href}">${emailContact.text}</a><!--/email_off-->`));
  assert.match(profileHtml, /<!--email_off--><a href="https:\/\/mastodon\.[^"]+">Mastodon — @[^<]+<\/a><!--\/email_off-->/);
});

test('archived games request only files that ship with them', () => {
  const entries = globSync('etc/{blastpals,blastzone,ocelli}/**/*.{htm,html}', { cwd: 'dist' });
  assert.equal(entries.length, 4);
  for (const entry of entries) {
    const scripts = [...readOutput(entry).matchAll(/<script\b[^>]*?\ssrc="([^"]+)"/g)].map(match => match[1]);
    assert.ok(scripts.length > 0, entry);
    for (const script of scripts) assert.ok(existsSync(resolve('dist', dirname(entry), script)), `${entry}: ${script}`);
  }
});

test('the retired Antistatic site ships only redirects to current pages', () => {
  const files = globSync('etc/antistatic/**/*', { cwd: 'dist' })
    .filter(file => statSync(resolve('dist', file)).isFile());
  assert.equal(files.length, 15);
  assert.ok(files.includes('etc/antistatic/index.html'));
  for (const file of files) {
    assert.ok(file.endsWith('.html'), file);
    const html = readOutput(file);
    assert.doesNotMatch(html, /<(?:img|iframe|script|video)\b/i, file);
    const href = html.match(/<a href="([^"]+)">Continue to the current Antistatic site<\/a>/)?.[1];
    assert.ok(href !== undefined && href.startsWith(base), file);
    assert.ok(html.includes(`http-equiv="refresh" content="0; url=${href}"`), file);
    const url = new URL(href, 'https://example.test');
    assert.equal(url.origin, 'https://example.test', href);
    const path = decodeURIComponent(url.pathname.slice(base.length));
    assert.ok(Object.values(pages).some(page => page.path === path), href);
    if (url.hash) {
      assert.ok(readOutput(path).includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), href);
    }
  }
  assert.equal(existsSync(resolve('dist', 'source-media')), false);
});

test('the catalogue lists every project once and keeps repository links, demos and screenshots', () => {
  const html = readOutput('projects.html');
  assert.equal(html.match(/<li id=/g)?.length, repositoryGroups.flatMap(group => group.projects).length + 5);
  for (const project of Object.values(projects)) {
    assert.ok(html.includes(`id="${project.id}"`), project.name);
    assert.ok(html.includes(escapeHtml(project.description)), project.name);
  }
  for (const group of repositoryGroups) {
    assert.ok(html.includes(`href="#${group.id}"`), group.title);
    const listing = html.match(new RegExp(`<section class="catalogue-group" aria-labelledby="${group.id}">([\\s\\S]*?)</section>`))?.[1];
    assert.ok(listing, group.title);
    for (const project of group.projects) {
      const url = githubRepositoryUrl(project);
      assert.ok(listing.includes(`href="${url}"`), project.name);
      assert.ok(listing.includes(escapeHtml(project.description)), project.name);
      if (project.id) assert.ok(listing.includes(`id="${project.id}"`), project.name);
      if (project.demo) {
        assert.ok(listing.includes(`href="${project.demo}"`), project.name);
      }
      if (project.screenshot) {
        const galleryLabel = escapeHtml(`${project.name} screenshot`);
        const gallery: string | undefined = listing.split(`<image-scroller aria-label="${galleryLabel}" compact>`)[1]?.split('</image-scroller>')[0];
        const small = resolveSitePath(imageVariantPath(project.screenshot.path, 'small'), base);
        assert.ok(gallery, project.name);
        assert.ok(gallery.includes(`src="${small}" alt="${escapeHtml(project.screenshot.alt)}"`), project.name);
        assert.ok(gallery.includes(`href="${resolveSitePath(project.screenshot.path, base)}"`), project.name);
      }
    }
  }
  assert.match(html, /id="basaltwater"/);
  assert.match(html, /id="open-source"/);
});

test('the detail pages and catalogue share public links', () => {
  const catalogue = readOutput('projects.html');
  for (const project of [projects.antistatic, projects.blackjack, projects.vectorPose, projects.foodguide, projects.basaltwater]) {
    const detail = readOutput(project.page);
    assert.ok(catalogue.includes(`href="${base}${project.page}"`));
    for (const { href } of project.links) {
      for (const html of [catalogue, detail]) assert.ok(html.includes(`href="${href}"`), href);
    }
  }
});

test('Antistatic links to 0.10 trailers with local posters and keeps earlier builds separate', () => {
  const landing = readOutput('antistatic.html');
  assert.ok(readOutput('index.html').includes(`href="${base}antistatic.html#trailers"`));
  assert.match(landing, /id="release-notes"[\s\S]*0\.10\.30/);
  assert.doesNotMatch(landing, /<iframe|<img[^>]+src="https?:/);
  const links = [...landing.matchAll(/<a class="trailer" href="([^"]+)">([\s\S]*?)<\/a>/g)];
  assert.equal(links.length, antistaticTrailers.length);
  for (const [index, { video, title, poster, duration }] of antistaticTrailers.entries()) {
    const [, href, contents] = links[index];
    assert.equal(href, video);
    assert.ok(contents.includes(escapeHtml(title)));
    assert.ok(contents.includes(duration));
    assert.ok(contents.includes(`src="${base}${imageVariantPath(poster, index ? 'small' : 'preview')}"`));
    assert.ok(readOutput('llms.txt').includes(video));
  }
  for (const [label, images] of [['Antistatic 0.10 screenshots', antistaticGallery], ['Earlier Antistatic builds', antistaticArchive]] as const) {
    const gallery = landing.split(`<image-scroller aria-label="${label}"`)[1]?.split('</image-scroller>')[0];
    assert.ok(gallery, label);
    for (const image of images) {
      assert.ok(gallery.includes(`href="${image.video ?? resolveSitePath(image.path, base)}"`), image.path);
    }
  }
  assert.doesNotMatch(landing.split('<details')[0], /0\.7 combo trailer|GtGyPGYhTdE/);
});

test('old homepage and game bookmarks have static destinations', () => {
  const home = readOutput('index.html');
  const landing = readOutput('antistatic.html');
  for (const id of ['open-source', 'collaborations', 'air-dash-online', 'past-projects', 'clicker', ...repositoryGroups.map(group => group.id)]) {
    assert.ok(home.includes(`id="${id}" href="${base}projects.html#`), id);
  }
  const guide = readOutput('antistatic-guide.html');
  for (const [, id] of guide.matchAll(/ id="([^"]+)"/g)) {
    if (id === 'main-content' || id === 'about-heading') continue;
    assert.ok(landing.includes(`id="${id}" href="${base}antistatic-guide.html#${id}"`), id);
  }
  assert.ok(landing.includes(`id="technical-summary" href="${base}antistatic-engine.html#technical-summary"`));
});

test('portfolio content retains career details, guide anchors, and usable gallery fallbacks', () => {
  const portfolio = readOutput('portfolio.html');
  assert.match(portfolio, /Senior UI Engineer @ Zazzle.com/);
  assert.match(portfolio, /Application Developer @ Dexter Solutions/);
  for (const id of ['antistatic', 'end-of-blackjack', 'vector-pose', 'basaltwater', 'foodguide', 'website', 'zazzle', 'dexter', 'air-dash-online', 'work-samples']) {
    assert.ok(portfolio.includes(`id="${id}"`), id);
  }
  const game = readOutput('antistatic-guide.html');
  for (const id of ['refresh', 'guide', 'energy', 'familiar', 'differences', 'shields-and-energy', 'controllers', 'control-rebinding']) {
    assert.ok(game.includes(`id="${id}"`), id);
  }
  for (const html of [portfolio, game, ...['antistatic', 'projects', 'end-of-blackjack', 'foodguide', 'vector-pose'].map(name => readOutput(`${name}.html`))]) {
    const fallbackImages = [...html.matchAll(/<image-scroller\b[^>]*>([\s\S]*?)<\/image-scroller>/g)];
    assert.ok(fallbackImages.length > 0);
    for (const [, gallery] of fallbackImages) {
      const images = [...gallery.matchAll(/<img\b([^>]+)>/g)];
      assert.ok(images.length > 0);
      assert.equal((gallery.match(/<a\b/g) || []).length, images.length);
      for (const [index, [, attrs]] of images.entries()) {
        assert.match(attrs, /alt="[^"]+"/);
        const source = attrs.match(/src="([^"]+)"/)![1];
        assert.ok(source.startsWith(`${base}_immutable/images/`), source);
        assert.ok(existsSync(resolve('dist', decodeURIComponent(source.slice(base.length)))), source);
        const preview = attrs.match(/data-preview="([^"]+)"/)![1];
        assert.ok(existsSync(resolve('dist', preview.slice(base.length))), preview);
        // The first image fills the stage. The rest are picker thumbnails.
        if (index === 0) assert.equal(source, preview);
        else assert.match(source, /\.thumb-[\da-f]{12}\.webp$/);
      }
    }
    assert.doesNotMatch(html, /\{sitePath|\{' '\}|slot="content"/);
  }
});

test('generated images match their declared widths and stay smaller than the originals', async () => {
  let responsive = 0;
  for (const page of Object.values(pages)) {
    const html = readOutput(pageFile(page.path));
    // Full-size originals belong in links, not in the page itself.
    assert.doesNotMatch(html, /<img[^>]+src="[^"]*\/assets\//, page.path);
    for (const [, sources] of html.matchAll(/<img[^>]+srcset="([^"]+)"/g)) {
      responsive++;
      for (const source of sources.split(', ')) {
        const [, path, width] = source.match(/^(\S+) (\d+)w$/)!;
        assert.ok(path.startsWith(base), path);
        const image = await sharp(resolve('dist', decodeURIComponent(path.slice(base.length)))).metadata();
        assert.equal(image.width, Number(width), path);
      }
    }
  }
  assert.ok(responsive > 0);
  for (const { path } of [...antistaticGallery, ...antistaticArchive, ...airDashGallery]) {
    for (const variant of Object.keys(imageVariants) as (keyof typeof imageVariants)[]) {
      assert.ok(statSync(resolve('dist', imageVariantPath(path, variant))).size < statSync(resolve('dist', path)).size, path);
    }
  }
  const animation = airDashGallery.find(image => image.path.endsWith('.gif'))!;
  const [original, preview] = await Promise.all([animation.path, imageVariantPath(animation.path, 'preview')]
    .map(path => sharp(resolve('dist', path), { animated: true }).metadata()));
  assert.deepEqual([preview.pages, preview.delay, preview.loop], [original.pages, original.delay, original.loop]);
});

test('home focuses on playable projects and links to separate career pages', () => {
  const home = readOutput('index.html');
  for (const project of [projects.antistatic, projects.blackjack, projects.vectorPose, projects.foodguide, projects.basaltwater]) {
    assert.ok(home.includes(`id="${project.id}"`), project.name);
    assert.ok(home.includes(escapeHtml(project.name)), project.name);
    assert.ok(home.includes(escapeHtml(project.pitch)), project.name);
    assert.ok(home.includes(`href="${base}${project.page}"`), project.page);
    assert.ok(readOutput('portfolio.html').includes(`href="${base}${project.page}"`), project.page);
  }
  assert.doesNotMatch(home, /<image-scroller|class="repository-list"|class="contribution"/);
  const demos = repositoryGroups.flatMap(group => group.projects).filter(project => project.demo && home.includes(`href="${project.demo}"`));
  assert.deepEqual(demos.map(project => project.name).sort(), ['Go Click', 'Snake 3D', 'Three in a Row']);
  assert.doesNotMatch(home, /Senior UI Engineer|Application Developer/);
  assert.ok(home.indexOf('id="games"') < home.indexOf('id="tools"'));
  assert.ok(home.includes(`href="${base}portfolio.html"`));
  assert.ok(home.includes(`href="${base}profile.html"`));
});

test('the GitHub profile highlights selected work with current links and credits', () => {
  const readme = readFileSync('README.md', 'utf8');
  for (const project of [projects.antistatic, projects.blackjack, projects.foodguide, projects.vectorPose, projects.basaltwater]) {
    assert.ok(readme.includes(project.name), project.name);
    for (const { href } of project.links) assert.ok(readme.includes(`](${href})`), href);
  }
  for (const { title, video } of antistaticTrailers.slice(0, 2)) {
    assert.ok(readme.includes(`[${title}](${video})`));
  }
  assert.ok(readme.includes(projects.blackjack.credit.contributors[0].href));
  assert.match(readme, /community contributions/);
  assert.match(readme, /sole programmer/);
  assert.ok(readme.includes(`](${siteOrigin}/#open-source)`));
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
  for (const content of [html, markdown, readOutput('portfolio.html'), readOutput('end-of-blackjack.html')]) {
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
