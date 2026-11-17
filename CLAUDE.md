# CLAUDE.md — Pouchen Myanmar Adidas Internal System Gallery

> **Project:** Enterprise-Grade Internal System Gallery
> **Organization:** Pouchen Myanmar Adidas | MM-IT PCB Team
> **Developed by:** ting.hah@pouchen.com.mm (Ext. 8-117-2093)
> **Group Email:** mpc.erp@pouchen.com.mm
> **Hosting:** Internal GitLab Pages (static, no backend, no authentication)

This file gives Claude Code (and human contributors) the context needed to work on this
repository correctly and consistently. Read `DESIGN.md` for full requirements, UI/UX
standards, localization rules, deployment, and the feedback/submission architecture.

---

## 1. Project Overview

A single-page, fully static web application that acts as a **catalog/gallery of internal
systems** used across Pouchen Myanmar Adidas factories. Visitors can:

- Browse system cards with clickable URLs, icons, descriptions, and multiple tags.
- Filter by **category** and **tags** (e.g., `Factory B150`, `Factory B160`, `PRD`, `QAS`).
- Search instantly across system names, descriptions, and tags.
- Switch the entire UI instantly between **မြန်မာ (Burmese)**, **English**, and **繁體中文 (Traditional Chinese)**.
- Toggle **dark / light** theme (persisted in `localStorage`).
- Submit **feedback** and **new system URL proposals** through a backend-free webhook
  pipeline (Microsoft Teams Incoming Webhook and/or Telegram Bot API).

There is **no login, no auth, no server-side code, and no database.** All data is static
and shipped with the site.

## 2. Repository Layout

```
/
├── CLAUDE.md                 # This file — contributor/agent context
├── DESIGN.md                 # Full requirements & design system documentation
├── README.md                 # Human-facing quick start & deployment guide
├── .gitignore                # Ignores config.js (webhook secrets), OS/editor junk
├── .gitlab-ci.yml            # GitLab Pages deployment pipeline
├── index.html                # Single entry point (SPA shell)
├── config.example.js         # Template for webhook configuration (copy → config.js)
├── css/
│   └── styles.css            # All styling: design tokens, components, themes, responsive
├── js/
│   ├── app.js                # App bootstrap: rendering, search, filters, routing of views
│   ├── theme.js              # Dark/light theme controller (FOUC-safe)
│   ├── i18n.js               # Localization engine + language switcher
│   ├── feedback.js           # Feedback & URL-submission forms → webhook delivery
│   └── data/
│       └── systems.js        # The system catalog (window.POUCHEN_SYSTEMS)
├── locales/
│   ├── en.json               # English strings
│   ├── my.json               # Burmese (မြန်မာ) strings
│   └── zh-TW.json            # Traditional Chinese (繁體中文) strings
└── assets/
    └── favicon.svg           # Site icon (inline-friendly SVG)
```

### Data & locale loading strategy

Data and locale files are **plain JS/JSON loaded at runtime via `fetch`**, so they can be
edited without touching application logic. Consequences:

- **Local preview requires an HTTP server** (`python3 -m http.server` or `npx serve`);
  opening `index.html` via `file://` will fail on `fetch` (browser CORS).
- Locale JSON must contain **every key present in `en.json`** (English is the source of
  truth). Missing keys fall back to English at runtime and log a console warning.

## 3. Architecture (No Backend)

```
Browser (static SPA on GitLab Pages)
 ├── renders catalog from js/data/systems.js
 ├── applies locale from locales/*.json
 ├── applies theme from localStorage / prefers-color-scheme
 └── feedback / submission forms
        │  POST JSON (fetch)
        ├─► Microsoft Teams Incoming Webhook  → Adaptive Card in a Teams channel
        └─► Telegram Bot API (sendMessage)    → message in a Telegram chat
 (fallback: mailto:mpc.erp@pouchen.com.mm)
```

- Webhook endpoints live in `config.js` (**git-ignored**; template in `config.example.js`).
  Alternative/complementary: build-time injection of `window.POUCHEN_CONFIG` via GitLab CI
  variables — see `DESIGN.md` §7.
- Never hard-code a webhook URL into tracked source files.

## 4. Conventions

### Code style
- **Vanilla HTML/CSS/JS only.** No frameworks, no bundler, no npm dependencies, no CDN
  resources (internal network may block external CDNs — everything must be self-hosted).
- ES2019+ is fine; avoid bleeding-edge syntax that older factory-floor browsers may lack.
- Two-space indentation; single quotes for JS strings; semantic HTML5.
- CSS uses **custom properties (design tokens)** defined in `:root` and overridden for
  `[data-theme="dark"]`. Never hard-code colors in component rules — always use tokens.
- All user-visible strings go through the i18n system (`t('key')`). **No literal UI text**
  in JS or HTML (except brand names like "SAP", "Pouchen Myanmar Adidas").

### Accessibility (non-negotiable)
- Semantic landmarks (`header`, `main`, `nav`, `footer`), labelled form controls,
  visible `:focus-visible` rings, keyboard-operable filters/cards/modals,
  `aria-live` for search result counts and form submission status,
  color contrast ≥ 4.5:1 in **both** themes, `prefers-reduced-motion` respected.

### Responsive
- Mobile-first CSS. Breakpoints: `640px`, `900px`, `1200px`.
- Touch targets ≥ 44px on small screens.

### Git
- Branch from `main`; commit messages in imperative mood, scoped, e.g.
  `feat(i18n): add zh-TW locale`, `fix(theme): prevent FOUC on first load`.
- Do not commit `config.js`, `.env`, or any secret. `.gitignore` already covers this.
- When creating commits/PRs, follow the repository's attribution rules.

## 5. Localization Rules

- Three locales: `en` (source of truth), `my` (Burmese), `zh-TW` (Traditional Chinese).
- Keys are dotted and namespaced: `nav.gallery`, `system.open`, `feedback.title`, …
- Numbers/dates: use `Intl.DateTimeFormat` / `Intl.NumberFormat` with the active locale.
- Burmese text wraps differently — never fix-height text containers; allow growth.
- Adding a string: add to `locales/en.json` **first**, then `my.json`, then `zh-TW.json`.
- Adding a language: duplicate `locales/en.json`, add its code to `SUPPORTED_LOCALES`
  in `js/i18n.js` and to the language switcher markup.

## 6. Deployment (GitLab Pages)

- `.gitlab-ci.yml` defines a `pages` job: copies static files → `public/` → publishes.
- No build step required; the pipeline only stages files and optionally injects the
  webhook URL from a CI/CD variable into `public/config.js`.
- Site is reachable at `https://<group>.gitlab.io/<project>/`.
- Cache headers are controlled by GitLab Pages (immutable assets are fingerprint-free
  in this project — bust caches by bumping a query string on `index.html` if needed).

## 7. Feedback & Submission Pipeline (summary)

Full design in `DESIGN.md` §7. Short version:

1. Client validates input (required fields, URL scheme `http(s)` only, honeypot,
   per-browser rate limit via `localStorage`).
2. Client builds a normalized JSON payload (`{ type, category, message, url, contact, … }`).
3. Payload is delivered to whichever channel(s) are configured:
   - **Teams:** `POST` → Adaptive Card (title, fields, deep link back to the gallery).
   - **Telegram:** `POST` → Markdown-formatted message.
4. On failure or if no channel is configured → show a `mailto:` fallback to
   `mpc.erp@pouchen.com.mm`.
5. User sees an `aria-live` confirmation with the selected channel.

Security notes: webhook URLs are secrets (treat like passwords — anyone with the URL can
post to the channel). Rotate them if leaked; prefer GitLab CI variables over committed
`config.js`; never echo the URL back to the browser or console.

## 8. Known Limitations

- Client-side rate limiting is advisory only (a determined abuser can bypass it);
  rotate the webhook if abused.
- No persistence of submissions — they live in the Teams/Telegram channel only.
- `file://` preview does not work (fetch of locale/data JSON); use a local HTTP server.

## 9. Quick Commands

```bash
# Local preview (required — fetch() needs HTTP)
python3 -m http.server 8080
# or
npx serve -l 8080

# Deploy: push to the GitLab repo's default branch; CI publishes to Pages
git push origin main
```
