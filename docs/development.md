# Site development

Use Node.js 26.15.0 or a newer Node 26 release.
[`.nvmrc`](../.nvmrc) selects the major release used by CI.

```bash
nvm install && nvm use       # optional, if using nvm
npm ci
npm run dev                 # http://localhost:3000
npm run build               # production output in dist/
npm run preview             # preview the build
```

The build type-checks the frontend. Development and build scripts generate thumbnails from
`public/assets/`. Thumbnails, dependencies, and `dist/` are untracked output.
Preserve source media and the curated archives in `public/etc/`.

The default build excludes the unfinished shop; its routes return 404 in ordinary
development. Use `npm run dev:shop` or `npm run build:shop` to enable it, alongside
the [Go API](../server/README.md). `VITE_API_BASE` defaults to
`http://localhost:8080` locally and the site’s origin in production. All `VITE_`
settings are public; keep secrets in the API environment.

## Hosting paths

Root-domain builds use `/`. For the
[GitHub Pages copy](https://bluehexagons.github.io/bluehexagons/), use the same
base for build, checks, and preview:

```bash
VITE_BASE_PATH=/bluehexagons/ npm run build
VITE_BASE_PATH=/bluehexagons/ npm run check:site
VITE_BASE_PATH=/bluehexagons/ npm run preview
```

`VITE_BASE_PATH` must be an absolute URL path. A trailing slash is added if
needed. Canonical URLs, social preview images, and the sitemap always point to `bluehexagons.com`.
Development and preview return 404 for unknown routes.

## Checks

Before pushing, build and check both frontend modes, then run the backend checks:

```bash
npm run build && npm run check:site
VITE_BASE_PATH=/bluehexagons/ npm run build && VITE_BASE_PATH=/bluehexagons/ npm run check:site
npm run build:shop && VITE_SHOP=1 npm run check:site
cd server
go mod verify
go vet ./...
go test -race ./...
```

Run `check:site` after each build, before another build replaces `dist/`. Match
its `VITE_BASE_PATH` and `VITE_SHOP` settings to the build. Check new pages at both
`/` and `/bluehexagons/`.

The suite covers metadata, navigation, local links and fragments in HTML and
documentation, gallery fallbacks, profile consistency, and shop exclusion.
Temporary fixtures test nested pages through development, build, and preview.
GitHub Actions checks the public site at both hosting paths, the optional
shop, and the API. The separate
[Pages workflow](../.github/workflows/static.yml) only publishes when enabled.
A passing repository check does not establish which revision either site serves.

For interactive changes, run the optional Chromium suite against a fresh build:

```bash
npx playwright install chromium  # once, and after Playwright updates
npm run build
npm run check:browser
```

The suite starts and stops preview on `127.0.0.1:4175`. It checks desktop and phone
layouts, navigation without JavaScript, gallery keyboard controls and modal
focus, video activation, fragment links, and expandable content when resizing,
reattaching, or printing. Responsive checks cover every public page at phone,
landscape, tablet, and wide desktop sizes, larger text, rotating an open gallery,
and native touch swipes, scrolling, and pinch zoom.
Match `VITE_BASE_PATH` to the build for a project URL.
Failure traces stay in the ignored `test-results/` directory. Browser tests run
separately from the fast CI checks; see [Playwright’s browser setup](https://playwright.dev/docs/browsers)
for platform requirements.

For the desktop public site suite in Firefox, use the same build and base.
Mobile emulation and touch gestures stay in the Chromium suite.

```bash
npx playwright install firefox
npm run check:firefox
```

The optional shop browser tests intercept API requests and use local fixtures.
They require no API server or payment credentials.

```bash
npm run build:shop
VITE_SHOP=1 npm run check:browser -- shop.spec.ts
```

Also check the skip link, profile printing, and gestures on a physical phone. Bind
manual preview to loopback with `--host 127.0.0.1`. Native Windows coverage has
not been established.

## Content and architecture

The site uses Vite’s multipage mode. All public pages contain their content and
navigation in static HTML; the homepage and profile remain usable without JavaScript.

| Source | Purpose |
| --- | --- |
| [`src/index.html`](../src/index.html) | Games and projects homepage; retains `#open-source` and `#basaltwater` |
| [`src/portfolio.html`](../src/portfolio.html) | Detailed work samples and galleries |
| [`src/profile.html`](../src/profile.html) | Printable resume and contact information |
| [`src/site.ts`](../src/site.ts) | Page metadata, navigation, and canonical URLs |
| [`src/content/projects.ts`](../src/content/projects.ts) | Project summaries, media, links, credits, and public repository catalogue |
| [`src/content/profile.ts`](../src/content/profile.ts) | Career records for the HTML resume and generated `/profile.md` |

Keep detailed narratives in one HTML entry. The shared renderers in
[`build/content.ts`](../build/content.ts) supply project cards, credits, and the
profile. [`build/site-html.ts`](../build/site-html.ts) expands markers before Vite
processes HTML and emits `sitemap.xml` and `profile.md`; do not duplicate these in
`public/`.

The shared CSS bundles the regular and bold Latin subsets of Fira Sans from
`@fontsource/fira-sans`. The build includes the font license under `assets/`.
Public pages load their fonts and preview images locally. The video player
contacts YouTube only after activation.

Shared content markers:

- `site:projects:games`, `site:projects:tools`,
  `site:projects:collaborative`, `site:projects:past`: homepage collections.
- `site:credit:PROJECT-ID`: contribution credits.
- `site:project-repositories`: public repositories and category navigation.
- `site:gallery:NAME` uses a named gallery from [the shared renderer](../build/content.ts).
  The names are `antistatic`, `characters`, `foodguide`, `zazzle`, `air-dash`, and
  `work-samples`. Use `site:stores:antistatic` for the game's external links.
- `site:profile` and `site:person`: the resume and its structured data.

Use these inside HTML comments, for example `<!-- site:credit:antistatic -->`.
Keep the catalogue in the [GitHub profile README](../README.md) in sync with
the website. Update [`public/llms.txt`](../public/llms.txt) when public source
links change. Check new repository links while signed out. Use a public project
page or storefront when source is private.

## Adding a page

1. Create an HTML entry and register its path, title, description, label, layout,
   and sitemap eligibility in `src/site.ts`. Use `''` for the homepage,
   `projects/example.html` for a file, or `projects/example/` backed by
   `src/projects/example/index.html`. Paths are relative to the hosting base.
   Missing, duplicate, and unregistered entries fail validation.
2. Copy an existing page’s structure. Put `<!-- site:head -->` after the charset
   declaration, and wrap content with `site:layout-start` and `site:layout-end`
   comments. These generate metadata, navigation, the skip link, main landmark,
   and footer. Keep page-specific head elements in the entry.
3. Choose `article` with `/case-study.css` for a case study, or `portfolio` with
   `/portfolio.css` for the wider layout. Add `/portfolio.ts` only for galleries
   or expandable sections. Add primary navigation links when useful.
4. Use `%BASE_URL%` for internal anchor URLs and `sitePath()` for links created
   by browser code. Use root-relative image and head asset URLs; Vite applies
   the hosting base. Keep existing URLs stable.
5. Build and check both hosting bases. Add behavior checks for new interactions.

`src/shop/` is exempt from the public registry and included only with
`VITE_SHOP=1`. Its metadata stays separate, with no public navigation or sitemap
entries.

## Styles and components

`base.css` holds shared typography and tokens. `portfolio-content.css` holds
portfolio content styles; `page.css` shares introductions and credits. Page
stylesheets compose these with layout, link, and footer styles. Components load
`component.css` (reset and accessibility rules) plus their own styles.
Both page shells share `navigation.css` for wrapping and touch target sizes.

`portfolio.ts` adds galleries and expandable sections without replacing page
content. The optional shop uses `bootstrap.ts` and the `css.css` compatibility
entry. `elements/index.ts` is an unused, explicit all-components entry point.

Expandable sections keep their main control above the preview. Expanded content
has a second collapse action at the end, which returns focus and the viewport
to the main control. Give each section a descriptive `aria-label` beginning with
“Show more”; the label is also visible. Sections that fit hide both controls.
If a focused control disappears after resizing, focus moves to the content.
Fragment links and keyboard focus reveal clipped content automatically.
Printing shows all content and hides the controls.

## Image galleries

Add original asset paths, visual descriptions, and optional captions to
[`projects.ts`](../src/content/projects.ts). The shared renderer wraps each
thumbnail in a link to the original image or video so galleries work without
JavaScript. The build generates thumbnails and smaller WebP previews for
JPEG and PNG gallery images under `/assets/thumbs/`. Enlarging an image or
failing to load a preview fetches the original. WebP screenshots and animated
GIFs use their original files when selected.

`data-link-override` preserves video destinations. Supported YouTube URLs offer
an embedded player using the privacy-enhanced host; playback loads only after
activation. Switching items, returning to the preview, closing the viewer, or
removing the gallery stops playback. Other video hosts retain external links.

Arrows, thumbnails, Left/Right, Home/End, and horizontal swipes navigate images.
Vertical touch scrolling and pinch zoom stay native. Escape, Close, or a backdrop
click dismisses the enlarged viewer and returns focus. Reduced-motion settings
disable animations; there is no automatic advance.
In short landscape windows, the viewer places its controls beside the image.
Long captions scroll independently and can receive keyboard focus.
With larger text or less space, it uses a scrolling layout with Close kept visible.

## Deployment

See [Basaltwater integration](basaltwater.md) for deployment, optional shop setup,
backups, and cleanup. Basaltwater is optional for local builds and tests;
Linux deployment uses Bash and the Go build script.
