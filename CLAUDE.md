# CLAUDE.md — Pouchen Link Portal

**Project:** Static SPA — internal system catalog for Pouchen Myanmar Adidas (MM-IT PCB Team)
**Hosting:** GitLab Pages — no backend, no auth, no server-side code.
Reference `DESIGN.md` for full requirements, UI/UX standards, and deployment details.

---

## File Structure

```
/
├── index.html              # SPA shell
├── config.example.js       # Webhook config template (copy → config.js, git-ignored)
├── .gitlab-ci.yml          # Pages pipeline
├── css/styles.css          # Design tokens, components, themes, responsive
├── js/
│   ├── app.js              # Rendering, search, filters, drag-reorder, pins
│   ├── theme.js            # Dark/light theme (FOUC-safe)
│   ├── i18n.js             # Localization engine + switcher
│   ├── feedback.js         # Feedback/submission → webhook delivery
│   └── data/systems.js     # System catalog (window.POUCHEN_SYSTEMS)
├── locales/
│   ├── en.json             # Source of truth
│   ├── my.json             # Burmese
│   └── zh-TW.json          # Traditional Chinese
└── data/members.json       # Team member data
```

---

## Tech Stack

- **Vanilla HTML/CSS/JS only.** No frameworks, bundlers, npm, or CDN resources.
- ES2019+; 2-space indent; single quotes; semantic HTML5.
- CSS custom properties only — never hardcode colors; use `--var` design tokens.

---

## i18n

- 3 locales: `en` (source of truth), `my`, `zh-TW`.
- All UI strings via `t('key')`. No literal UI text in JS/HTML (except brand names).
- Add to `en.json` first, then `my.json`, then `zh-TW.json`.
- Keys are dotted: `nav.gallery`, `system.open`, `feedback.title`, …
- Missing keys fall back to English and log a console warning.

---

## Data

- **Systems:** `js/data/systems.js` → `window.POUCHEN_SYSTEMS`
- **Members:** `data/members.json`

---

## LocalStorage Keys (`pouchen.*`)

| Key | Value | Purpose |
|---|---|---|
| `pouchen.theme` | `dark` \| `light` | Theme preference |
| `pouchen.lang` | locale code | Language preference |
| `pouchen.pins` | JSON array of system IDs | Pinned/favorited systems — sort to top |
| `pouchen.card_order` | JSON array of system IDs | Drag-to-reorder card sequence |

---

## UI Features

**Card anatomy:**
- **Status dot:** `.status-dot-{active|beta|maintenance|deprecated}` — inline on URL row
- **Thumbnail:** 2:1 aspect ratio, blur background — `.card-thumb-wrapper`, `.card-thumb-bg`, `.card-thumb-img`
- **Tag overflow:** max 2 tags shown; excess shown as `+N` badge — `.card-tag-overflow`
- **Pin/Favorite:** toggles system ID in `pouchen.pins`; pinned cards sort above unpinned
- **Drag reorder:** order persisted in `pouchen.card_order`

---

## Git

- Imperative scoped commits: `feat(i18n): add zh-TW locale`, `fix(theme): prevent FOUC`.
- **Never commit `config.js`** — it holds webhook secrets (already in `.gitignore`).
- **No push** — user pushes manually to GitLab to trigger Pages deployment.

---

## Local Preview

```bash
python3 -m http.server 8080   # fetch() requires HTTP — file:// will fail
```
