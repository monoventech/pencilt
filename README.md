# Pencilt

Pencilt is a markdown editor. You write in plain text and read it typeset like a book. One Svelte app runs on the web at app.pencilt.com, on macOS, Windows and Linux through Tauri, and on phones through Capacitor. This repository also holds the marketing site at pencilt.com and the update server for the desktop app.

## Quick start

You need [Bun](https://bun.sh) 1.4.4 or later and Node 22.17 or later. Bun installs and runs everything, but a few command-line tools it starts (Vite, Playwright, the Capacitor CLI) run on Node.

```bash
git clone git@github.com:monoventech/pencilt.git
cd pencilt
bun install
bun run dev:web
```

Open <http://localhost:5173>. The first screen asks you to start writing or import notes. In the browser, notes are kept in IndexedDB, so nothing leaves your machine.

Use Bun for every install and script. There is one lockfile, `bun.lock`, at the root; don't run npm, yarn or pnpm in this repo.

## Common tasks

### Run each app

| App            | Command               | Address                                     |
| -------------- | --------------------- | ------------------------------------------- |
| Web app        | `bun run dev:web`     | <http://localhost:5173>                     |
| Desktop app    | `bun run dev:desktop` | Opens a Tauri window that loads the web app |
| Marketing site | `bun run dev:website` | <http://localhost:5174>                     |

The desktop app needs Rust and the [Tauri prerequisites](https://tauri.app/start/prerequisites/) for your system. The first build compiles for several minutes; later builds are quick.

### Check your work before you commit

```bash
bun run lint     # ESLint, then Prettier in check mode
bun run check    # svelte-check for the apps, tsc for the packages
bun run test     # unit tests (bun test)
bun run format   # rewrite files with Prettier
```

All four must pass. CI runs them, builds both web apps and runs the end-to-end tests on every push to `main` and on every pull request.

### Run the end-to-end tests

The web app and the site each have a Playwright suite, including axe accessibility checks on the main screens.

```bash
bunx playwright install chromium   # once per machine
bun run test:e2e
```

Each suite builds its app and serves the production build, so the tests see what ships. To run one suite, run `bun run test:e2e` inside `apps/web` or `apps/website`.

### Build the phone apps

The Android and iOS projects aren't in git. One command builds the web app for Capacitor, creates any missing native project, generates the icons and splash screens from `apps/mobile/assets`, sets the app version and syncs:

```bash
cd apps/mobile
bun run build
bun run open:android   # or open:ios
```

Always build the web app this way for phones: it sets `CAPACITOR_ENV=1`, which bundles the Capacitor plugins that a plain web build leaves out. (The Tauri CLI does the same for the desktop app with `TAURI_ENV_PLATFORM`.)

Android needs Android Studio and SDK 36. iOS needs Xcode; Capacitor 8 uses Swift Package Manager, so CocoaPods isn't required. Signed release builds are made in Android Studio and Xcode.

### Release the desktop app

Desktop releases come from a version tag. On `main`, run:

```bash
./scripts/release.sh 0.3.0
```

The script bumps the version in `tauri.conf.json` and `apps/desktop/package.json`, commits, tags `v0.3.0` and pushes. The tag starts the Release Desktop workflow, which builds macOS (universal), Windows and Linux into a draft release and signs the updater files with the `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` secrets. The script waits for the builds, then publishes the draft. Installed apps pick it up through the update server.

The first release from this repository needs two more changes, because older releases live in a private archive: set `GITHUB_REPO` in `workers/updater/wrangler.toml` to `monoventech/pencilt` and deploy the worker, and turn on `publicReleases` in `apps/website/src/lib/config.ts`.

Write the release notes for people before you tag: add `apps/website/src/content/changelog/v0.3.0.md` and an entry to `CHANGELOG.md`. The workflow uses that changelog file as the release notes, which the desktop app shows when it offers the update. The web app and pencilt.com deploy when `main` is pushed.

### Regenerate the installer art and link preview

The Windows installer images, the macOS disk image background and the link preview image (`og-image.png`) for pencilt.com and the web app are drawn from the brand SVGs in `packages/ui/src/brand/svg`. After a brand change, update those SVGs and run:

```bash
cd packages/ui
bun run brand-art
```

It needs Playwright's Chromium (`bunx playwright install chromium`). Favicons and app icons are made from the brand kit's own PNG and SVG files, not by this script.

### Update the update server

```bash
cd workers/updater
bunx wrangler deploy
```

You need a Cloudflare login with access to the `pencilt-updater` worker. It answers at `https://updates.pencilt.com` and reads releases from the GitHub repository named by `GITHUB_REPO` in `wrangler.toml`, using its `GITHUB_TOKEN` secret. Until the first release is published from this repository, `GITHUB_REPO` points at the private archive that holds the releases up to 0.2.6.

## Reference

### Repository layout

| Path                 | What it is                                                                                                                     |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `apps/web`           | The app itself, SvelteKit 3 with Svelte 5. The desktop and phone apps load its build.                                          |
| `apps/desktop`       | The Tauri 2 shell: window settings, icons and capabilities in `src-tauri`.                                                     |
| `apps/mobile`        | The Capacitor 8 shell, brand assets and the script that prepares the native projects.                                          |
| `apps/website`       | pencilt.com, prerendered with SvelteKit.                                                                                       |
| `packages/ui`        | The Monoven tokens with the Pencilt product layer, self-hosted fonts, the logo components and shared buttons, tabs and badges. |
| `packages/themes`    | The four papers and the stylesheet the reading view and HTML export share.                                                     |
| `packages/editor`    | CodeMirror setup, markdown rendering, formatting commands, and PDF and HTML export.                                            |
| `packages/storage`   | Storage adapters for IndexedDB, Tauri files and Capacitor files.                                                               |
| `workers/updater`    | The Cloudflare Worker behind desktop updates and download links.                                                               |
| `scripts/release.sh` | The desktop release script.                                                                                                    |

### Scripts at the root

| Script                                                        | What it does                                               |
| ------------------------------------------------------------- | ---------------------------------------------------------- |
| `dev`                                                         | Starts every app's dev task through Turborepo.             |
| `dev:web`, `dev:desktop`, `dev:website`                       | Starts one app.                                            |
| `build`                                                       | Builds everything.                                         |
| `build:web`, `build:desktop`, `build:mobile`, `build:website` | Builds one app.                                            |
| `lint`                                                        | Runs ESLint and checks formatting with Prettier.           |
| `format`                                                      | Formats the repository with Prettier.                      |
| `check`                                                       | Type-checks every workspace.                               |
| `test`                                                        | Runs the unit tests.                                       |
| `test:e2e`                                                    | Runs the Playwright suites.                                |
| `clean`                                                       | Removes build output, including the Tauri `target` folder. |

### Where notes are stored

| Platform | Storage                                                                                                           |
| -------- | ----------------------------------------------------------------------------------------------------------------- |
| Web      | IndexedDB in the browser. Settings can download every note as `.md` files in a zip.                               |
| Desktop  | A folder of `.md` files, `~/Documents/Pencilt` unless you choose another. Folders in the app are folders on disk. |
| Phone    | `.md` files in a `Pencilt` folder in the app's documents.                                                         |

Preferences such as theme, paper and fonts live in `localStorage` on each device, not with the notes.

### Update server endpoints

| Endpoint                                          | Returns                                                                                        |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `/latest.json`                                    | The Tauri update manifest, with download links pointing back at the worker.                    |
| `/latest-release`                                 | The newest version, its date, and the name and size of each installer. pencilt.com reads this. |
| `/download/latest/{dmg,msi,exe,deb,rpm,appimage}` | The newest installer for one platform.                                                         |
| `/download/{tag}/{file}`                          | A specific release file.                                                                       |

## How it fits together

### One app, three shells

`apps/web` is the whole product. Tauri and Capacitor load its static build and add native file access. The app checks which shell it's in at runtime and picks a storage adapter to match. Phone-sized screens get their own layouts in `src/lib/components/phone`; everything else uses the desktop layout.

### Write, Split and Read

Each note has three views. Write is CodeMirror with the markdown marks left visible. A line decoration hangs heading hashes, list markers, task boxes and quote marks in the left margin, so prose starts on a clean edge. Split shows the source beside the rendered page. Read renders the note with markdown-it, sanitises it with DOMPurify and sets it on the chosen paper.

### Papers and the design system

The look comes from the Monoven design system with a Pencilt layer on top: graphite neutrals, one violet accent and Newsreader for reading. Those tokens live in `packages/ui/src/styles/pencilt.css`, and both apps import that file.

Papers replaced the old colour themes. Each paper sets typography and colours for light and dark, and the same paper drives the reading view, HTML export, image export and PDF export. PDFs use the standard PDF fonts (Times, Helvetica or Courier), picked to match the paper.

### Copy

Interface text uses sentence case, no em dashes, and verbs on buttons. Anything not built yet says "coming soon" and has no button. Every claim on the site must be true of the shipped app. In `apps/website/src/lib/config.ts`, `sourceIsPublic` shows the GitHub links and the "open source" wording, and `publicReleases` shows the link to the GitHub releases page. Turn `publicReleases` on once the first release is published from this repository.

## Getting help and contributing

- Bugs and ideas: open an issue on GitHub.
- Before you start on a big change, open an issue so we can agree on the approach. Run lint, check and the tests before you open a pull request.
- Desktop build trouble: run `bun run clean` and build again; the Rust `target` folder gets large.

## License

Pencilt is open source under the [MIT License](LICENSE).
