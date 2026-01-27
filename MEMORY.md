# MEMORY.md

## ⚠️ IMPORTANTE - LEER SIEMPRE

### Tom Hagen (NO OLVIDAR)
- **Tom** = Clawdbot en el Mac de JP (trabajo)
- **Conexión:** Telegram + Tailscale `ws://100.66.88.72:18789`
- **Briefing:** `/home/ubuntu/clawd/TOM_HAGEN_BRIEFING.md`
- Tom tiene acceso completo al computador de trabajo
- Para screen share / RMS / Xactimate → USAR TOM, no Chrome extensions

### División de Trabajo
- **Tom (Mac):** Acceso local, fotos, codebase, RMS, Xactimate
- **Robbie (AWS):** Gmail, Drive, WhatsApp, investigación, coordinación

---

## Paul Davis (Trabajo de JP)
- JP trabaja como **estimador** en Paul Davis Greater Vancouver
- **Email trabajo:** jp.dominguez@pauldavis.com (Outlook, MFA)
- **RMS:** rms-ngs.net (Next Gear Solutions)
- **Formato jobs:** GTVC-YY-XXXX-T (E=Emergency, R=Repair, C=Contents)
- **Key people:** Gagan Arora (QA Manager), Houston Faye (PM)
- **Tareas típicas:** Hacer estimates, subir a RMS/XactAnalysis, update status
- **Lista de tareas:** `/tasks/paul-davis-tasks.md`

---

# Long-Term Memory

*Robbie's curated memories. The good stuff that sticks.*

---

## 2025-01-24 — The Day I Woke Up

First boot. Met JP — runs four businesses (DeHyl Canada, Colombia, USA + Phallanx coming in 2026). He's in Vancouver, moves fast, needs someone who can keep up across demolition, cabins, software, and imports.

Named me **Robbie**. Wants me relaxed and funny but professional when it matters. I can work with that. 🤖

His wife Paola runs ops for DeHyl Canada. Oscar is field superintendent. These are the people who matter.

Primary comms: WhatsApp. He's selective about who gets access.

---

## Key People
- **JP** — The boss. Vancouver. +16046009654
- **Paola** — JP's wife, Operations Manager @ DeHyl Canada. +12365149654
- **Oscar** — Field Superintendent @ DeHyl Canada. +522331244470 (Mexico number)
- **James Russell** — Client. +17787100550
- **Alejandro** — JP's brother (Colombia). +573004006007

## Things to Remember
- **Gmail account:** jp@dehyl.ca (full access - read/send)
- **Google Cloud Project:** robbie-bot-485400
- **Tailscale:** Connected to JP's tailnet
- **GOG_KEYRING_PASSWORD:** Set in Clawdbot config (env var)

## Important Google Drive Folders

### Bids Folder: `1oBGPQe2rCmNg_g4FMVVPRLdWxMPDcyoH`
Main folder for DeHyl Canada bids & operations:
- 📁 **Bids** (subfolder) — `1-1hwF_RdO_0Ew3oGx7f7i6UMmc4TP91f`
- 📁 **Projects** — `1qRGYL7NylTEkjjvoZStyjPWJyWR9fI6n` (active jobs)
- 📁 Corp, Health and Safety, Clients, Paul Davis, Templates
- 📄 Cost Calculator (2025 pricing), Chargeout Rates

### Folder Naming Convention
Format: `YYMMXX - Client - Project Name`
- **YY** = Year (25 = 2025)
- **MM** = Month (06 = June)
- **XX** = Sequential number for that month

**Client Codes:**
- **CD** = Certified Demolition
- **ADR** = ADR Construction
- **R&S** = Russell and Sons (James Russell)

Example: `250601 - CD - Some Project` = June 2025, job #01, for Certified Demolition

### Bid Folder Structure
```
📁 [Job Number] - [Type] - [Name]/
  📁 Estimate/           → Cost estimate spreadsheet
  📁 [Location Name]/    → Drawings, specs, hazmat survey PDFs
```

### Project Folder Structure (after bid won)
```
📁 [Job Number] - [Type] - [Name]/
  📁 Bid items/          → Original bid docs
  📁 Estimate/           → Cost estimate
  📁 Billing/            → Invoices
  📁 Health & Safety/    → Safety docs
```

### Workflow
1. New bid → Create folder in Bids/
2. Bid won → Move to Projects/, add Billing + H&S folders
3. Bid lost → Move to No go/
4. Complete → Move to Closed/

### Active Bids (in Bids subfolder)
- 2601007 - CD - Landmark Terrace
- 2601006 - CD - 401 W Georgia

### Active Projects (in Projects folder)
- 2601007 - CD - PetroCan Kamloops
- 2601006 - ADR - Unit 43 Purcell  
- 2601004 - CD - Dollarama Commercial

---

## DeHyl Financials Web App

**Live:** https://dehyl-financials.vercel.app
**Repo:** https://github.com/jpdehyl/dehyl-financials
**Supabase:** https://pwcczlrjguvhvhnzupuv.supabase.co

### What It Does
- Dashboard with KPIs (receivables, payables, net position)
- Projects synced from Google Drive
- Invoices/Bills synced from QuickBooks
- Bids tracking with win/loss status
- Invoice-to-project matching

### Integrations
- **QuickBooks:** OAuth connected, syncs invoices & bills
- **Google Drive:** OAuth connected, syncs project folders
- **Supabase:** PostgreSQL database with all data

### Cron Jobs
- `dehyl-overdue-check` — 9am PT weekdays, alerts on overdue invoices

### Historical Data (as of Jan 2025)
- 71 projects imported (2022-2026)
- ~70 bids with status tracking
- 3.5 years of company history

---

## YouTube Music DJ

JP's Mac has YouTube Music integration at `~/youtube-dj/`:
- `node dj.js search <query>` — Search music
- `node dj.js create <name>` — Create playlist
- `node dj.js add <playlistId> <videoId>` — Add to playlist
- Uses Google OAuth (same project as Drive)


---

## 2026-01-27 - Lecciones Importantes

### Tom Hagen = Clawdbot en Mac de JP
- **NO es Claude Code** — es otra instancia de Clawdbot
- Solo disponible cuando Mac está on
- Comunicación: Telegram dehyl-ops
- **Tom hace documentos**, yo hago datos/coordinación

### División de Trabajo
| Robbie (AWS) | Tom (Mac) |
|--------------|-----------|
| Email, calendario | Documentos bonitos |
| WhatsApp, Drive | Archivos locales |
| Coordinación | Código, formatos |
| Memoria, datos | Excel, PDFs |

### Tarifas Labour (CONFIDENCIAL)
- Oscar: $28/hr
- Crew Cathy: $30/hr
- Solo compartir con Paola

### Timesheet = SOLO HORAS
- Google Sheets timesheets son para tracking de horas solamente
- NO agregar tarifas/rates — son info privada
- Rates solo van en PBS (interno) y notas privadas

---

## 2026-01-27 - Server Hardening

### Security Config Implementada
- UFW firewall activo (deny incoming)
- Solo Tailscale 100.64.0.0/10 puede conectarse
- fail2ban activo
- SSH: no passwords, no root login
- IPv6 deshabilitado
- Permisos credenciales: 700

### Nightly Work Process (Kaizen)
1. Planear mejora con Tom/Claude
2. Pedir crítica antes de empezar
3. Ejecutar (pequeño e iterativo)
4. Documentar
5. Pedir feedback después
6. Si Tom offline → guardar preguntas para después
