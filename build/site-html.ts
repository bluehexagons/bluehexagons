import { readFileSync } from 'node:fs';
import { posix, relative } from 'node:path';
import type { Plugin } from 'vite';
import { navigationLinks, pageFile, pages, resolveSitePath, siteOrigin, type Page } from '../src/site.ts';
import { artworkCredit, copyrightNotice } from '../src/content/footer.ts';
import { escapeHtml } from './html.ts';
import { projects } from '../src/content/projects.ts';
import { renderNamedGallery, renderGameLinks, renderBlackjackDetail, renderCredit, renderPerson, renderProfile, renderProfileMarkdown, renderProjectRepositories, renderProjects, renderRepositoryLinks } from './content.ts';

export function renderHead(page: Page): string {
  // Vite rewrites asset URLs in head links; give it a source-root URL so the
  // hosting base is applied exactly once in development as well as production.
  const icon = '/assets/icon.png';
  const canonical = escapeHtml(`${siteOrigin}/${page.path}`);
  const gamePage = page.path === pages.antistatic.path;
  const image = gamePage ? projects.antistatic.images[0] : { path: 'assets/b6.png', alt: 'Blue hexagonal logo for bluehexagons' };
  const imageUrl = escapeHtml(new URL(image.path, siteOrigin).href);
  return `<title>${escapeHtml(page.title)}</title>
    <meta name="description" content="${escapeHtml(page.description)}" />
    <meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="bluehexagons" />
    <meta property="og:title" content="${escapeHtml(page.title)}" />
    <meta property="og:description" content="${escapeHtml(page.description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:image" content="${imageUrl}" />
    <meta property="og:image:alt" content="${escapeHtml(image.alt)}" />
    <meta name="twitter:card" content="${gamePage ? 'summary_large_image' : 'summary'}" />
    <meta name="twitter:title" content="${escapeHtml(page.title)}" />
    <meta name="twitter:description" content="${escapeHtml(page.description)}" />
    <meta name="twitter:image" content="${imageUrl}" />
    <meta name="twitter:image:alt" content="${escapeHtml(image.alt)}" />
    <link rel="icon" sizes="64x64" type="image/png" href="${icon}" />
    <link rel="apple-touch-icon" href="${icon}" />`;
}

function renderLayoutStart(page: Page, base: string): string {
  const links = navigationLinks(base, resolveSitePath(page.path, base))
    .map(link => `<a href="${escapeHtml(link.href)}"${link.current ? ' aria-current="page"' : ''}>${escapeHtml(link.label)}</a>`)
    .join('\n');
  const header = `<header class="site-nav page-panel"><nav aria-label="Primary navigation">${links}</nav></header>`;
  if (page.layout === 'portfolio') {
    return `<a class="skip-link" href="#main-content">Skip to main content</a>
      <div class="content_area">
        <div class="content_area__background" aria-hidden="true"></div>
        <div class="content_wrapper">
          ${header}
          <main id="main-content" class="content_main" tabindex="-1">`;
  }
  return `<a class="skip-link" href="#main-content">Skip to main content</a>
    <div class="case-study-shell">
      ${header}
      <main id="main-content" tabindex="-1">`;
}

function renderLayoutEnd(page: Page, base: string): string {
  if (page.layout === 'portfolio') {
    return `</main></div></div>
      <footer class="site-footer">
        <div class="copyright">
          ${escapeHtml(copyrightNotice(new Date().getFullYear()))}
          <a href="${artworkCredit.href}" target="_blank" rel="noopener noreferrer">${artworkCredit.name}<span class="link__new-tab"> (opens in a new tab)</span></a>.
        </div>
        <ul class="links-container">
          <li><a href="${escapeHtml(resolveSitePath(pages.profile.path, base))}">Profile / resume</a></li>
          <li><a href="${escapeHtml(resolveSitePath('profile.md', base))}">Concise profile</a></li>
          <li><a href="${escapeHtml(resolveSitePath(pages.privacy.path, base))}">Privacy</a></li>
        </ul>
      </footer>`;
  }
  return `</main>
      <footer class="case-study-footer">
        <a href="${escapeHtml(resolveSitePath('', base))}">Games &amp; projects</a> ·
        <a href="${escapeHtml(resolveSitePath(pages.portfolio.path, base))}">Portfolio</a> ·
        <a href="${escapeHtml(resolveSitePath(pages.profile.path, base))}">Profile / resume</a> ·
        <a href="${escapeHtml(resolveSitePath('profile.md', base))}">Concise profile</a> ·
        <a href="${escapeHtml(resolveSitePath(pages.privacy.path, base))}">Privacy</a> ·
        <a href="mailto:loren@bluehexagons.com">Contact Loren</a>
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
        const result = html.replace('<!-- site:head -->', () => renderHead(page))
          .replace('<!-- site:repository-links -->', () => renderRepositoryLinks(base))
          .replace('<!-- site:project-repositories -->', () => renderProjectRepositories(base))
          .replace(/<!-- site:projects:([a-z-]+) -->/g, (_, group: string) => renderProjects(group, base))
          .replace(/<!-- site:credit:([a-z-]+) -->/g, (_, id: string) => renderCredit(id))
          .replace('<!-- site:profile -->', () => renderProfile(base))
          .replace('<!-- site:person -->', renderPerson)
          .replace('<!-- site:project-detail:blackjack -->', () => renderBlackjackDetail(base))
          .replace('<!-- site:stores:antistatic -->', () => renderGameLinks(projects.antistatic, base))
          .replace(/<!-- site:gallery:([a-z-]+) -->/g, (_, id: string) => renderNamedGallery(id, base))
          .replace('<!-- site:layout-start -->', () => renderLayoutStart(page, base))
          .replace('<!-- site:layout-end -->', () => renderLayoutEnd(page, base));
        if (result.includes('<!-- site:')) throw new Error(`Unknown site marker in ${path || 'index.html'}`);
        return result;
      },
    },
    generateBundle() {
      const fontLicense = new URL(import.meta.resolve('@fontsource/fira-sans/LICENSE'));
      this.emitFile({ type: 'asset', fileName: 'assets/fira-sans-license.txt', source: readFileSync(fontLicense) });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: renderSitemap(registeredPages) });
      this.emitFile({ type: 'asset', fileName: 'profile.md', source: renderProfileMarkdown() });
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
