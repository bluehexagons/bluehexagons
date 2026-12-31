# Basaltwater integration

## Development and CI

Use the native commands in the [development guide](development.md) and
[API guide](../server/README.md). Basaltwater is optional. To use its pinned Node
runtime, run `basaltw node doctor --json`, install a missing pin with
`basaltw node install`, then run `basaltw node exec -- npm run build`.

Keep the [manifest’s](../basaltwater.json) `ci.install`, `ci.build`, and `ci.test`
stages aligned with [GitHub Actions](../.github/workflows/checks.yml). Explicit
stages avoid fallback to deployment hooks. Each frontend build must pass
`check:site` before the next replaces `dist/`; the shop check uses `VITE_SHOP=1`.
CI leaves shop output in `dist/`; deployment builds a fresh artifact separately.

Race tests require CGO and a C compiler. The release binary disables CGO; its
build script requires Bash and `file`.

```bash
basaltw manifest validate --json
```

See [project tooling](https://github.com/bluehexagons/basaltwater/blob/main/docs/agents/project-tooling.md)
for CI execution and runtime selection. GitHub Actions uses native commands.

## Site deployment

The committed manifest runs `npm ci && npm run build` and serves `dist/` at `/`,
using `.nvmrc` for Node selection. The optional GitHub Pages workflow builds separately
for `/bluehexagons/`. Keep that base separate from the root domain. Check the
deployment status and actual URL independently of repository checks.

On a configured controller, validate deployment inputs with a dry run:

```bash
basaltw setup server_web web.example.com deploy \
  --deploy site.example.com https://github.com/bluehexagons/bluehexagons.git \
  --dry-run
```

Substitute the saved target and HTTPS/access settings. A dry run does not build
or test the project. To build elsewhere, add `--build-on SAVED-BUILDER` after
enrolling the builder. The manifest's `build_runtimes` asks for Node only, since
the site does not use the Go API. See the shared
[deployment guide](https://github.com/bluehexagons/basaltwater/blob/main/docs/services/deployments.md)
for provisioning, grants, and activation.

### Caching

Basaltwater marks fingerprinted files under `_immutable/` as unchanging for a year and has
browsers check everything else before use. See
[its caching rules](https://github.com/bluehexagons/basaltwater/blob/main/docs/services/deployments-manifests.md#addresses-caching-and-headers)
and keep Cloudflare's **Browser Cache TTL** on **Respect Existing Headers**. Update the
controller before redeploying, because older versions send `no-cache` for these files.
Missing pages use the site's `404.html`.

After a deployment, check the headers and files that visitors receive:

```bash
basaltw manifest live-checks --check site
```

The manifest's `live_checks` can also run every six hours on a machine
[set up for them](https://github.com/bluehexagons/basaltwater/blob/main/docs/services/release-and-live-checks.md#run-them-automatically).
`demos` checks, once a week, the linked browser projects that have no check of their own.
Add a page there when `src/content/projects.ts` links to a new one.

Compare two builds with
[`basaltw agent browser measure-page`](https://github.com/bluehexagons/basaltwater/blob/main/docs/agents/browser-automation.md#measure-a-page-load).

Deployments build in a fresh directory. On the target, encoded images stay in the build
account's home under `.cache/bluehexagons/`, so later builds reuse them. A saved builder
starts each build with an empty home and encodes every image again.

### Contact links

Published email links use [Cloudflare’s opt-out comments](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/#prevent-cloudflare-from-obfuscating-email)
so they work with JavaScript disabled. Keep the comments around the whole link
to preserve both the visible address and the `mailto:` destination. After
deployment, check the returned HTML for direct `mailto:` links.

## Optional shop deployment

The shop is unfinished and disabled by default. To resume development, replace
the manifest’s `build_runtimes` and `components` with those below, retaining its
`ci` stages.
Commit the change on the deployment branch and validate the manifest.

```json
{
  "version": 1,
  "build_runtimes": ["go", "node"],
  "components": [
    {
      "name": "site",
      "type": "static",
      "domain": "{{domain}}",
      "build": "npm ci && npm run build:shop",
      "output": "dist"
    },
    {
      "name": "shop-api",
      "type": "service",
      "domain": "{{domain}}",
      "path": "/api",
      "build": "server/deploy/build.sh",
      "binary": "server/bx-server",
      "port": "auto",
      "runtime_binding": "shop-api",
      "runtime_env": {
        "LISTEN_ADDR": "127.0.0.1:{{port}}",
        "DB_PATH": "{{data_dir}}/bluehexagons.db",
        "SHOP_UPLOAD_DIR": "{{data_dir}}/shop_uploads"
      },
      "health": "/api/health",
      "sqlite_backup": "{{data_dir}}/bluehexagons.db",
      "backup_retention": 14
    }
  ]
}
```

Node comes from `.nvmrc`, and Go must satisfy `server/go.mod`. The build defaults
to Linux/amd64 and needs the `file` command.
Basaltwater creates the service account, hardened unit, loopback port, and Nginx
`/api` route, preserving the prefix. Keep the component name and deployment
destination stable so persistent data remains attached.

`runtime_binding` works for builds on the target and on a saved builder. With
`--build-on`, add `--build-target-auto` to approve the new service. Keep payment
secrets out of committed `runtime_env` values and builder grants.

Before activation, an administrator prepares the
[runtime binding](https://github.com/bluehexagons/basaltwater/blob/main/docs/services/runtime-bindings.md)
on the target:

1. Copy the [environment example](../server/deploy/.env.example) to
   `/etc/basaltwater/runtime-secrets/shop-api.env`, owned by root with mode `0600`.
2. Map the `shop-api` ID to that file in `/etc/basaltwater/runtime-bindings.json`,
   with component `shop-api` and the site's release directory as `deployment_root`.

Provision the file through private operator configuration. Set HTTPS `BASE_URL`
and `FRONTEND_ORIGIN`, admin settings, and staging payment keys. The manifest
supplies `LISTEN_ADDR`, `DB_PATH`, and `SHOP_UPLOAD_DIR`.

Verify `/api/health`, shop pages, and staging payments before enabling checkout.
Build checks alone do not establish checkout readiness.

## Shop backup and restore

Deployment creates a consistent SQLite backup before replacing a release and
retains 14 backups. Uploads, private configuration, and changes since the last
deployment need separate operational backups.

Capture a recoverable snapshot:

1. Enter maintenance, block writes, and stop the API. Keep it stopped until both
   the database and uploads are captured.
2. Use SQLite’s `.backup` on `{{data_dir}}/bluehexagons.db`, saving to a private
   backup directory. Do not copy only the live `.db` file while WAL writes are possible.
3. Copy `{{data_dir}}/shop_uploads/`, preserving names and permissions. Record
   the release commit, time, and checksums. Back up private configuration separately.
4. Run `PRAGMA integrity_check`, verify checksums, restart the API, and check
   `/api/health` before ending maintenance. Keep an encrypted off-host copy with
   an explicit retention policy.

For a restore drill, use isolated staging with outbound payment and webhook
traffic disabled. Stop the service and preserve its current data. Restore the
matching database and uploads under its own `{{data_dir}}`; remove stale `-wal`
and `-shm` sidecars only while stopped and after preserving the old set. Restore
ownership, private permissions, and staging configuration, then start the
matching release. Verify integrity, health, and an uploaded file. Do not replay
live payments.

Production recovery uses the same stopped-service procedure under maintenance.
Release rollback does not restore database state or uploads. Checkout and
restore drills still require staging validation.

## Artifacts and cleanup

The [cleanup adapter](../.basaltwater/cleanup.json) identifies `dist/` and
`public/_immutable/` as reproducible output, along with `public/assets/thumbs/` from
older checkouts. If that legacy directory is present, remove it before building so
Vite does not copy it into `dist/`. The other files in `public/assets/` are source
media. Recreate dependencies with `npm ci` and the API binary with `server/deploy/build.sh`.

Inspect cleanup metadata and preview the output rule:

```bash
basaltw agent storage project /absolute/path/to/checkout --json
basaltw agent storage clean-generated /absolute/path/to/checkout --rule site-output
```

Stop builds and preview servers first. Removal with `--apply` requires explicit
authorization; the policy grants no standing deletion permission. For native
cleanup, inspect the same directories and remove only authorized generated output.

Keep raw logs and captures outside Git or in ignored `artifacts/review/`.
Archive only sanitized evidence with an index and provenance under
`artifacts/archive/YYYY-MM-DD--milestone/`. Preserve curated archives, source
media, databases, uploads, and private configuration. See the shared
[cleanup guide](https://github.com/bluehexagons/basaltwater/blob/main/docs/agents/project-cleanup.md).
