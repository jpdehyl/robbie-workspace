/**
 * Robbie Voice - Vapi Webhook Server
 *
 * Express server that handles tool calls from Vapi.ai for the Robbie voice assistant.
 * Features: Email reading, WhatsApp/iMessage messaging, Calendar, Drive search.
 */

import express from 'express';
import { execSync, exec } from 'child_process';
import { readFileSync, readdirSync, existsSync } from 'fs';
import { join } from 'path';
import 'dotenv/config';

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3457;

// Contact directory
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

// Clawdbot sessions directory for WhatsApp logs
const CLAWDBOT_SESSIONS_DIR = process.env.CLAWDBOT_SESSIONS_DIR || '/home/ubuntu/.clawdbot/agents/main/sessions';

// BlueBubbles config for iMessage
const BLUEBUBBLES_URL = process.env.BLUEBUBBLES_URL;
const BLUEBUBBLES_PASSWORD = process.env.BLUEBUBBLES_PASSWORD;

// Gmail account
const GMAIL_ACCOUNT = process.env.GMAIL_ACCOUNT || 'jp@dehyl.ca';

/**
 * Parse TSV output from gog gmail search
 * Handles edge cases with tabs, special characters, and empty fields
 */
function parseEmailTSV(tsvOutput) {
  const lines = tsvOutput.split('\n').filter(line => line.trim());

  if (lines.length < 2) {
    return { success: false, error: 'No emails found', emails: [] };
  }

  // First line is header: ID\tDATE\tFROM\tSUBJECT\tLABELS\tTHREAD
  const headerLine = lines[0];
  const headers = headerLine.split('\t').map(h => h.trim().toLowerCase());

  // Find column indices
  const dateIdx = headers.indexOf('date');
  const fromIdx = headers.indexOf('from');
  const subjectIdx = headers.indexOf('subject');

  if (dateIdx === -1 || fromIdx === -1 || subjectIdx === -1) {
    return { success: false, error: 'Invalid TSV header format', emails: [] };
  }

  const emails = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];

    // Split by tab, but handle case where fields might be empty
    const parts = line.split('\t');

    if (parts.length < Math.max(dateIdx, fromIdx, subjectIdx) + 1) {
      continue; // Skip malformed lines
    }

    const date = parts[dateIdx]?.trim() || 'Unknown date';
    let from = parts[fromIdx]?.trim() || 'Unknown sender';
    const subject = parts[subjectIdx]?.trim() || '(no subject)';

    // Clean up "from" field - extract name if present
    // Format might be: "Name via Service" or "name@email.com" or "Name <email>"
    const nameMatch = from.match(/^([^<@]+)/);
    if (nameMatch) {
      from = nameMatch[1].trim();
    }

    emails.push({ date, from, subject });
  }

  return { success: true, emails };
}

/**
 * Check emails using gog CLI
 */
async function checkEmail(query = 'is:unread') {
  try {
    const cmd = `gog gmail search "${query.replace(/"/g, '\\"')}" --account ${GMAIL_ACCOUNT} --limit 5 --plain`;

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

    // Format for voice output
    const emailSummaries = parsed.emails.map((e, i) =>
      `${i + 1}. From ${e.from}: "${e.subject}"`
    );

    return {
      success: true,
      count: parsed.emails.length,
      message: `Found ${parsed.emails.length} email${parsed.emails.length > 1 ? 's' : ''}:\n${emailSummaries.join('\n')}`,
      emails: parsed.emails
    };

  } catch (error) {
    console.error('Email check error:', error.message);
    return {
      success: false,
      message: `Could not check emails: ${error.message}`
    };
  }
}

/**
 * Read WhatsApp messages from Clawdbot JSONL session logs
 */
function readWhatsAppGroup(hoursBack = 24, contactFilter = null) {
  try {
    if (!existsSync(CLAWDBOT_SESSIONS_DIR)) {
      return {
        success: false,
        message: 'WhatsApp session logs not found. Clawdbot may not be running.'
      };
    }

    // Find most recent session file
    const files = readdirSync(CLAWDBOT_SESSIONS_DIR)
      .filter(f => f.endsWith('.jsonl'))
      .map(f => ({
        name: f,
        path: join(CLAWDBOT_SESSIONS_DIR, f),
        mtime: require('fs').statSync(join(CLAWDBOT_SESSIONS_DIR, f)).mtime
      }))
      .sort((a, b) => b.mtime - a.mtime);

    if (files.length === 0) {
      return {
        success: false,
        message: 'No WhatsApp session logs found.'
      };
    }

    const recentFile = files[0];
    const content = readFileSync(recentFile.path, 'utf-8');
    const lines = content.split('\n').filter(l => l.trim());

    const cutoffTime = Date.now() - (hoursBack * 60 * 60 * 1000);
    const messages = [];

    for (const line of lines) {
      try {
        const entry = JSON.parse(line);

        // Only process user messages (incoming WhatsApp messages)
        if (entry.role !== 'user') continue;

        // Extract WhatsApp message format: [WhatsApp +phonenumber] message
        const waMatch = entry.content?.match(/^\[WhatsApp\s+(\+\d+)\]\s*(.+)$/s);
        if (!waMatch) continue;

        const phone = waMatch[1];
        const messageText = waMatch[2].trim();

        // Apply contact filter if specified
        if (contactFilter) {
          const contact = Object.entries(CONTACTS).find(([name, info]) =>
            info.phone === phone || name.toLowerCase() === contactFilter.toLowerCase()
          );
          if (!contact || contact[1].phone !== phone) continue;
        }

        // Find contact name
        const contactEntry = Object.entries(CONTACTS).find(([_, info]) => info.phone === phone);
        const contactName = contactEntry ? contactEntry[0] : phone;

        messages.push({
          from: contactName,
          phone,
          message: messageText,
          timestamp: entry.timestamp || null
        });

      } catch (parseError) {
        // Skip malformed JSON lines
        continue;
      }
    }

    // Get most recent messages (last 10)
    const recentMessages = messages.slice(-10);

    if (recentMessages.length === 0) {
      return {
        success: true,
        message: 'No recent WhatsApp messages found.'
      };
    }

    // Format for voice output
    const formatted = recentMessages.map(m =>
      `${m.from}: "${m.message.substring(0, 100)}${m.message.length > 100 ? '...' : ''}"`
    );

    return {
      success: true,
      count: recentMessages.length,
      message: `Found ${recentMessages.length} recent WhatsApp message${recentMessages.length > 1 ? 's' : ''}:\n${formatted.join('\n')}`,
      messages: recentMessages
    };

  } catch (error) {
    console.error('WhatsApp read error:', error.message);
    return {
      success: false,
      message: `Could not read WhatsApp messages: ${error.message}`
    };
  }
}

/**
 * Send message via WhatsApp (using Clawdbot)
 */
async function sendWhatsAppMessage(phone, message) {
  try {
    // Use clawdbot CLI to send WhatsApp message
    const cmd = `echo "${message.replace(/"/g, '\\"')}" | clawdbot send --platform whatsapp --to "${phone}"`;

    execSync(cmd, {
      encoding: 'utf-8',
      timeout: 30000
    });

    return { success: true, message: `Message sent to WhatsApp ${phone}` };

  } catch (error) {
    console.error('WhatsApp send error:', error.message);
    return { success: false, message: `Could not send WhatsApp message: ${error.message}` };
  }
}

/**
 * Send message via iMessage (using BlueBubbles API)
 */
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

    return { success: true, message: `iMessage sent to ${phone}` };

  } catch (error) {
    console.error('iMessage send error:', error.message);

    // Check if it's a connection error (Mac might be off)
    if (error.message.includes('ECONNREFUSED') || error.message.includes('fetch failed')) {
      return {
        success: false,
        message: 'Could not send iMessage. The Mac running BlueBubbles appears to be offline.'
      };
    }

    return { success: false, message: `Could not send iMessage: ${error.message}` };
  }
}

/**
 * Send message to contact (auto-detect platform)
 */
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

/**
 * Read messages from a contact
 */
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
    // iMessage reading requires different approach (BlueBubbles API)
    return {
      success: false,
      message: 'Reading iMessage history is not yet implemented. I can only send iMessages for now.'
    };
  }

  return { success: false, message: `Cannot read messages for ${contactName}` };
}

/**
 * Check calendar events
 */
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

    return { success: true, message: result.trim() };

  } catch (error) {
    console.error('Calendar error:', error.message);
    return { success: false, message: `Could not check calendar: ${error.message}` };
  }
}

/**
 * Search Google Drive
 */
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

    return { success: true, message: result.trim() };

  } catch (error) {
    console.error('Drive search error:', error.message);
    return { success: false, message: `Could not search Drive: ${error.message}` };
  }
}

// =============================================================================
// Vapi Webhook Handler
// =============================================================================

app.post('/vapi/webhook', async (req, res) => {
  const { message } = req.body;

  console.log('Received Vapi webhook:', JSON.stringify(message, null, 2));

  // Handle different message types
  if (message?.type === 'function-call') {
    const { functionCall } = message;
    const toolName = functionCall?.name;
    const params = functionCall?.parameters || {};

    console.log(`Tool call: ${toolName}`, params);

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

    console.log(`Tool result:`, result);

    return res.json({
      results: [{
        toolCallId: functionCall?.id,
        result: result.message || JSON.stringify(result)
      }]
    });
  }

  // Handle other message types (assistant-request, end-of-call, etc.)
  if (message?.type === 'assistant-request') {
    // Return empty response - Vapi handles the assistant config
    return res.json({});
  }

  if (message?.type === 'end-of-call-report') {
    console.log('Call ended:', message.endedReason);
    return res.json({});
  }

  // Default response
  res.json({});
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'robbie-voice',
    timestamp: new Date().toISOString()
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`Robbie Voice webhook running on port ${PORT}`);
  console.log(`Webhook URL: http://localhost:${PORT}/vapi/webhook`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});
