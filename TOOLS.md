# TOOLS.md - Local Notes

Skills define *how* tools work. This file is for *your* specifics — the stuff that's unique to your setup.

## What Goes Here

Things like:
- Camera names and locations
- SSH hosts and aliases  
- Preferred voices for TTS
- Speaker/room names
- Device nicknames
- Anything environment-specific

## Examples

```markdown
### Cameras
- living-room → Main area, 180° wide angle
- front-door → Entrance, motion-triggered

### SSH
- home-server → 192.168.1.100, user: admin

### TTS
- Preferred voice: "Nova" (warm, slightly British)
- Default speaker: Kitchen HomePod
```

## Why Separate?

Skills are shared. Your setup is yours. Keeping them apart means you can update skills without losing your notes, and share skills without leaking your infrastructure.

---

## Gmail (via gogcli)
- **Account:** jp@dehyl.ca
- **Scopes:** gmail.modify, gmail.settings (FULL ACCESS - read, send, modify)
- **Commands:**
  - `gog gmail search "query" --account jp@dehyl.ca --limit 10`
  - `gog gmail get <messageId> --account jp@dehyl.ca`
  - `gog gmail send --account jp@dehyl.ca --to X --subject Y --body Z`
- **Keyring:** Password stored in CLAWDBOT env config
- **Polling:** Cron job runs every 10 minutes to check for new emails

## Calendar (via gogcli)
- **Account:** jp@dehyl.ca
- **Commands:**
  - `gog calendar list --account jp@dehyl.ca --limit 10`
  - `gog calendar get <eventId> --account jp@dehyl.ca`

## Google Drive (via gogcli)
- **Account:** jp@dehyl.ca
- **Commands:**
  - `gog drive ls --account jp@dehyl.ca` (list files)
  - `gog drive search "query" --account jp@dehyl.ca` (search)
  - `gog drive download <fileId> --account jp@dehyl.ca` (download)
  - `gog drive upload <localPath> --account jp@dehyl.ca` (upload)
- **Important Folders:**
  - **Bids (main):** `1oBGPQe2rCmNg_g4FMVVPRLdWxMPDcyoH` (DeHyl Canada operations)
  - **Projects:** `1qRGYL7NylTEkjjvoZStyjPWJyWR9fI6n` (active jobs)

## Google Cloud
- **Project:** robbie-bot-485400
- **OAuth Client:** Desktop app "Robbie"

## BlueBubbles (iMessage)
- **URL:** https://kept-appliance-filter-stop.trycloudflare.com
- **Password:** XtMate2026
- **Auth:** Query param `?password=XtMate2026`
- **Endpoints:**
  - `GET /api/v1/server/info` — Health check
  - `POST /api/v1/chat/query` — Search chats
  - `POST /api/v1/message/query` — Search messages (use `chatGuid` or `query`)
- **Chats útiles:**
  - Trevor Forbes (Certified): `any;-;+17805044451`

## Tailscale
- Connected to JP's tailnet
- Server IP: 100.66.88.72

---

Add whatever helps you do your job. This is your cheat sheet.
