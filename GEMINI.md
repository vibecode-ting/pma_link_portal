# GEMINI.md — Pouchen Link Portal (Agent Session Brief)

**Project:** Enterprise Static SPA — Internal System Gallery for Pouchen Myanmar Adidas (MM-IT PCB Team).  
**Hosting:** Internal GitLab Pages — zero backend, zero npm/bundler, zero external CDN dependencies.  
**Reference:** See `DESIGN.md` for full architecture, tokens, and deployment specs.

---

## Core Architecture & Files

- `index.html` — SPA shell (`#/gallery`, `#/team`, `#/feedback`, `#/about`, `#/bookmarks`, `#/bookmarks-guide`, `#/admin`)
- `css/styles.css` — Design tokens (`--var`), themes (`light`/`dark`), 5-col grid at 100% zoom, responsive rules
- `js/app.js` — Gallery/Team rendering, search, tag/category filters, pins, drag-reorder, typing quote animation
- `js/admin.js` — Full-screen Admin Portal (`Ctrl+Alt+L` / `#/admin`), area switcher, Excel import/export & GitHub API sync
- `js/github.js` - GitHub REST client locked to `vibecode-ting/pma_link_portal` (PAT verify, atomic multi-file commits via Git Data API, icon listing)
- `js/excel.js` — Pure vanilla JS Excel (.xlsx) 4-sheet parser and builder (zero external dependencies)
- `scripts/excel_sync.py` — Python CLI two-way sync between Excel and multi-area JSON files
- `js/bookmarks.js` — Netscape HTML bookmarks exporter & SOP lightbox
- `js/i18n.js` / `js/theme.js` / `js/feedback.js` — Localization (`en`, `my`, `zh-TW`), FOUC-safe theme, Teams/Telegram webhook
- `js/data/systems.js` — Multi-area data manager (`data/{mm,tw,vn}systems.json`, `categories.json`, `tags.json`, `members.json`, common `meta.json`) & IPv4 auto-detection (172.23.x.x -> MM)
- `locales/{en,my,zh-TW}.json` — UI translation dictionaries (`en.json` is source of truth)

---

## Strict Rules for Coding Agents

1. **Vanilla Stack Only:** Pure HTML5, CSS3 (custom properties), and ES2019+ JS. No frameworks, bundlers, or external requests.
2. **Full-Screen & 5-Col Grid:** Keep `html` at 100% zoom (`width: 100%`). Default `.card-grid` is 5 columns (`cols-5`) at 100% browser zoom.
3. **Header & Font Stability:**
   - `.main-nav` stays centered via CSS Grid (`1fr auto 1fr`); `#headerSearchBox` reserves space (`visibility: hidden`) when hidden.
   - Categories, Tags, Team plant filters, and system names stay locked to `var(--font-sans)` — **never** translate or change fonts on language switch (zero flicker).
4. **i18n:** All user-facing UI strings use `data-i18n` / `t('key')` and must be added to `en.json`, `my.json`, and `zh-TW.json`.
5. **System Cards & Admin:**
   - `hideFromAll: true` systems are hidden from `ALL` categories and shown only when filtered by their tags.
   - `sysId` (Slug ID) is editable in Admin; duplicate Slug IDs are forbidden, while duplicate System URLs are allowed.
   - QAS-tagged systems show `QAS` badges before & after the system name; `.status-dot` appears at the start of the URL row.
6. **Team Page:** Main & Backup systems visibility is controlled by `#chkTeamShowSystems` (works in both light & dark themes).
7. **Secrets:** **Never** commit `config.js` (webhook secrets).

---

## Git Workflow (Mandatory)

- **Commit after every completed change** using imperative scoped messages (e.g., `feat(gallery): ...`, `fix(admin): ...`).
- **`origin` (internal GitLab, `pcggit.pouchen.com`):** **NEVER `git push`** — the owner pushes manually on the internal network; agents cannot reach it.
- **`github` (`https://github.com/vibecode-ting/pma_link_portal.git`):** agents **may** commit and push directly to `main` via `gh`/`git push github main`. GitHub Pages (workflow `.github/workflows/pages.yml`) auto-deploys on every push to `main` and hosts the public **feedback relay** at `https://vibecode-ting.github.io/pma_link_portal/relay.html`.
- **Relay architecture:** the main app runs on internal GitLab Pages. When the client has internet it posts feedback/proposals through the GitHub-hosted `relay.html` iframe (`postMessage`) to Teams webhook + Telegram Bot API; if offline or no relay ACK within 3 s it falls back to `mailto:`. Webhook/Telegram secrets live only in internal GitLab CI variables and are passed in the message payload — **never** store them in GitHub secrets, workflows, or committed files.
