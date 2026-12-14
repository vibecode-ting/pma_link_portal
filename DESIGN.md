# DESIGN.md — Enterprise Internal System Gallery

> **Pouchen Myanmar Adidas | MM-IT PCB Team**
> Developed by **ting.hah@pouchen.com.mm** · Ext. **8-117-2093** · Group Email **mpc.erp@pouchen.com.mm**

This document defines requirements, architecture, UI/UX standards, localization,
deployment, and the backend-free feedback/submission architecture for the
**Enterprise-Grade Internal System Gallery**. It is the source of truth for design
decisions; `CLAUDE.md` is the contributor context.

---

## 1. Goals & Non-Goals

### Goals
1. One discoverable place for every internal system used by MM-IT PCB Team / factories.
2. Instant findability: search + multi-tag + category filtering with zero page reloads.
3. Full localization (Burmese, English, Traditional Chinese) switchable at runtime.
4. Dark & light themes with correct contrast in both.
5. Capture user feedback and "missing system" URL submissions **without any backend**.
6. Deployable on internal GitLab Pages; zero external network dependencies at runtime.
7. Works on factory-floor PCs (older Chrome/Edge), tablets, and phones.

### Non-Goals
- No user accounts, login, SSO, or per-user personalization.
- No server-side storage, no database, no admin CMS (catalog is edited via Git).
- No analytics/telemetry (internal network + privacy; `localStorage` only for
  theme/language preference).
- No guarantee of submission durability (webhook channel is best-effort; mailto fallback).

## 2. Functional Requirements

| ID | Requirement | Priority |
|----|-------------|----------|
| FR-01 | Display each system as an interactive card: icon, name (localized), description (localized), clickable URL (opens new tab, `rel="noopener noreferrer"`), status badge, multiple tags, category | Must |
| FR-02 | Instant search across name, description, tags (case/diacritic-insensitive) | Must |
| FR-03 | Multi-select **tag** filtering (AND semantics: card must match all selected tags) | Must |
| FR-04 | Single-select **category** filtering (All / ERP / MES / Quality / Warehouse / HR / Reporting / Collaboration / Infrastructure) | Must |
| FR-05 | Combine search + tags + category; result count via `aria-live` | Must |
| FR-06 | Runtime language switch: `my` (မြန်မာ), `en` (English), `zh-TW` (繁體中文); persisted in `localStorage`; `<html lang>` updated | Must |
| FR-07 | Dark/light theme toggle; follows `prefers-color-scheme` on first visit; persisted; no FOUC | Must |
| FR-08 | Feedback form: type (Bug / Idea / General), message, optional contact, optional related system; honeypot + rate limit | Must |
| FR-09 | System URL submission form: system name, URL, category, tags, description, requester contact | Must |
| FR-10 | Delivery via Microsoft Teams Incoming Webhook and/or Telegram Bot API (configurable, either/both); mailto fallback when unconfigured/failing | Must |
| FR-11 | Deep-linkable state: filters/search/language/theme reflected in URL hash (shareable links) | Should |
| FR-12 | Empty-state guidance when no results match; "clear filters" action | Should |
| FR-13 | About/footer block with org, developer, contacts (Ext. 8-117-2093, mpc.erp@pouchen.com.mm) | Must |

## 3. Information Architecture

Single-page application with client-side hash routing:

```
Header  ─ brand · centered nav (Gallery / IT Team / Feedback / About) · bookmarks · search · language · theme
Main (100% full-width at 100% browser zoom)
 ├── #/gallery          ─ typing system quote · filter bar (category dropdown, tag tabs, view toggle, actions) · 5-col card grid / list table · empty state
 ├── #/team             ─ plant filter · Show Systems checkbox · Click Action toggle · member cards (ID/contact + Main/Backup systems)
 ├── #/feedback         ─ tabs [Send feedback | Propose a system] · forms · webhook/mailto status
 ├── #/about            ─ organization, developer contacts, architecture, GitLab repo
 ├── #/bookmarks        ─ category selector · main folder config · Netscape HTML bookmark export
 ├── #/bookmarks-guide  ─ 3-step SOP guide with larger result preview (fully localized)
 └── #/admin            ─ full-screen Admin Portal (Ctrl+Alt+L) · Systems/Team/Categories/Tags/GitLab Sync
```

## 4. Design System (UI/UX Standards)

### 4.1 Design tokens (CSS custom properties)
All color/spacing/radius/shadow values live in `css/styles.css` `:root` and
`[data-theme="dark"]`. Components never hard-code colors.

**Light theme (approximate):**
- `--bg` `#f6f7f9` · `--surface` `#ffffff` · `--border` `#e3e6ea`
- `--text` `#14181d` · `--text-muted` `#5b6570`
- `--accent` `#0b6bcb` (Adidas-adjacent corporate blue) · `--accent-contrast` `#ffffff`
- `--success` `#1a7f4b` · `--warning` `#a16207` · `--danger` `#c0392b`

**Dark theme:**
- `--bg` `#0e1116` · `--surface` `#161b22` · `--border` `#2a313b`
- `--text` `#e8eaed` · `--text-muted` `#9aa4b2`
- `--accent` `#4d9fff` (lifted for dark contrast ≥ 4.5:1)

### 4.2 Typography
- Latin: system stack `-apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
- Burmese: `"Myanmar Text", "Padauk", "Noto Sans Myanmar", sans-serif` appended so Myanmar
  glyphs render on factory PCs; line-height ≥ 1.8 for `my` locale (`html[lang="my"]`).
- Monospace (URLs/IDs): `ui-monospace, "Cascadia Mono", Consolas, monospace`.
- Scale: 12 / 14 / 16 / 18 / 22 / 28 px (rem-based). Body 16px base.

### 4.3 Layout & spacing
- **Full-screen 100% zoom layout:** `width: 100%; max-width: 100%` (no `html { zoom }` scaling) so localhost and GitLab Pages match identically.
- 8px spacing rhythm (`--space-1` … `--space-8` = 4,8,12,16,24,32,48,64px).
- **Card grid:** Default `5` columns (`cols-5`) at 100% browser zoom (`repeat(5, minmax(0, 1fr))`), scaling down to 4/3/2/1 columns at smaller breakpoints; plus a sortable List/Table view.
- **Fixed Header Nav:** CSS Grid (`1fr auto 1fr`) locks `.main-nav` in the exact center regardless of search box visibility; subtle `0.5px` gradient pill containers adapt to light and dark themes.
- **Font stability:** Categories, Tags, Team plant filters, and system names use `var(--font-sans)` across all locales so switching languages (`en` / `my` / `zh-TW`) never causes font flicker or layout shift.
- Radius: 8px controls, 12px cards, 999px chips.
- Shadow: subtle, theme-aware (`--shadow-1`, `--shadow-2`); dark theme relies on borders.

### 4.4 Components
- **Header:** sticky, translucent blur, centered nav, bookmarks shortcut, reserved-width search input, language switcher, theme toggle.
- **System Quotes Banner:** monospace code-style typing animation above the gallery filter bar, localized in all 3 languages.
- **Category & Tag Filters:** Category dropdown with explicit down-arrow SVG + equal-width Tag tabs (`ALL` + tags from `data/tags.json`).
- **System Card:** 2:1 thumbnail with smart blur background, larger system name (`1.12rem` face / `1.22rem` hover), inline `QAS` badges flanking the system name when tagged `qas`, status indicator circle (`.status-dot-*`) at the start of the URL row, hover overlay with selectable IT/backup contacts, pin/star, and drag-and-drop reordering.
- **Visibility (`hideFromAll`):** Systems marked `hideFromAll: true` are hidden from `ALL` categories and appear only when filtered by their tagged TAGs.
- **IT Team Directory:** Plant filter pills, `Show Systems` checkbox (toggles full Main/Backup systems vs. compact ID + Contact card in both light and dark themes), and `Direct Open` / `View in Gallery` mode toggle.
- **Bookmarks Exporter & SOP Guide:** Generates Netscape HTML bookmarks (`PMA` root folder + category subfolders) with a 3-step localized SOP guide (`#/bookmarks-guide`) and large result preview.
- **Admin Portal (`#/admin` / `Ctrl+Alt+L`):** CRUD for Systems, Team, Categories, Tags, Webhook/Meta, and GitHub API push (PAT-verified, locked to `vibecode-ting/pma_link_portal`); supports editable Slug ID, duplicate Slug ID prevention (duplicate System URLs are allowed), and `hideFromAll` toggle.

### 4.5 Motion & states
- Transitions 150–200ms `ease-out` on color/transform only.
- `@media (prefers-reduced-motion: reduce)` disables transforms/animations.
- Skeleton shimmer while locale/data loads (≤ first paint), never blocking >300ms.

### 4.6 Accessibility (WCAG 2.1 AA target)
- Contrast ≥ 4.5:1 body text, ≥ 3:1 large text & UI borders in both themes.
- Full keyboard operability; skip-to-content link; visible focus (`:focus-visible`).
- Landmarks + heading hierarchy (one `h1` per view).
- Touch targets ≥ 44×44px on ≤640px viewports.
- External links announce "opens in new tab" to screen readers.

### 4.7 Responsive breakpoints
| Breakpoint | Behavior |
|------------|----------|
| < 640px | 1-column cards, filter bar collapses into a horizontally scrollable chip row, nav becomes compact icon+label, search full-width |
| 640–899px | 2-column cards |
| 900–1199px | 3-column cards, full header layout |
| ≥ 1200px | 4-column cards possible, wider gutters |

## 5. Localization

### 5.1 Languages
| Code | Name | Notes |
|------|------|-------|
| `en` | English | **Source of truth**; all keys exist here first |
| `my` | မြန်မာ (Burmese) | `html lang="my"`; taller line-height; Myanmar font stack |
| `zh-TW` | 繁體中文 (Traditional Chinese) | Taiwan conventions (e.g., 軟體, 網路) |

### 5.2 String management
- `locales/<code>.json` — flat dotted keys: `"nav.gallery": "Gallery"`.
- Engine `js/i18n.js`: `t(key, vars?)` with `{name}` interpolation; falls back to `en`,
  then to the key itself; console-warns on missing keys.
- System records in `js/data/systems.js` carry `name` and `description` as
  `{ en, my, "zh-TW" }` objects so the catalog localizes with the UI.
- Tag/category labels are i18n keys (`tag.B150`, `category.erp`) so filters localize too.

### 5.3 Switching behavior
- Instant (no reload): re-render current view, update `<html lang>`, `dir` (always `ltr`),
  `document.title`, persisted `localStorage["pouchen.lang"]`.
- First visit: `navigator.languages` match → `my`/`zh`/`zh-TW` → else `en`.
- Search matches the **active locale's** strings (plus Latin system codes like "SAP").

### 5.4 Content rules
- Keep UI strings short; Burmese/Chinese may be 1.5× longer — no fixed-width buttons.
- Never machine-translate brand/system names (SAP, MES, WMS stay Latin).
- Dates via `Intl.DateTimeFormat(locale)`.

## 6. Data Model

`js/data/systems.js` → `window.POUCHEN_SYSTEMS = [ … ]`:

```js
{
  id: "sap-erp-prd",              // stable slug, used in deep links & submissions
  name: { en: "SAP ERP (PRD)", my: "SAP ERP (PRD)", "zh-TW": "SAP ERP（正式環境）" },
  description: { en: "…", my: "…", "zh-TW": "…" },
  url: "https://sap.pouchen.internal:8443/erp",
  category: "erp",                // key into CATEGORIES
  tags: ["prd", "all-factories"], // keys into TAGS
  status: "active",               // active | beta | deprecated | maintenance
  icon: "erp",                    // icon key → inline SVG sprite
  addedAt: "2026-01-15"
}
```

- `CATEGORIES` and `TAGS` maps hold localized labels + optional color hints.
- Sample catalog entries are **placeholders with internal hostnames**; MM-IT PCB Team
  replaces URLs with real endpoints before rollout.

## 7. Feedback & Submission Architecture (Backend-Free)

### 7.1 Requirements & constraints
- GitLab Pages = static only → **no server endpoint**.
- Internal network may restrict egress; browser must call the channel directly.
- Webhook URLs are secrets; must not be committed or echoed.
- Must degrade gracefully: if channels fail/unconfigured → `mailto:` fallback.

### 7.2 Channel comparison & decision

| Channel | CORS from browser | Payload | Pros | Cons |
|---------|-------------------|---------|------|------|
| **Microsoft Teams Incoming Webhook** | ✅ Accepts cross-origin `POST` JSON (incl. preflight) | Adaptive Card / MessageCard | Native for Pouchen MS365 users; rich cards; channel history = audit trail | URL is a bearer secret; limited formatting; no reply threading |
| **Telegram Bot API** | ✅ `api.telegram.org` sends `Access-Control-Allow-Origin: *` | `sendMessage` (Markdown/HTML) | Very reliable CORS; easy bot creation; mobile notifications | Requires a bot + chat; Telegram may be blocked on some factory networks |
| GitLab issue via API | ⚠️ Needs token (secret in client — not acceptable) | issue JSON | Tracks work in GitLab | Exposes token → **rejected** |
| mailto: fallback | ✅ Native | pre-filled subject/body | Works with zero config; uses approved group mailbox | Manual triage; not machine-readable |

**Recommended setup:** Teams webhook as **primary** (organizational standard), Telegram as
**optional secondary** (enable if the network allows), `mailto:mpc.erp@pouchen.com.mm` as
**always-present fallback**. All three are independent — the UI shows which channel
received the submission.

### 7.3 Delivery flow
```
[Form] → validate (required, https URL, honeypot, 30s rate limit)
      → normalize payload { type, category, message, url, tags, contact, source, ts, ua }
      → for each configured channel:
            Teams:    POST { "@type":"MessageCard", sections:[…] }   (or Adaptive Card V2)
            Telegram: POST { chat_id, text, parse_mode:"MarkdownV2", disable_web_preview }
      → if ≥1 success: aria-live success ("Delivered to Microsoft Teams")
      → if all fail / none configured: render mailto: link with pre-filled body
```

### 7.4 Payload shapes
```jsonc
// Teams (MessageCard — widest compatibility with classic incoming webhooks)
{
  "@type": "MessageCard", "@context": "http://schema.org/extensions",
  "summary": "[System Gallery] New feedback",
  "themeColor": "0B6BCB",
  "title": "🐞 Bug report — System Gallery",
  "facts": [ { "name": "Type", "value": "Bug" },
             { "name": "System", "value": "SAP ERP (PRD)" },
             { "name": "Contact", "value": "aung@pouchen.com.mm" },
             { "name": "Page", "value": "https://…/#/gallery" } ],
  "text": "…message…"
}

// Telegram
{ "chat_id": "123456789", "parse_mode": "HTML",
  "text": "<b>[System Gallery] 🐞 Bug</b>\n<i>SAP ERP (PRD)</i>\n\n…message…" }
```

### 7.5 Configuration & secret handling
1. **Recommended — build-time injection:** store the URL in GitLab CI/CD variable
   `SYSTEM_GALLERY_WEBHOOK_URL` (masked). `.gitlab-ci.yml` writes `public/config.js`
   containing `window.POUCHEN_CONFIG = { teamsWebhookUrl: "<var>" }`. Nothing secret in git.
2. **Simple — local config:** copy `config.example.js` → `config.js` (git-ignored) for
   local dev; deploy copies it only if present.
3. `config.js` defines:
   ```js
   window.POUCHEN_CONFIG = {
     teamsWebhookUrl: "",     // Teams incoming webhook URL (keep secret!)
     telegram: { botToken: "", chatId: "" },  // optional
     contactEmail: "mpc.erp@pouchen.com.mm"
   };
   ```
4. **Never** log, display, or include webhook URLs in error messages or the DOM.
5. Rotate the Teams webhook (delete + recreate in Teams) if the repo becomes public or a
   URL leaks. Rotation does not require a code change when using CI variables.

### 7.6 Abuse & robustness controls (client-side, best-effort)
- Honeypot field `company_url` (hidden; bots fill it → silent drop).
- Minimum message length (10 chars) and URL scheme allowlist (`http:`/`https:` only).
- Per-browser rate limit: 3 submissions / 30 s in `localStorage` (advisory only).
- `AbortController` 10 s timeout per channel request.
- Payload size cap (~4 000 chars) with friendly truncation warning.
- Clear disclaimer in the UI: submissions go to the MM-IT PCB Team channel; do not send
  passwords/customer data.

### 7.7 Verification checklist (before rollout)
- [ ] Teams webhook receives a test card from a factory-floor PC (egress OK).
- [ ] Telegram (if enabled) receives a test message; confirm `api.telegram.org` not blocked.
- [ ] Preflight `OPTIONS` succeeds (check DevTools → Network); if Teams CORS ever fails,
      switch that channel to `mode:"no-cors"` fire-and-forget + rely on mailto for feedback.
- [ ] Webhook URL absent from the published `public/` bundle when using CI variables.
- [ ] mailto fallback opens the default mail client with a pre-filled body.

## 8. Performance & Compatibility

- No external requests (fonts, icons, scripts all local) — fast on intranet, offline-proof.
- Single CSS (~30 KB) + four JS files; total payload < 150 KB uncompressed.
- `defer` on scripts; locale/data JSON fetched in parallel; skeleton UI until ready.
- Targets: Chrome/Edge ≥ 80, Firefox ≥ 78, Safari ≥ 14 (factory PCs may run older —
  avoid `:has()`, container queries as sole layout mechanism, and `Array.at`).
- `localStorage` guarded in try/catch (private-mode safety).

## 9. Deployment (GitLab Pages)

`.gitlab-ci.yml` pipeline:

```yaml
pages:
  stage: deploy
  image: alpine:3.19
  script:
    - mkdir public
    - cp -r index.html css js locales assets config.example.js public/
    # optional: inject secret webhook URL from CI variable
    - |
      if [ -n "$SYSTEM_GALLERY_WEBHOOK_URL" ]; then
        printf 'window.POUCHEN_CONFIG={teamsWebhookUrl:"%s",contactEmail:"mpc.erp@pouchen.com.mm"};\n' \
          "$SYSTEM_GALLERY_WEBHOOK_URL" > public/config.js
      fi
    - printf 'window.POUCHEN_CONFIG=window.POUCHEN_CONFIG||{contactEmail:"mpc.erp@pouchen.com.mm"};\n' > public/config.js 2>/dev/null || true
  artifacts:
    paths: [public]
  only: [main]
```

- **Repo settings:** Settings → Pages → protected branch `main`; internal visibility.
- **CI variables:** Settings → CI/CD → Variables → `SYSTEM_GALLERY_WEBHOOK_URL`
  (Type: Variable, Masked: yes, Protected: yes).
- Rollout: merge to `main` → pipeline publishes → site live in <1 min.
- Rollback: revert commit or run pipeline from a previous commit.

## 10. Security & Privacy Summary

| Topic | Approach |
|-------|----------|
| Auth | None by design; site is informational (internal network + GitLab visibility are the boundary) |
| Secrets | Webhook URLs in CI variables or git-ignored `config.js`; never in tracked files/DOM/logs |
| XSS | All dynamic text via `textContent`/escaped interpolation; no `innerHTML` with user input |
| URL validation | `http(s)` only, `URL()` parse, blocks `javascript:` in submitted system URLs |
| Data sent | Only what the user typed in the form + page URL + coarse UA; no cookies, no trackers |
| External links | `rel="noopener noreferrer"` |
| Integrity | Submissions are advisory; MM-IT PCB Team reviews before adding systems to the catalog |

## 11. Maintenance Playbook

| Task | How |
|------|-----|
| Add/edit a system | Edit `js/data/systems.js` → translate `name`/`description` → commit → auto-deploy |
| Add a UI string | `locales/en.json` → `my.json` → `zh-TW.json` |
| Add a tag/category | Add to `TAGS`/`CATEGORIES` in `js/data/systems.js` + locale keys |
| Rotate Teams webhook | Recreate webhook in Teams → update CI variable → redeploy |
| Change contact info | Update `js/app.js` footer/about constants + `locales/*.json` + `config.example.js` |
