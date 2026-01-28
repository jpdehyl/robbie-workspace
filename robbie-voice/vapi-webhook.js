/**
 * Robbie Voice - Vapi Webhook Server
 *
 * Express server that handles tool calls from Vapi.ai for the Robbie voice assistant.
 * Features: Email reading, WhatsApp/iMessage messaging, Calendar, Drive search.
 */

import express from 'express';
import crypto from 'crypto';
import { execSync } from 'child_process';
import { readFileSync, readdirSync, existsSync, appendFileSync, mkdirSync, statSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __dirname = dirname(fileURLToPath(import.meta.url));

const app = express();

const PORT = process.env.PORT || 3457;
const VAPI_SECRET = process.env.VAPI_WEBHOOK_SECRET;
const LOG_DIR = process.env.LOG_DIR || join(__dirname, 'logs');
const LOG_LEVEL = process.env.LOG_LEVEL || 'info'; // debug, info, warn, error

// Ensure log directory exists
if (!existsSync(LOG_DIR)) {
  mkdirSync(LOG_DIR, { recursive: true });
}

// =============================================================================
// Structured Logging
// =============================================================================

const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };

function log(level, message, data = {}) {
  if (LOG_LEVELS[level] < LOG_LEVELS[LOG_LEVEL]) return;

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
    ...data
  };

  const line = JSON.stringify(entry);

  // Console output
  const color = { debug: '\x1b[36m', info: '\x1b[32m', warn: '\x1b[33m', error: '\x1b[31m' }[level];
  console.log(`${color}[${level.toUpperCase()}]\x1b[0m ${message}`, Object.keys(data).length ? data : '');

  // File output
  const logFile = join(LOG_DIR, `robbie-${new Date().toISOString().split('T')[0]}.log`);
  appendFileSync(logFile, line + '\n');
}

// =============================================================================
// Vapi Webhook Signature Validation
// =============================================================================

function validateVapiSignature(req, rawBody) {
  if (!VAPI_SECRET) {
    log('warn', 'VAPI_WEBHOOK_SECRET not configured - skipping signature validation');
    return true;
  }

  const signature = req.headers['x-vapi-signature'];
  if (!signature) {
    log('warn', 'Missing x-vapi-signature header');
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', VAPI_SECRET)
    .update(rawBody)
    .digest('hex');

  const isValid = crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );

  if (!isValid) {
    log('warn', 'Invalid webhook signature', { received: signature.substring(0, 10) + '...' });
  }

  return isValid;
}

// Raw body parser for signature validation
app.use('/vapi/webhook', express.raw({ type: 'application/json' }), (req, res, next) => {
  const rawBody = req.body.toString();

  if (!validateVapiSignature(req, rawBody)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  req.body = JSON.parse(rawBody);
  next();
});

// JSON parser for other routes
app.use(express.json());

// =============================================================================
// Configuration
// =============================================================================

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

const CLAWDBOT_SESSIONS_DIR = process.env.CLAWDBOT_SESSIONS_DIR || '/home/ubuntu/.clawdbot/agents/main/sessions';
const BLUEBUBBLES_URL = process.env.BLUEBUBBLES_URL;
const BLUEBUBBLES_PASSWORD = process.env.BLUEBUBBLES_PASSWORD;
const GMAIL_ACCOUNT = process.env.GMAIL_ACCOUNT || 'jp@dehyl.ca';

// Max lines to read from JSONL (prevents memory issues with large files)
const MAX_JSONL_LINES = 500;

// =============================================================================
// Helper Functions
// =============================================================================

/**
 * Read last N lines from a file efficiently (tail-like)
 */
function readLastLines(filePath, maxLines = MAX_JSONL_LINES) {
  const content = readFileSync(filePath, 'utf-8');
  const lines = content.split('\n').filter(l => l.trim());
  return lines.slice(-maxLines);
}

/**
 * Parse TSV output from gog gmail search
 */
function parseEmailTSV(tsvOutput) {
  const lines = tsvOutput.split('\n').filter(line => line.trim());

  if (lines.length < 2) {
    return { success: false, error: 'No emails found', emails: [] };
  }

  const headerLine = lines[0];
  const headers = headerLine.split('\t').map(h => h.trim().toLowerCase());

  const dateIdx = headers.indexOf('date');
  const fromIdx = headers.indexOf('from');
  const subjectIdx = headers.indexOf('subject');

  if (dateIdx === -1 || fromIdx === -1 || subjectIdx === -1) {
    return { success: false, error: 'Invalid TSV header format', emails: [] };
  }

  const emails = [];

  for (let i = 1; i < lines.length; i++) {
    const parts = lines[i].split('\t');

    if (parts.length < Math.max(dateIdx, fromIdx, subjectIdx) + 1) {
      continue;
    }

    const date = parts[dateIdx]?.trim() || 'Unknown date';
    let from = parts[fromIdx]?.trim() || 'Unknown sender';
    const subject = parts[subjectIdx]?.trim() || '(no subject)';

    const nameMatch = from.match(/^([^<@]+)/);
    if (nameMatch) {
      from = nameMatch[1].trim();
    }

    emails.push({ date, from, subject });
  }

  return { success: true, emails };
}

// =============================================================================
// Tool Functions
// =============================================================================

async function checkEmail(query = 'is:unread') {
  try {
    const cmd = `gog gmail search "${query.replace(/"/g, '\\"')}" --account ${GMAIL_ACCOUNT} --limit 5 --plain`;

    log('debug', 'Executing email check', { query });

    const result = execSync(cmd, {
      encoding: 'utf-8',
      timeout: 30000,
      maxBuffer: 1024 * 1024
    });

    const parsed = parseEmailTSV(result);

    if (!parsed.success) {
      return { success: false, message: parsed.error };
    }

    if (parsed.emails.length === 0) {
      return { success: true, message: 'No emails found matching that query.' };
    }

    const emailSummaries = parsed.emails.map((e, i) =>
      `${i + 1}. From ${e.from}: "${e.subject}"`
    );

    log('info', 'Email check completed', { count: parsed.emails.length, query });

    return {
      success: true,
      count: parsed.emails.length,
      message: `Found ${parsed.emails.length} email${parsed.emails.length > 1 ? 's' : ''}:\n${emailSummaries.join('\n')}`,
      emails: parsed.emails
    };

  } catch (error) {
    log('error', 'Email check failed', { error: error.message, query });
    return {
      success: false,
      message: `Could not check emails: ${error.message}`
    };
  }
}

function readWhatsAppGroup(hoursBack = 24, contactFilter = null) {
  try {
    if (!existsSync(CLAWDBOT_SESSIONS_DIR)) {
      return {
        success: false,
        message: 'WhatsApp session logs not found. Clawdbot may not be running.'
      };
    }

    const files = readdirSync(CLAWDBOT_SESSIONS_DIR)
      .filter(f => f.endsWith('.jsonl'))
      .map(f => ({
        name: f,
        path: join(CLAWDBOT_SESSIONS_DIR, f),
        mtime: statSync(join(CLAWDBOT_SESSIONS_DIR, f)).mtime
      }))
      .sort((a, b) => b.mtime - a.mtime);

    if (files.length === 0) {
      return {
        success: false,
        message: 'No WhatsApp session logs found.'
      };
    }

    const recentFile = files[0];

    // Read only last N lines to prevent memory issues
    const lines = readLastLines(recentFile.path, MAX_JSONL_LINES);

    log('debug', 'Reading WhatsApp logs', { file: recentFile.name, linesRead: lines.length });

    const messages = [];

    for (const line of lines) {
      try {
        const entry = JSON.parse(line);

        if (entry.role !== 'user') continue;

        const waMatch = entry.content?.match(/^\[WhatsApp\s+(\+\d+)\]\s*(.+)$/s);
        if (!waMatch) continue;

        const phone = waMatch[1];
        const messageText = waMatch[2].trim();

        if (contactFilter) {
          const contact = Object.entries(CONTACTS).find(([name, info]) =>
            info.phone === phone || name.toLowerCase() === contactFilter.toLowerCase()
          );
          if (!contact || contact[1].phone !== phone) continue;
        }

        const contactEntry = Object.entries(CONTACTS).find(([_, info]) => info.phone === phone);
        const contactName = contactEntry ? contactEntry[0] : phone;

        messages.push({
          from: contactName,
          phone,
          message: messageText,
          timestamp: entry.timestamp || null
        });

      } catch (parseError) {
        continue;
      }
    }

    const recentMessages = messages.slice(-10);

    if (recentMessages.length === 0) {
      return {
        success: true,
        message: 'No recent WhatsApp messages found.'
      };
    }

    const formatted = recentMessages.map(m =>
      `${m.from}: "${m.message.substring(0, 100)}${m.message.length > 100 ? '...' : ''}"`
    );

    log('info', 'WhatsApp read completed', { count: recentMessages.length, filter: contactFilter });

    return {
      success: true,
      count: recentMessages.length,
      message: `Found ${recentMessages.length} recent WhatsApp message${recentMessages.length > 1 ? 's' : ''}:\n${formatted.join('\n')}`,
      messages: recentMessages
    };

  } catch (error) {
    log('error', 'WhatsApp read failed', { error: error.message });
    return {
      success: false,
      message: `Could not read WhatsApp messages: ${error.message}`
    };
  }
}

async function sendWhatsAppMessage(phone, message) {
  try {
    const cmd = `echo "${message.replace(/"/g, '\\"')}" | clawdbot send --platform whatsapp --to "${phone}"`;

    execSync(cmd, {
      encoding: 'utf-8',
      timeout: 30000
    });

    log('info', 'WhatsApp message sent', { phone });
    return { success: true, message: `Message sent to WhatsApp ${phone}` };

  } catch (error) {
    log('error', 'WhatsApp send failed', { error: error.message, phone });
    return { success: false, message: `Could not send WhatsApp message: ${error.message}` };
  }
}

async function sendIMessage(phone, message) {
  if (!BLUEBUBBLES_URL || !BLUEBUBBLES_PASSWORD) {
    return {
      success: false,
      message: 'iMessage not configured. BlueBubbles URL/password not set.'
    };
  }

  try {
    const response = await fetch(`${BLUEBUBBLES_URL}/api/v1/message/text?password=${BLUEBUBBLES_PASSWORD}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chatGuid: `iMessage;-;${phone}`,
        message: message
      })
    });

    if (!response.ok) {
      throw new Error(`BlueBubbles API error: ${response.status}`);
    }

    log('info', 'iMessage sent', { phone });
    return { success: true, message: `iMessage sent to ${phone}` };

  } catch (error) {
    log('error', 'iMessage send failed', { error: error.message, phone });

    if (error.message.includes('ECONNREFUSED') || error.message.includes('fetch failed')) {
      return {
        success: false,
        message: 'Could not send iMessage. The Mac running BlueBubbles appears to be offline.'
      };
    }

    return { success: false, message: `Could not send iMessage: ${error.message}` };
  }
}

async function sendMessage(contactName, message) {
  const contact = CONTACTS[contactName.toLowerCase()];

  if (!contact) {
    return {
      success: false,
      message: `Contact "${contactName}" not found. Available contacts: ${Object.keys(CONTACTS).join(', ')}`
    };
  }

  if (contact.platform === 'whatsapp') {
    return await sendWhatsAppMessage(contact.phone, message);
  } else if (contact.platform === 'imessage') {
    return await sendIMessage(contact.phone, message);
  }

  return { success: false, message: `Unknown platform for contact ${contactName}` };
}

function readMessages(contactName) {
  const contact = CONTACTS[contactName.toLowerCase()];

  if (!contact) {
    return {
      success: false,
      message: `Contact "${contactName}" not found. Available contacts: ${Object.keys(CONTACTS).join(', ')}`
    };
  }

  if (contact.platform === 'whatsapp') {
    return readWhatsAppGroup(24, contactName);
  } else if (contact.platform === 'imessage') {
    return {
      success: false,
      message: 'Reading iMessage history is not yet implemented. I can only send iMessages for now.'
    };
  }

  return { success: false, message: `Cannot read messages for ${contactName}` };
}

function checkCalendar(daysAhead = 7) {
  try {
    const cmd = `gog calendar list --account ${GMAIL_ACCOUNT} --days ${daysAhead} --plain`;

    const result = execSync(cmd, {
      encoding: 'utf-8',
      timeout: 30000
    });

    if (!result.trim()) {
      return { success: true, message: `No events in the next ${daysAhead} days.` };
    }

    log('info', 'Calendar check completed', { days: daysAhead });
    return { success: true, message: result.trim() };

  } catch (error) {
    log('error', 'Calendar check failed', { error: error.message });
    return { success: false, message: `Could not check calendar: ${error.message}` };
  }
}

function searchDrive(query) {
  try {
    const cmd = `gog drive search "${query.replace(/"/g, '\\"')}" --account ${GMAIL_ACCOUNT} --limit 5 --plain`;

    const result = execSync(cmd, {
      encoding: 'utf-8',
      timeout: 30000
    });

    if (!result.trim()) {
      return { success: true, message: 'No files found matching that query.' };
    }

    log('info', 'Drive search completed', { query });
    return { success: true, message: result.trim() };

  } catch (error) {
    log('error', 'Drive search failed', { error: error.message, query });
    return { success: false, message: `Could not search Drive: ${error.message}` };
  }
}

// =============================================================================
// Vapi Webhook Handler
// =============================================================================

app.post('/vapi/webhook', async (req, res) => {
  const { message } = req.body;

  log('debug', 'Received Vapi webhook', { type: message?.type });

  if (message?.type === 'function-call') {
    const { functionCall } = message;
    const toolName = functionCall?.name;
    const params = functionCall?.parameters || {};

    log('info', 'Tool call received', { tool: toolName, params });

    let result;

    switch (toolName) {
      case 'checkEmail':
        result = await checkEmail(params.query || 'is:unread');
        break;

      case 'readMessages':
        result = readMessages(params.contact);
        break;

      case 'sendMessage':
        result = await sendMessage(params.contact, params.message);
        break;

      case 'checkCalendar':
        result = checkCalendar(params.days || 7);
        break;

      case 'searchDrive':
        result = searchDrive(params.query);
        break;

      default:
        result = { success: false, message: `Unknown tool: ${toolName}` };
    }

    log('info', 'Tool call completed', { tool: toolName, success: result.success });

    return res.json({
      results: [{
        toolCallId: functionCall?.id,
        result: result.message || JSON.stringify(result)
      }]
    });
  }

  if (message?.type === 'assistant-request') {
    return res.json({});
  }

  if (message?.type === 'end-of-call-report') {
    log('info', 'Call ended', { reason: message.endedReason, duration: message.duration });
    return res.json({});
  }

  res.json({});
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'robbie-voice',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// Start server
app.listen(PORT, () => {
  log('info', 'Robbie Voice webhook started', { port: PORT });
  console.log(`Webhook URL: http://localhost:${PORT}/vapi/webhook`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
