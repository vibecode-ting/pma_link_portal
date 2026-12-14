# Pouchen Link Portal — Internal System Gallery

Enterprise-grade, **frontend-only static Single-Page Application (SPA)** with **no backend server, no database, and no server-side authentication**, built for Pouchen Myanmar (`MM`), Taiwan (`TW`), and Vietnam (`VN`) factories (`MM-IT PCB Team`).

Developed by [ting.hah@pouchen.com.mm](mailto:ting.hah@pouchen.com.mm) (Ext. 8-117-2093) · Group Email: [mpc.erp@pouchen.com.mm](mailto:mpc.erp@pouchen.com.mm)  
**LIVE URL:** https://vibecode-ting.github.io/pma_link_portal/

---

## Architecture & Tech Stack (Synced with In-App `#/about`)

- **Frontend-Only Static SPA (No Auth Server, No Database):** Pure client-side web application with zero backend servers, zero databases, and zero server-side authentication. Static JSON catalogs (`data/*.json`) serve all portal data; user preferences, pins, custom order, and Admin drafts persist locally in `localStorage`.
- **Zero-Dependency Core Stack:** Pure **HTML5**, **CSS3 custom properties** (Light & Dark themes), and modular **ES2019+ Vanilla JavaScript** — zero frameworks, zero npm/bundler build steps, and zero external CDN requests.
- **OpenXML & Sync Tooling:** Pure JS 5-sheet `.xlsx` parser/exporter (`js/excel.js`) + Python CLI two-way sync (`scripts/excel_sync.py` with `openpyxl`).
- **Hosting & CI/CD:** Internal **GitLab Pages** static deployment via `.gitlab-ci.yml` + Admin Hub pushes to the GitHub mirror (`vibecode-ting/pma_link_portal`, branch `main`) via the GitHub REST API; GitLab `main` is synced with GitHub `main`.

---

## Key Features (Synced with In-App `#/about`)

- **WebRTC IPv4 Regional Auto-Routing & Workspaces:** Detects client LAN subnets on startup (`172.23.x.x` → `MM`, `172.17.x.x` → `TW`, `172.22.x.x` → `VN`), remembers detected area permission, and provides a header workspace switcher.
- **5-Column Grid, List View & Serial Sorting:** 3-row gallery toolbar with Category dropdown, single/multi-tag filtering (`hideFromAll` support), PRD/QAS/Normal borders, pin-to-top, drag-reorder, Admin `serial` sorting across Systems/Categories/Tags/Members/Users, and 3D flip IT cards (`Hide IT Hover` toggle).
- **Cross-Region IT Team Directory (`#/team`):** Supports `mm/`, `tw/`, `vn/` prefix lookup, cross-region `Team ↗` deep-links from system cards, plant filters, `Show Systems` toggle (`hideFromMemberCard` aware), `Direct Open` / `View in Gallery` modes, member website links, and Lucide SVG icons.
- **Excel (`.xlsx`) 5-Sheet Sync, Bookmarks & Icons Manager:** Export/import 5-sheet `.xlsx` workbooks (`Systems`, `Categories`, `Tags`, `Members` with Website column, and `Icons`, each with `Serial`), export Netscape HTML bookmarks (`#/bookmarks`, `#/bookmarks-guide`), and track icon usage across `systems.json` and `members.json`.
- **4-Language i18n & Webhook Delivery:** Live switching across English (`en`), Burmese (`my`), Traditional Chinese (`zh-TW`), and Vietnamese (`vi`) with font-locked labels, Light/Dark themes, plus Microsoft Teams & Telegram Bot delivery (`mailto:` fallback).
- **Client-Side Admin Hub (`#/admin` or `Ctrl+Alt+L`):** Multi-user login via PBKDF2-SHA256 salted hashes (`data/user.json`), Pending Git Diff Inspector, Discard Changes, and GitHub REST API multi-file push (PAT login).

---

## Preview Locally

Run `test.cmd` in the project root (starts a local HTTP server automatically and opens `http://localhost`):

```cmd
test.cmd
```

---

## Quick Setup for Other Region Factories (Excel Template — No Clone Required)

Other factory IT teams **do not need to clone the repository, install tools, or run deployments**. Update your region's data directly using the Excel template workflow:

1. Open the portal and switch to your region workspace (`MM`, `TW`, or `VN`) using the header workspace dropdown.
2. Open the **Admin Panel** via **`Ctrl + Alt + L`** (or click **`Ver : ...`** in the header).
3. Sign in with the default **TEST** account (`data/user.json`):
   - **Username:** `test`
   - **Password:** `test@2026`
4. Open **Data / Excel → Export Excel (`.xlsx`)** (or **Sync & Export JSON → EXCEL (.xlsx) Guide**) to download `{mm|tw|vn}_catalog_template.xlsx`.
5. Update your factory's `Systems`, `Categories`, `Tags`, `Members`, and `Icons` sheets in Microsoft Excel (keep header row names intact and keep Slug IDs / URLs unique).
   - *(Optional preview)* Click **Import Excel (`.xlsx`)** in the Admin Panel to preview your changes live in your browser.
6. Email the updated `.xlsx` workbook (plus any new PNG/SVG icons) to **[mpc.erp@pouchen.com.mm](mailto:mpc.erp@pouchen.com.mm)** for review and production redeployment.

---

## Flow Diagrams, Logic & Project Structure

### 1. Runtime Application Flow

```text
Browser Opens Portal (index.html)
  │
  ├─► [theme.js / inline boot] Apply saved Light/Dark theme & lang before paint
  │
  └─► [js/data/systems.js] Resolve Active Workspace Area
        ├── Query/Hash param (?area=TW) ──► Use explicit area
        ├── Cached detected area        ──► Reuse MM / TW / VN
        └── WebRTC IPv4 probe          ──► 172.23.* -> MM | 172.17.* -> TW | 172.22.* -> VN
              │
              ▼
        Parallel Fetch:
          ├─ data/{mm,tw,vn}{systems,categories,tags,members}.json
          ├─ data/meta.json · data/icons.json · data/user.json
          └─ Merge localStorage draft (if Admin modified & not yet pushed)
              │
              ▼
        [js/app.js] Hash Router
          ├─ #/gallery         ──► Category + Tag + Search Filter ─► Grid (5-col) / List
          ├─ #/team            ──► Region/Plant/Query Filter      ─► Member Cards + Website
          ├─ #/feedback        ──► [js/feedback.js] Teams / Telegram Bot / mailto fallback
          ├─ #/about           ──► Architecture, Developer & Animated Blueprint
          ├─ #/bookmarks(-guide)► [js/bookmarks.js] Netscape HTML Export & SOP
          └─ #/admin (Ctrl+Alt+L)► [js/admin.js] Login Modal ─► Fullscreen Admin Hub
```

### 2. Data Update & Deployment Workflow

```text
  Path A (Other Factories)               Path B (Maintainers / GitLab API)
  ────────────────────────               ─────────────────────────────────
  Admin Login (test / test@2026)         Option 1: In-Browser Admin Hub Push
        │                                  └─► Edit ─► Git Diff ─► GitLab API v4 commit (main)
        ▼
  Export {area}_catalog_template.xlsx    Option 2: Offline Excel CLI Sync
        │                                  └─► python scripts/excel_sync.py export|import ALL
        ▼
  Email .xlsx + icons                    Option 3: Feature Branch Git Workflow
  ──► mpc.erp@pouchen.com.mm               └─► feature/* branch ─► Merge Request ─► main
                                                         │
                                                         ▼
                                            .gitlab-ci.yml (pages job) ─► public/ ─► Live SPA
```

### 3. Core Logic Summary

- **Serial Sorting:** Every list (`Systems`, `Categories`, `Tags`, `Members`, `Users`) sorts ascending by integer/numeric `serial` (`all` category pinned at `0`). Gallery `card_order` clears whenever Admin changes system serials.
- **Visibility Flags:** Systems with `hideFromAll: true` appear only when filtered by a tag; `hideFromMemberCard: true` hides test/shared systems from Team member cards.
- **Cross-Region Routing (`crossRegion: true`):** Allows assigning any `MM`/`TW`/`VN` member as handler/backup; card links automatically route to `#/team?member=<area>/<id>` so Team lookup switches region dataset cleanly.
- **Client Auth (`data/user.json`):** Stores per-user random 16-byte `salt` + 10,000-iteration **PBKDF2-SHA256** hex digests (Web Crypto API on HTTPS/`localhost`, identical pure-JS implementation on HTTP LAN).

### 4. Repository Structure

```text
link_portal/
├── index.html                  # Static SPA shell & views
├── test.cmd                    # One-click local HTTP preview (http://localhost)
├── config.example.js           # Webhook template (copy to git-ignored config.js for local tests)
├── .gitlab-ci.yml              # GitLab Pages CI/CD deploy + runtime config.js generation
├── css/
│   └── styles.css              # Design tokens, Light/Dark themes, Gallery/Team/Admin styles
├── js/
│   ├── app.js                  # SPA router, Gallery/Team rendering, filters, pins, Lucide SVG icons
│   ├── admin.js                # Fullscreen Admin Hub, Diff inspector, User management, GitHub API sync
│   ├── excel.js                # Pure-JS 5-sheet OpenXML (.xlsx) exporter & importer
│   ├── bookmarks.js            # Netscape HTML bookmark generator
│   ├── feedback.js             # Teams & Telegram webhook client with mailto fallback
│   ├── i18n.js / theme.js      # 4-language loader & FOUC-safe theme manager
│   └── data/systems.js         # Multi-area data loader, IPv4 routing, PBKDF2 auth & diff tracker
├── data/
│   ├── {mm,tw,vn}*.json        # Regional systems, categories, tags & members catalogs
│   ├── {mm,tw,vn}_catalog_template.xlsx  # 5-sheet Excel workbooks synced with JSON
│   ├── user.json               # Salted PBKDF2-SHA256 Admin Hub user accounts
│   ├── icons.json              # Registered icon asset manifest (assets/icons/*)
│   └── meta.json               # Portal version & last-updated timestamp
├── locales/                    # UI dictionaries: en.json, my.json, zh-TW.json, vi.json
├── assets/                     # LOGO.png, flags/*.svg, icons/*
└── scripts/
    └── excel_sync.py           # CLI two-way sync: python scripts/excel_sync.py export|import ALL
```

---

## Contributing Guide (Feature Branch Workflow)

Contributions follow a standard **feature-branch → Merge Request → `main`** flow (do not commit unfinished work directly to `main`):

1. **Sync `main` and create a feature branch:**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/<short-description>   # or fix/<short-description>
   ```
2. **Make & verify changes:**
   - Keep zero external runtime dependencies (pure HTML5 / CSS3 / Vanilla ES2019+ JS).
   - Keep UI strings synced across all 4 files in `locales/` (`en.json`, `my.json`, `zh-TW.json`, `vi.json`).
   - If editing `data/*.json`, run `python scripts/excel_sync.py export ALL` to keep `.xlsx` templates in sync.
   - Preview locally with `test.cmd` and never commit `config.js` or plaintext credentials.
3. **Commit with imperative scoped messages & open a Merge Request:**
   ```bash
   git status
   git add <files>
   git commit -m "feat(scope): short summary of change"
   git push -u origin feature/<short-description>
   ```
   Open a Merge Request targeting `main` on GitHub (`github.com/vibecode-ting/pma_link_portal`). Merging into `main` triggers GitLab CI/CD to redeploy Pages.

---

## Additional Documentation

- [DESIGN.md](DESIGN.md) — Detailed architectural specs, design tokens, and UI rules.
- [CLAUDE.md](CLAUDE.md) / [GEMINI.md](GEMINI.md) — Agent coding standards and session rules.


---

## 📜 License & Copyright

**Copyright © 2026 POUCHEN MYANMAR ADIDAS**

This project is licensed under the **[PolyForm Noncommercial License 1.0.0](LICENSE)**.

### ✅ Permitted
- Personal learning and educational purposes.
- Research, experimentation and testing.
- Modifying and customizing the source code.
- Forking and sharing for non-commercial purposes.
- Creating personal and academic projects.

### ❌ Not Permitted
- Commercial use without written permission.
- Selling or commercially redistributing this software.
- Integrating this software into commercial products or paid services.
- Offering this software as a commercial SaaS solution.
- Removing or altering the original copyright and attribution notices.

### Attribution Requirements
If you copy, modify, fork, or redistribute this project, you must retain:

- Original copyright notice.
- Original author attribution.
- License text or official license URL.

### Commercial Licensing
For commercial use, business integration, or commercial distribution, please contact the original copyright owner (**POUCHEN MYANMAR ADIDAS**) to obtain separate written permission.

**All rights reserved except for the permissions expressly granted under this license.**
