# Pouchen Link Portal — Internal System Gallery

Enterprise-grade, **frontend-only static Single-Page Application (SPA)** with **no backend server, no database, and no server-side authentication**, built for Pouchen Myanmar (`MM`), Taiwan (`TW`), and Vietnam (`VN`) factories (`MM-IT PCB Team`).

Developed by [ting.hah@pouchen.com.mm](mailto:ting.hah@pouchen.com.mm) (Ext. 8-117-2093) · Group Email: [mpc.erp@pouchen.com.mm](mailto:mpc.erp@pouchen.com.mm)  
**LIVE URL:** https://pcggit-page.pouchen.com/pmait/link_portal/

---

## Architecture & Tech Stack (Synced with In-App `#/about`)

- **Frontend-Only Static SPA (No Auth, No Database):** Pure client-side web application with zero backend servers, zero databases, and zero server-side login/accounts. Static JSON catalogs (`data/*.json`) serve all data, while browser preferences, pins, custom card order, and Admin drafts persist locally in `localStorage`.
- **Zero-Dependency Core Stack:** Pure **HTML5**, **CSS3 custom properties** (Light & Dark themes), and modular **ES2019+ Vanilla JavaScript** — zero frameworks, zero npm/bundler build steps, and zero external CDN requests.
- **OpenXML & Sync Tooling:** Pure JS 5-sheet `.xlsx` parser/exporter (`js/excel.js`) + Python CLI two-way sync (`scripts/excel_sync.py` with `openpyxl`).
- **Hosting & CI/CD:** Internal **GitLab Pages** static deployment via `.gitlab-ci.yml` + optional direct GitLab API v4 commits from the Admin Hub.

---

## Key Features (Synced with In-App `#/about`)

- **WebRTC IPv4 Regional Auto-Routing & Workspaces:** Detects client LAN subnets on startup (`172.23.x.x` → `MM`, `172.17.x.x` → `TW`, `172.22.x.x` → `VN`), remembers detected area permission, and provides an instant header workspace switcher.
- **5-Column Grid, List View & Serial Sorting:** 3-row gallery toolbar with Category dropdown, single/multi-tag filtering (`hideFromAll` support), PRD/QAS/Normal border legends, pin-to-top, drag-and-drop card reordering, Admin `serial` sequence sorting across Systems/Categories/Tags/Members/Users, and 3D flip IT support cards (`Hide IT Hover` toggle).
- **Cross-Region IT Team Directory (`#/team`):** Supports `mm/`, `tw/`, `vn/` prefix lookup, team/plant filters, `Show Systems` toggle (`hideFromMemberCard` aware), `Direct Open` / `View in Gallery` click modes, member website links, and cross-region IT assignment (`crossRegion`).
- **Excel (`.xlsx`) Two-Way Sync, Bookmarks & Icons Manager:** Export/import 5-sheet `.xlsx` workbooks (`Systems`, `Categories`, `Tags`, `Members` with Website column, and `Icons`, each with a `Serial` column), export Netscape HTML browser bookmarks with a 3-step SOP (`#/bookmarks`, `#/bookmarks-guide`), and inspect icon usage across both `systems.json` and `members.json`.
- **4-Language i18n & Webhook Delivery:** Instant switching across English (`en`), Burmese (`my`), Traditional Chinese (`zh-TW`), and Vietnamese (`vi`) with font-locked labels, Light/Dark themes, plus Microsoft Teams & Telegram Bot webhook delivery (`mailto:` fallback).
- **Client-Side Admin Hub (`#/admin` or `Ctrl+Alt+L`):** Full-screen local management UI for Systems, Team Members, Categories, Tags, Icons, PBKDF2-SHA256 hashed Admin Users (`data/user.json`), and `data/meta.json` Version, with **Pending Git Diff Inspector**, **Discard Changes** (reload clean server JSONs), and direct GitLab API v4 push.

---

## Preview Locally (One-Click via `test.cmd`)

Because browser `fetch()` requires HTTP (`file://` will not load JSON/locales), simply run **`test.cmd`** in the project root — **no need to start a server manually**:

- Double-click **`test.cmd`** (or run `.\test.cmd` from terminal).
- `test.cmd` automatically starts a local static HTTP server (Python or Node) and opens **`http://localhost`** in your default browser (automatically falling back to `8080`, `8081`, etc. only if port `80` is already in use).

---

## Quick Setup for Other Factories (Clone → Customize `data/` → Deploy)

### 1. Clone the Repository

```bash
git clone https://pcggit.pouchen.com/pmait/link_portal.git
cd link_portal
```

### 2. Customize Your Factory Data (`data/*.json` or `.xlsx`)

Edit the multi-area JSON files inside `data/` (or edit `data/{mm,tw,vn}_catalog_template.xlsx` and sync via Admin Hub / `python scripts/excel_sync.py import ALL`):

| File | Purpose |
|------|---------|
| `data/{mm,tw,vn}systems.json` | System catalog (`serial`, `id`, `name`, `url`, `category`, `tags`, `status`, `icon`, `handledBy`, `backupBy`, `crossRegion`, `hideFromAll`, `hideFromMemberCard`) |
| `data/{mm,tw,vn}categories.json` | Category dropdown options (`serial`, `id`, `key`, `label`) |
| `data/{mm,tw,vn}tags.json` | Tag filter tabs (`serial`, `id`, `key`, `label`) |
| `data/{mm,tw,vn}members.json` | IT Team directory (`serial`, `id`, `name`, `nickname`, `plant`, `extension`, `mobile`, `email`, `teams`, `website`, `avatar`, `languages`, `mainSystems`, `backupSystems`) |
| `data/meta.json` | App `version` (shown as `Ver : {version}` in header) and `updatedAt` timestamp |
| `data/icons.json` | Icon asset manifest synced with `assets/icons/` |
| `data/user.json` | Admin Hub accounts with PBKDF2-SHA256 salted password hashes (no plaintext passwords) |

> **Tip:** Place custom system icons and team avatars in `assets/icons/` (or upload via Admin `ICONS` tab), and optionally replace `assets/LOGO.png` with your factory logo.

### 3. Configure Webhooks (Optional)

- **Local dev:** Copy `config.example.js` → `config.js` (git-ignored) and set `teamsWebhookUrl` / `telegram` / `contactEmail`.
- **GitLab Pages:** Add masked CI/CD variables (`SYSTEM_GALLERY_WEBHOOK_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`) in **Settings → CI/CD → Variables**. `.gitlab-ci.yml` generates `public/config.js` automatically at build time.

### 4. Deploy to GitLab Pages

1. Create a repository on your internal GitLab and update the `origin` remote.
2. Push to the default branch (`main`):
   ```bash
   git push -u origin main
   ```
3. GitLab CI (`.gitlab-ci.yml`) publishes the `public/` folder to GitLab Pages automatically.

---

## Repository Documentation

- [DESIGN.md](DESIGN.md) — Architectural specifications, UI/UX standards, localization, and deployment details.
- [CLAUDE.md](CLAUDE.md) / [GEMINI.md](GEMINI.md) — Coding-agent rules and session-start guidelines.
