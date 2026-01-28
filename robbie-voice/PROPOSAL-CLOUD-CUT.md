# Robbie Voice - Proyecto de Integración Vapi

## Resumen Ejecutivo

Estamos construyendo un asistente de voz personal llamado **Robbie** que permite a JP (el usuario) llamar a un número de teléfono y hablar con su AI assistant para:
- Leer emails
- Leer/enviar mensajes (WhatsApp, iMessage)
- Revisar calendario
- Buscar en Google Drive

**El proyecto está 70% funcional** - la conversación de voz funciona muy fluida, enviar mensajes funciona, pero hay bugs en el parsing de emails y la lectura de WhatsApp.

---

## Arquitectura Actual

```
Llamada telefónica → Vapi (STT/TTS/LLM) → Webhook (Express.js) → CLIs/APIs → Respuesta
```

### Componentes:
1. **Vapi.ai** - Plataforma de voz que maneja speech-to-text, LLM (Claude Sonnet 4), y text-to-speech
2. **Twilio** - Número telefónico: +1 815-743-3066
3. **Webhook** - Servidor Express.js que procesa tool calls de Vapi
4. **CLIs/APIs**:
   - `gog` - CLI para Google Workspace (Gmail, Calendar, Drive)
   - BlueBubbles - API REST para iMessage (requiere Mac encendida)
   - Clawdbot - Framework de AI agent que maneja WhatsApp

### Vapi Config
- **Assistant ID:** `88823209-8a5c-456a-8bb6-7f9559fadc74`
- **Webhook URL:** `https://[cloudflare-tunnel]/vapi/webhook` (túnel dinámico)

---

## Código y Repositorio

**GitHub:** https://github.com/jpdehyl/robbie-workspace

**Archivos relevantes:**
```
/robbie-voice/
├── vapi-webhook.js      # Webhook principal (Express.js)
├── CLAUDE_CODE_TASK.md  # Documentación detallada de issues
├── FOR_CLAUDE_CODE.md   # Prompt/contexto adicional
├── .env                 # Variables de entorno
├── package.json         # Dependencias (express, dotenv)
└── node_modules/
```

**Para correr localmente:**
```bash
cd robbie-voice
npm install
node vapi-webhook.js  # Corre en puerto 3457
```

**Para exponer con túnel:**
```bash
cloudflared tunnel --url http://localhost:3457
```

---

## Issues Actuales (Lo que necesitamos arreglar)

### 🔴 Issue 1: Email Parsing No Funciona

**El comando funciona en terminal:**
```bash
gog gmail search "is:unread" --account jp@dehyl.ca --limit 5 --plain
```

**Output (TSV con tabs):**
```
ID	DATE	FROM	SUBJECT	LABELS	THREAD
19c023af41a2dace	2026-01-28 01:32	MBT Consulting via Read AI	Meeting Report	UNREAD	-
```

**El problema:** El webhook parsea el TSV pero devuelve "Found emails but could not parse them."

**Código actual (línea ~70 en vapi-webhook.js):**
```javascript
const lines = result.split('\n').filter(l => l.trim());
for (let i = 1; i < Math.min(lines.length, 5); i++) {
  const parts = lines[i].split('\t');  // ← Posible issue con tabs
  if (parts.length >= 4) {
    // parsing...
  }
}
```

**Hipótesis:** Problema con encoding de tabs o caracteres especiales en FROM/SUBJECT.

---

### 🔴 Issue 2: No Puede Leer Mensajes de WhatsApp

**Limitación:** WhatsApp no tiene API para leer mensajes existentes. Solo podemos ENVIAR.

**Solución propuesta:** Clawdbot guarda logs de sesión en JSONL. Podemos parsear ese archivo para leer mensajes recientes del grupo "DeHyl AI".

**Archivo de sesión:**
```
/home/ubuntu/.clawdbot/agents/main/sessions/[session-id].jsonl
```

**Formato JSONL:**
```json
{"role":"user","content":"[WhatsApp +522331244470] mensaje de oscar..."}
{"role":"assistant","content":"respuesta del bot..."}
```

**Lo que necesitamos:** Una función `readWhatsAppGroup()` que:
1. Lea el archivo JSONL más reciente
2. Filtre mensajes de las últimas N horas
3. Devuelva un resumen legible

---

### 🟡 Issue 3: iMessage Solo Funciona con Mac Encendida

**Esto es esperado** - BlueBubbles corre en la Mac de JP. Cuando está apagada, iMessage no funciona. Solo necesita mejor manejo de errores.

**BlueBubbles API:**
- URL: `https://[cloudflare-tunnel]` (cambia cada restart)
- Auth: `?password=<see .env file>`
- Endpoint: `POST /api/v1/message/text`

---

## Tools Definidos en Vapi

| Tool | Función | Status |
|------|---------|--------|
| `checkEmail(query)` | Buscar emails en Gmail | 🔴 Bug parsing |
| `searchDrive(query)` | Buscar archivos en Drive | ✅ Funciona |
| `readMessages(contact)` | Leer mensajes de contacto | 🔴 WhatsApp no lee |
| `sendMessage(contact, message)` | Enviar mensaje | ✅ Funciona |
| `checkCalendar(days)` | Ver eventos próximos | ✅ Funciona |

---

## Contactos Configurados

```javascript
const CONTACTS = {
  'oscar': { phone: '+522331244470', platform: 'whatsapp' },
  'paola': { phone: '+12365149654', platform: 'whatsapp' },
  'james': { phone: '+17787100550', platform: 'whatsapp' },
  'jp': { phone: '+16046009654', platform: 'whatsapp' },
  'trevor': { phone: '+17805044451', platform: 'imessage' },
  'keith': { phone: '+17802924212', platform: 'imessage' },
  'pedro': { phone: '+17789898912', platform: 'imessage' },
  'marc': { phone: '+14154071780', platform: 'imessage' },
  'cathy': { phone: '+16045056688', platform: 'imessage' },
};
```

---

## Criterios de Éxito

1. ✅ Email reading devuelve nombres y subjects reales
2. ✅ Puede leer mensajes recientes del grupo WhatsApp "DeHyl AI"
3. ✅ Envío de mensajes funciona (ya confirmado)
4. ✅ Mejor manejo de errores cuando Mac está apagada

---

## Stack Técnico

- **Runtime:** Node.js 22
- **Framework:** Express.js
- **Hosting:** Ubuntu server (Tailscale IP: 100.66.88.72)
- **Túnel:** Cloudflare Tunnel (cloudflared)
- **Voice AI:** Vapi.ai con Claude Sonnet 4
- **Phone:** Twilio

---

## Cómo Probar

1. Clonar repo: `git clone https://github.com/jpdehyl/robbie-workspace`
2. `cd robbie-voice && npm install`
3. Copiar `.env.example` a `.env` y configurar
4. `node vapi-webhook.js`
5. Exponer con cloudflared
6. Actualizar webhook URL en Vapi dashboard
7. Llamar a +1 815-743-3066 y probar

---

## Preguntas?

Contactar a JP o preguntar en el repo.
