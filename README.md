# Pouchen Myanmar Adidas — Internal System Gallery

Enterprise-grade, backend-free internal system directory and navigation hub for Pouchen Myanmar Adidas factories and the MM-IT PCB Team.

Developed by [ting.hah@pouchen.com.mm](mailto:ting.hah@pouchen.com.mm) (Ext. 8-117-2093) · Group Email: [mpc.erp@pouchen.com.mm](mailto:mpc.erp@pouchen.com.mm)  
**LIVE URL:** https://pcggit-page.pouchen.com/pmait/link_portal/

---

## Features

- **5-Column Grid & List Views:** Compact 5-card grid at 100% zoom, sortable Table/List view, pin/star to top, and drag-and-drop reordering (`localStorage` persisted).
- **Instant Search & Filtering:** Filter by Category dropdown, multi-select Tag tabs (`PRD`, `QAS`, `B150`, `B160`, etc.), and instant search across names, URLs, tags, and IT handlers. Supports `hideFromAll` systems (visible only when filtered by their tags).
- **IT Team Directory (`#/team`):** Filter by factory plant, toggle Main & Backup Systems vs. compact ID/Contact cards, and launch systems directly or view in Gallery.
- **Browser Bookmarks Exporter & SOP (`#/bookmarks`, `#/bookmarks-guide`):** One-click Netscape HTML bookmark export (`PMA` root folder + category subfolders) with a 3-step visual import guide.
- **Built-in Admin Portal (`#/admin` or `Ctrl+Alt+L`):** Manage Systems, Team Members, Categories, Tags, Webhook/Meta, and push updates directly to GitLab.
- **Tri-Lingual Localization:** Instant switching between English (`en`), မြန်မာ (`my`), and 繁體中文 (`zh-TW`) with stable non-flickering English fonts for categories, tags, and plant filters.
- **Dark / Light Theme:** Accessible contrast (WCAG 2.1 AA) in both themes, FOUC-safe, persisted across visits.
- **Backend-Free Submissions:** Feedback and new system proposals delivered to Microsoft Teams and/or Telegram webhooks with automatic `mailto:` fallback.
- **Zero External Dependencies:** Pure HTML5, CSS3, and vanilla JS — works offline and on internal factory intranets with zero external CDN requests.

---

## Quick Setup for Other Factories (Clone → Customize `data/` → Deploy)

### 1. Clone the Repository

```bash
git clone https://pcggit.pouchen.com/pmait/link_portal.git
cd link_portal
```

### 2. Customize Your Factory Data (`data/*.json`)

Edit the JSON files inside `data/` to match your factory's systems, categories, tags, and IT team:

| File | Purpose |
|------|---------|
| `data/systems.json` | System catalog (`id`, `name`, `url`, `category`, `tags`, `status`, `icon`, `handledBy`, `backupBy`, `hideFromAll`) |
| `data/categories.json` | Category dropdown options (`id`, `key`, `label`) |
| `data/tags.json` | Tag filter tabs (`id`, `key`, `label`) |
| `data/members.json` | IT Team directory (`id`, `name`, `nickname`, `plant`, `team`, `extension`, `mobile`, `email`, `teams`, `avatar`, `languages`) |
| `data/meta.json` | App `version`, `updatedAt`, `contactEmail`, and default `webhookUrl` |

> **Tip:** Place custom system icons and team avatars in `assets/icons/`, and optionally replace `assets/LOGO.png` with your factory logo.

### 3. Preview Locally

Because `fetch()` requires HTTP (`file://` will fail), start a local static server:

```bash
# Python 3
python3 -m http.server 8080

# Or Node.js
npx serve .
```

Open `http://localhost:8080` in your browser.

### 4. Configure Webhooks (Optional)

- **Local dev:** Copy `config.example.js` → `config.js` (git-ignored) and set `teamsWebhookUrl` / `contactEmail`.
- **GitLab Pages:** Add a masked CI/CD variable `SYSTEM_GALLERY_WEBHOOK_URL` in **Settings → CI/CD → Variables**. `.gitlab-ci.yml` injects it into `public/config.js` automatically at build time.

### 5. Deploy to GitLab Pages

1. Create a repository on your internal GitLab and update the `origin` remote.
2. Push to the default branch (`main`):
   ```bash
   git push -u origin main
   ```
3. GitLab CI (`.gitlab-ci.yml`) publishes the `public/` folder to GitLab Pages automatically.

---

## Repository Documentation

- [DESIGN.md](DESIGN.md) — Full architectural specifications, UI/UX standards, localization, and deployment details.
- [CLAUDE.md](CLAUDE.md) / [GEMINI.md](GEMINI.md) — Concise coding-agent rules and session-start guidelines.
