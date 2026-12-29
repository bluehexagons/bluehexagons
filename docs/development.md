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
Preserve source media and the curated archives in `public/etc/`. Source files from
the retired Antistatic site are kept in [source media](../source-media/antistatic-legacy/README.md).
The former `/etc/antistatic/` pages redirect to the current Antistatic pages.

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
[Pages workflow](../.github/workflows/static.yml) publishes the GitHub Pages copy
from each push to `main`.
A passing repository check does not establish which revision either site serves.

For interactive changes, run the optional Chromium suite against a fresh build:

```bash
npx playwright install chromium  # once, and after Playwright updates
npm run build
npm run check:browser
```

The suite starts and stops preview on `127.0.0.1:4175`. It checks desktop and phone
layouts, navigation without JavaScript, catalogue filters and history,
redirects from moved sections, gallery keyboard controls and modal
focus, video activation, fragment links, and expandable content when resizing,
reattaching, or printing. Responsive checks cover every public page at phone,
landscape, tablet, and wide desktop sizes, larger text, rotating an open gallery,
and native touch swipes, scrolling, and pinch zoom. They also compare navigation
positions with and without web fonts and check gallery and catalogue dimensions
before and after delayed scripts run.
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

The site uses Vite’s multipage mode. The public pages include their content and
navigation in static HTML. Without JavaScript, the catalogue has category links
and a complete list of projects, and galleries link to original media.

| Source | Purpose |
| --- | --- |
| [Homepage](../src/index.html) | Released games, browser games, and selected projects |
| [Projects](../src/projects.html) | Full catalogue with [optional filtering](../src/projects.ts) |
| [Antistatic](../src/antistatic.html) | Game, trailers, [player guide](../src/antistatic-guide.html), and [engine](../src/antistatic-engine.html) |
| [End of Blackjack](../src/end-of-blackjack.html) | Demo, screenshots, prototype, and credits |
| [Food Guide](../src/foodguide.html) and [Vector Pose](../src/vector-pose.html) | Browser and desktop editions, examples, and source |
| [Basaltwater](../src/basaltwater.html) | Infrastructure case study |
| [Work samples](../src/portfolio.html) | Independent projects, professional contributions, and galleries |
| [Résumé](../src/profile.html) | Printable résumé and contact information |
| [Page registry](../src/site.ts) | Metadata, navigation, and canonical URLs |
| [Project records](../src/content/projects.ts) | Project descriptions, media, links, credits, and repositories |
| [Career records](../src/content/profile.ts) | HTML résumé and generated `/profile.md` |

Keep each detailed narrative in one HTML entry. [Project renderers](../build/projects.ts)
select featured projects and combine the releases, repositories, and earlier work
for the catalogue. [Shared renderers](../build/content.ts) supply credits,
galleries, and résumé content. [The HTML plugin](../build/site-html.ts) expands
markers before Vite processes HTML and emits `sitemap.xml` and `profile.md`.
Keep these generated files out of `public/`.

[Catalogue filtering](../src/projects.ts) stores the search and category in
the `q` and `category` query parameters. To link to a category, include a matching
fragment so the link also works without scripts, as in
`projects.html?category=browser-games#browser-games`. Preserve incoming
bookmarks when moving a section. `renderMovedLinks` generates fallback links on
the original page. [The bookmark script](../src/moved-links.ts) follows the
targeted link automatically when JavaScript is available.

Public pages preload small Fira Sans subsets listed in [`fonts.css`](../src/fonts.css) and use
`font-display: optional` so a late download cannot reflow the page. Regular and bold
hold the characters this site uses; extra-bold holds just the wordmark and the
homepage release titles. The complete Latin files from `@fontsource/fira-sans` cover
any other character, but add a download of about 25 KB each. The site checks
report text outside a subset. The build includes the font license under `assets/`.

To extend a subset, install [fontTools](https://fonttools.readthedocs.io/en/latest/subset/)
with Brotli support. Pass it the `unicode-range` from
`fonts.css`, updating both together:

```bash
pyftsubset node_modules/@fontsource/fira-sans/files/fira-sans-latin-400-normal.woff2 \
  --unicodes='U+20-7E, ...' --layout-features+=tnum --flavor=woff2 \
  --output-file=src/fonts/fira-sans-basic-400.woff2
```

The video player contacts YouTube only after activation.

## Caching and navigation

Files under `/_immutable/` have a hash in their names, and
[Basaltwater lets browsers keep them for a year](basaltwater.md#caching). Vite writes its
output there, and the image generator adds `_immutable/images/`. Everything a page loads by
itself comes from there, so a repeat visit checks only the HTML. Files in `public/`
keep fixed names and get checked on each use. Never put a file with a fixed name in
`_immutable/`.

Pages carry [speculation rules](https://developer.mozilla.org/en-US/docs/Web/API/Speculation_Rules_API)
that fetch another page's HTML when a visitor hovers over or presses its link. Browsers
without support ignore them.

Basaltwater deployments and GitHub Pages use [`404.html`](../src/404.html) for missing
pages. Vite's local servers return a plain 404 for missing routes.

The [public background](../src/hexagons.svg) is a Potrace vector trace of
[hobith’s original tile](../public/assets/b6bg_b.png). The shapes that cross
an edge repeat on the opposite side. Keep the source image and artist credit
when editing it. [Glass styles](../src/glass.css) apply the grain and border
separately from the background so the foreground stays sharp.

Use the shared content markers in HTML comments such as `<!-- site:credit:antistatic -->`.

- `site:home`, `site:catalogue`, and `site:work` render the three project collections.
- `site:project-intro:PROJECT-ID` renders the project title, introduction, and actions.
- `site:antistatic-trailers` renders direct video links from `antistaticTrailers` in
  [project data](../src/content/projects.ts). Put the official YouTube poster stills in
  `public/assets/antistatic/`. The first item is the featured trailer. Keep older
  footage in `antistaticArchive` and current screenshots in `antistaticGallery`.
- `site:credit:PROJECT-ID` renders the contribution credit.
- `site:gallery:NAME` renders a named gallery from [the shared renderer](../build/content.ts).
- `site:moved-links` preserves links to relocated sections.
- `site:profile` and `site:person` render the résumé and its structured data.

Keep the [GitHub profile README](../README.md) focused on selected work and
link to the website for the full catalogue. Update [llms.txt](../public/llms.txt)
when public source links change. Check new repository links while signed out.
Use a public project page or storefront when source is private.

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

`base.css` holds shared typography and tokens. `site-shell.css` styles public
navigation, actions, and the footer. `home.css` and `projects.css` cover the
homepage and catalogue respectively. `portfolio-content.css` holds portfolio
styles and `page.css` shares introductions and credits. Components load
`component.css` (reset and accessibility rules) plus their own styles.

`portfolio.ts` adds galleries and expandable sections without replacing page
content. The optional shop uses `bootstrap.ts` and the `css.css` compatibility
entry. `elements/index.ts` is an unused, explicit all-components entry point.

Expandable sections keep their main control above the preview. Expanded content
has a second collapse action at the end, which returns focus and the viewport
to the main control. Give each section a descriptive `aria-label` beginning with
“Show more”; the label is also visible. Sections that fit hide both controls.
If a focused control disappears after resizing, focus moves to the content.
Sections measure themselves together before changing the page. Keep new measurements
in `prepareUpdate` so a long guide needs one layout instead of one per section.
Fragment links and keyboard focus reveal clipped content automatically.
Printing shows all content and hides the controls.

## Image galleries

Add original asset paths, visual descriptions, and optional captions to
[`projects.ts`](../src/content/projects.ts). The shared renderer wraps each
thumbnail in a link to the original image or video so galleries work without
JavaScript. The first image uses the same preview as the interactive gallery.
Both versions use [the shared layout](../src/elements/gallery-layout.css) so
enabling controls keeps the content below the gallery in place.
The build generates three WebP sizes of every image in a subdirectory of
`public/assets/`, writing them under `/_immutable/images/`. [`gallery.ts`](../build/gallery.ts)
defines the sizes: `thumb` for pickers and small tiles, `small` for the catalogue and
narrow layouts, and `preview` for the gallery stage. Use `imageSources` to offer
several sizes of a landscape image at least as wide as the largest one.
Previews of animated GIFs keep every frame, and other sizes show the first.

Each generated name includes a hash of the original, its size and the encoder settings,
so changing any of them changes the address. [The generator](../scripts/generate-thumbs.ts)
skips names it already has and removes outdated ones. It keeps copies in
`~/.cache/bluehexagons/images` (or under `XDG_CACHE_HOME`) so new checkouts and deployments
skip the encoding. A full set takes about 4 MB, and the cache is safe to delete. If you
change how the generator encodes without changing `imageEncoding`, delete the cache and
`public/_immutable/`, and change the recipe in `imageVariantPath` so addresses change too.

Pages never embed full-size originals. Enlarging a still image or failing to load a
preview fetches the original; animations enlarge their preview and link to the original.
Set `priority` on a gallery visible when its page opens. Its first image loads at once
and moves into the interactive gallery. Other galleries load as they approach the viewport.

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
