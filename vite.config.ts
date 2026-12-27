import { defineConfig, type Plugin } from 'vite';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { siteHtmlPlugin } from './build/site-html.ts';
import { htmlEntries, normalizeBasePath } from './build/entries.ts';
import { pages } from './src/site.ts';

const projectRoot = dirname(fileURLToPath(import.meta.url));
const base = normalizeBasePath(process.env.VITE_BASE_PATH || '/');
const sourceRoot = resolve(projectRoot, 'src');

// The shop/account UI is optional: it is only built when VITE_SHOP=1. By
// default `npm run build` excludes everything under src/shop/, so the static
// site ships with no store or login UI in the output bundle.
const includeShop = process.env.VITE_SHOP === '1';

const entries = htmlEntries(sourceRoot, Object.values(pages), includeShop);

// Preload the small hashed fonts referenced by the compiled public CSS.
const preloadFonts: Plugin = {
  name: 'preload-public-fonts',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(_, { bundle, path }) {
      if (!bundle || path.startsWith('/shop/')) return;
      return Object.keys(bundle).filter(file => /\/fira-sans-(?:basic|titles)-.*\.woff2$/.test(file)).map(file => ({
        tag: 'link',
        attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: `${base}${file}` },
        injectTo: 'head-prepend' as const,
      }));
    },
  },
};

const jsxInjectPlugin: Plugin = {
  name: 'jsx-inject',
  enforce: 'pre',
  transform(code, id) {
    if (/\.[jt]sx$/.test(id)) {
      return { code: `import { h, Fragment } from '@/jsx';\n${code}` };
    }
  },
};

export default defineConfig({
  // Base directory for resolving imports
  root: 'src',
  appType: 'mpa',
  base,

  plugins: [siteHtmlPlugin(sourceRoot, Object.values(pages), includeShop), preloadFonts, jsxInjectPlugin],

  // Where to output the built files
  build: {
    outDir: '../dist',
    // Basaltwater lets browsers keep hashed files from here for a year. Files in
    // public/ keep fixed names, so they stay outside it and get checked for changes.
    assetsDir: '_immutable',
    // Every supported browser preloads modules itself.
    modulePreload: { polyfill: false },
    emptyOutDir: true,
    rolldownOptions: {
      input: entries,
    }
  },

  // Serve static assets from this directory during development
  publicDir: '../public',

  // Configure server options
  server: {
    port: 3000,
  },

  // Explicitly configure asset handling
  resolve: {
    alias: {
      '@': sourceRoot,
      '/assets': resolve(projectRoot, 'public/assets'),
    }
  },

  oxc: {
    jsx: {
      runtime: 'classic',
      pragma: 'h',
      pragmaFrag: 'Fragment',
    },
  },
});
