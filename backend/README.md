# Pouchen Link Portal — Optional Self-Hosted Backend

Runs optionally on your office PC (auto-started on Windows logon) to extend the static GitLab Pages SPA when online:
- **PostgreSQL Storage:** Logs client IPv4 visits, system card clicks (`grid`/`list`/`team`), Admin Hub audit events (`login`, `add`, `update`, `delete`, `discard`, `push`), feedback/proposals, and unpushed IndexedDB catalog snapshots. Buffers locally to `backend/data/db_fallback_queue.jsonl` whenever PostgreSQL is unavailable.
- **Teams & Telegram Webhook Relay:** Accepts feedback & new-system proposals from clients and relays them server-side to Microsoft Teams / Telegram with client IPv4 and original submission timestamp.
- **IndexedDB Unpushed Catalog Sync:** Receives unpushed Admin edits queued in client IndexedDB and optionally auto-commits them to GitLab (`AUTO_PUSH_GITLAB=true`).

## Quick Setup

1. Install dependency (for PostgreSQL):
   ```powershell
   cd backend
   npm install
   ```
2. Configure environment:
   ```powershell
   copy .env.example .env
   ```
   Edit `.env` (`DATABASE_URL` / `PG*`, `TEAMS_WEBHOOK_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and optional `GITLAB_TOKEN` / `AUTO_PUSH_GITLAB=true`).
3. Run manually or register Windows auto-start on PC logon:
   ```powershell
   # Manual run
   npm start

   # Auto-start whenever PC turns on / logs in
   powershell -ExecutionPolicy Bypass -File .\install-autostart.ps1
   ```
4. Connect SPA clients:
   - Set GitLab CI variable `BACKEND_API_URL` (e.g. `https://172.23.x.x:3847` or `http://172.23.x.x:3847`), **or** set it in Admin Hub → **Meta & Version** → **Optional Backend Server Sync**.
   - Note: If GitLab Pages is hosted on `https://`, browsers require `https://` for LAN backend URLs:
     ```powershell
     powershell -ExecutionPolicy Bypass -File .\setup-https.ps1
     ```
     This generates `certs/server.crt`, `certs/server.key`, and `certs/server.csr` (including both LAN IP and PC FQDN in SAN).
     Then set `HTTPS_ENABLED=true`, `SSL_KEY_PATH=certs/server.key`, `SSL_CERT_PATH=certs/server.crt` in `.env`.
     To make **all factory PCs trust it silently with zero browser prompts**, choose one:
     - **Option A (Recommended — Pouchen CA):** Send `certs/server.csr` to IT/Infra to sign with `POUCHEN-ROOT-CA` (already trusted on all domain PCs), save the signed cert as `certs/server.crt`, and set `BACKEND_API_URL=https://<PC-FQDN>:3847`.
     - **Option B (GPO Root Deployment):** Deploy `certs/server.crt` to all factory PCs' `Trusted Root Certification Authorities` via AD Group Policy or `trust-cert-gpo.ps1` (as Administrator).
