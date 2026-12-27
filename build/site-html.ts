import { readFileSync } from 'node:fs';
import { posix, relative } from 'node:path';
import type { Plugin } from 'vite';
import { navigationLinks, pageFile, pages, resolveSitePath, siteOrigin, type Page } from '../src/site.ts';
import { artworkCredit, copyrightNotices, trademarkNotice } from '../src/content/footer.ts';
import { emailContact } from '../src/content/profile.ts';
import { escapeHtml } from './html.ts';
import { projects } from '../src/content/projects.ts';
import { iconPath, logoPath } from './gallery.ts';
import { link, renderNamedGallery, renderCredit, renderPerson, renderProfile, renderProfileMarkdown } from './content.ts';
import { renderAntistaticTrailers, renderCatalogue, renderHome, renderMovedLinks, renderProjectIntro, renderWork } from './projects.ts';

const retiredAntistaticPages = new Map([
  ['etc/antistatic/index.html', pages.antistatic.path],
  ['etc/antistatic/buy.html', pages.antistatic.path],
  ['etc/antistatic/blog.html', `${pages.antistatic.path}#release-notes`],
  ['etc/antistatic/details.html', pages.guide.path],
  ['etc/antistatic/guide.html', pages.guide.path],
  ['etc/antistatic/presskit.html', `${pages.antistatic.path}#trailers`],
  ['etc/antistatic/privacy.html', `${pages.privacy.path}#antistatic`],
  ['etc/antistatic/readme.html', pages.guide.path],
  ['etc/antistatic/techstack.html', pages.engine.path],
  ...['carbon', 'helium', 'iron', 'rhodium', 'silicon', 'xenon'].map(character =>
    [`etc/antistatic/characters/${character}.html`, `${pages.guide.path}#${character}`] as const),
]);

function renderAntistaticRedirect(destination: string): string {
  const href = escapeHtml(destination);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="robots" content="noindex" />
  <meta http-equiv="refresh" content="0; url=${href}" />
  <title>Antistatic page moved</title>
</head>
<body>
  <p>This page moved. <a href="${href}">Continue to the current Antistatic site</a>.</p>
</body>
</html>`;
}

// Fetch a page when a visitor is about to follow its link. This takes just the
// HTML, and browsers skip it when saving data or battery.
function renderPrefetch(base: string, registeredPages: readonly Page[]): string {
  const paths = new Set(registeredPages.filter(page => !page.noindex)
    .flatMap(page => [page.path, pageFile(page.path)]));
  const rules = { prefetch: [{ where: { href_matches: [...paths].map(path => resolveSitePath(path, base)) }, eagerness: 'moderate' }] };
  return `<script type="speculationrules">${JSON.stringify(rules)}</script>`;
}

export function renderHead(page: Page, base: string, registeredPages: readonly Page[]): string {
  // Vite rewrites asset URLs in head links; give it a source-root URL so the
  // hosting base is applied exactly once in development as well as production.
  const icon = `/${iconPath}`;
  const canonical = escapeHtml(`${siteOrigin}/${page.path}`);
  const featured = [projects.antistatic, projects.blackjack, projects.foodguide, projects.vectorPose].find(item => item.page === page.path);
  const image = featured?.images[0] ?? { path: 'assets/b6.png', alt: 'Blue hexagonal logo for bluehexagons' };
  const imageUrl = escapeHtml(new URL(image.path, siteOrigin).href);
  return `<title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1" />
    ${page.noindex ? '<meta name="robots" content="noindex" />' : `<link rel="canonical" href="${canonical}" />`}
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="bluehexagons" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${imageUrl}" />
    <meta property="og:image:alt" content="${escapeHtml(image.alt)}" />
    <meta name="twitter:card" content="${featured ? 'summary_large_image' : 'summary'}" />
    <meta name="twitter:title" content="${escapeHtml(page.title)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta name="twitter:image" content="${imageUrl}" />
    <meta name="twitter:image:alt" content="${escapeHtml(image.alt)}" />
    <link rel="icon" sizes="64x64" type="image/png" href="${icon}" />
    <link rel="apple-touch-icon" href="${icon}" />
    ${renderPrefetch(base, registeredPages)}`;
}

function renderLayoutStart(page: Page, base: string): string {
  const links = navigationLinks(base, resolveSitePath(page.path, base))
    .map(link => `<a href="${escapeHtml(link.href)}"${link.current ? ' aria-current="page"' : ''}>${escapeHtml(link.label)}</a>`)
    .join('\n');
  return `<a class="skip-link" href="#main-content">Skip to main content</a>
    <div class="site-shell${page.layout === 'article' ? ' case-study-shell' : ''}">
      <header class="site-nav">
        <a class="brand" href="${escapeHtml(base)}">
          <img src="/${logoPath()}" width="44" height="44" alt="" />
          <span><strong>bluehexagons</strong><small>Games by Loren Crain</small></span>
        </a>
        <nav aria-label="Primary navigation">${links}</nav>
      </header>
      <main id="main-content"${page.layout === 'portfolio' && page.path ? ' class="glass"' : ''} tabindex="-1">`;
}

function renderLayoutEnd(base: string): string {
  const notices = copyrightNotices(new Date().getFullYear());
  return `</main>
      <footer class="public-footer">
        <span id="about-heading">Loren Crain, Southwest Missouri</span>
        <nav aria-label="Footer">
          <div>
            ${link(emailContact.href, emailContact.label, base)}
            <a href="https://github.com/bluehexagons">GitHub</a>
            <a href="https://bsky.app/profile/bluehexagons.com">Bluesky</a>
          </div>
          <div>
            <a href="${escapeHtml(resolveSitePath('profile.md', base))}">Concise profile</a>
            <a href="${escapeHtml(resolveSitePath(pages.privacy.path, base))}">Privacy</a>
          </div>
        </nav>
        <small>${notices.map(text => `<span>${escapeHtml(text)}</span>`).join(' ')}</small>
        <small>
          <span>${escapeHtml(trademarkNotice)}</span>
          <span><a href="${escapeHtml(artworkCredit.href)}">${escapeHtml(artworkCredit.name)}</a> ${escapeHtml(artworkCredit.contribution)}</span>
        </small>
      </footer>
    </div>`;
}

export function renderSitemap(registeredPages: readonly Page[] = Object.values(pages)): string {
  const urls = registeredPages.filter(page => page.sitemap)
    .map(page => `  <url><loc>${siteOrigin}/${page.path}</loc></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function siteHtmlPlugin(sourceRoot: string, registeredPages: readonly Page[], includeShop = false): Plugin {
  let base = '/';
  return {
    name: 'site-html',
    configResolved(config) { base = config.base; },
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const path = relative(sourceRoot, context.filename).replaceAll('\\', '/');
        const page = registeredPages.find(page => pageFile(page.path) === path);
        // Shop entries remain independent and opt-in.
        if (!page) {
          if (includeShop && path.startsWith('shop/')) return html;
          throw new Error(`Missing page metadata: ${path}`);
        }
        for (const marker of ['head', 'layout-start', 'layout-end']) {
          if (html.split(`<!-- site:${marker} -->`).length !== 2) {
            throw new Error(`Expected one site:${marker} in ${path || 'index.html'}`);
          }
        }
        const result = html.replace('<!-- site:head -->', () => renderHead(page, base, registeredPages))
          .replace('<!-- site:antistatic-trailers -->', renderAntistaticTrailers)
          .replace('<!-- site:home -->', () => renderHome(base))
          .replace('<!-- site:catalogue -->', () => renderCatalogue(base))
          .replace('<!-- site:work -->', () => renderWork(base))
          .replace('<!-- site:moved-links -->', () => renderMovedLinks(page, base))
          .replace(/<!-- site:project-intro:([a-z-]+) -->/g, (_, id: string) => renderProjectIntro(id))
          .replace(/<!-- site:credit:([a-z-]+) -->/g, (_, id: string) => renderCredit(id))
          .replace('<!-- site:profile -->', () => renderProfile(base))
          .replace('<!-- site:person -->', renderPerson)
          .replace(/<!-- site:gallery:([a-z-]+) -->/g, (_, id: string) => renderNamedGallery(id, base))
          .replace('<!-- site:layout-start -->', () => renderLayoutStart(page, base))
          .replace('<!-- site:layout-end -->', () => renderLayoutEnd(base));
        if (result.includes('<!-- site:')) throw new Error(`Unknown site marker in ${path || 'index.html'}`);
        return result;
      },
    },
    generateBundle() {
      const fontLicense = new URL(import.meta.resolve('@fontsource/fira-sans/LICENSE'));
      this.emitFile({ type: 'asset', fileName: 'assets/fira-sans-license.txt', source: readFileSync(fontLicense) });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap(registeredPages) });
      this.emitFile({ type: 'asset', fileName: 'profile.md', source: renderProfileMarkdown() });
      // Static hosts can follow these bookmarks without site scripts or server rules.
      for (const [fileName, path] of retiredAntistaticPages) {
        this.emitFile({ type: 'asset', fileName, source: renderAntistaticRedirect(resolveSitePath(path, base)) });
      }
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        let path: string;
        try {
          // Match Vite's decoded file paths before applying the feature gate.
          path = posix.normalize(decodeURIComponent(request.url?.split('?')[0] || '').replaceAll('\\', '/'));
        } catch {
          response.statusCode = 400;
          response.end('Malformed URL');
          return;
        }
        const entry = path.startsWith(base) ? path.slice(base.length) : path.replace(/^\//, '');
        if (entry.startsWith('etc/antistatic')) {
          const destination = retiredAntistaticPages.get(pageFile(entry))
            ?? retiredAntistaticPages.get(`${entry}.html`)
            ?? retiredAntistaticPages.get(`${entry}/index.html`);
          if (destination) {
            response.writeHead(302, { Location: resolveSitePath(destination, base) });
            response.end();
            return;
          }
        }
        if (!includeShop && (entry === 'shop' || entry.startsWith('shop/'))) {
          response.statusCode = 404;
          response.end('Not found');
          return;
        }
        if (path === '/profile.md' || path === resolveSitePath('profile.md', base)) {
          response.setHeader('Content-Type', 'text/markdown; charset=utf-8');
          response.end(renderProfileMarkdown());
          return;
        }
        if (path !== '/sitemap.xml' && path !== resolveSitePath('sitemap.xml', base)) return next();
        response.setHeader('Content-Type', 'application/xml; charset=utf-8');
        response.end(renderSitemap(registeredPages));
      });
    },
  };
}
