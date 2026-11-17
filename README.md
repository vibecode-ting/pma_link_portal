# Pouchen Myanmar Adidas — Internal System Gallery

Enterprise-grade, backend-free internal system directory and navigation hub for Pouchen Myanmar Adidas factories and the MM-IT PCB Team.

Developed by **ting.hah@pouchen.com.mm** (Ext. 8-117-2093) · Group Email: **mpc.erp@pouchen.com.mm**

---

## Features

- **Instant Search & Filtering:** Filter systems by categories (ERP, MES, Quality, Warehouse, etc.) and multiple tags (`Factory B150`, `Factory B160`, `PRD`, `QAS`).
- **Tri-Lingual Localization:** Instant switching between English, မြန်မာ (Burmese), and 繁體中文 (Traditional Chinese).
- **Dark / Light Theme:** Accessible color contrast (WCAG 2.1 AA) in both modes, persisted across visits.
- **Backend-Free Submissions:** Built-in forms for user feedback and new system URL proposals delivered straight to Microsoft Teams and/or Telegram webhooks, with automatic `mailto:` fallback.
- **Zero External Dependencies:** Built with pure vanilla HTML, modern CSS, and lightweight JavaScript. Runs completely offline or on internal factory networks without external CDN access.

## Quick Start (Local Preview)

Because the application dynamically loads translations and system data via standard browser `fetch`, it must be served over HTTP rather than direct `file://` protocol.

```bash
# Python 3
python3 -m http.server 8080

# Or Node.js
npx serve .
```

Open `http://localhost:8080` in your web browser.

## Configuration & Webhook Setup

1. Copy `config.example.js` to `config.js`:
   ```bash
   cp config.example.js config.js
   ```
2. Populate `teamsWebhookUrl` with your Microsoft Teams Incoming Webhook connector URL.
3. For automated deployment via GitLab Pages, configure the masked CI/CD variable `SYSTEM_GALLERY_WEBHOOK_URL` in **Settings → CI/CD → Variables**. The GitLab pipeline automatically injects it into `public/config.js` during deployment.

## Repository Documentation

- See [DESIGN.md](DESIGN.md) for full architectural specifications, UI/UX standards, and accessibility details.
- See [CLAUDE.md](CLAUDE.md) for developer guidelines and coding conventions.
