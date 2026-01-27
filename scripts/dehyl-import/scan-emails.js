#!/usr/bin/env node
/**
 * DeHyl Email Scanner
 * 
 * Scans Gmail for project-related emails and links them to projects.
 * Run with: node scan-emails.js [--days 30] [--dry-run]
 */

import { createClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';

// Supabase config
const SUPABASE_URL = 'https://pwcczlrjguvhvhnzupuv.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3Y2N6bHJqZ3V2aHZobnp1cHV2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODg3OTE4OSwiZXhwIjoyMDg0NDU1MTg5fQ.YQm9CDHBqFU7OAKEBCH_0A27UrVkn9C3HjDtVs0mRDA';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Known client email domains/names
const CLIENT_SEARCHES = [
  { query: 'from:russellandsons OR from:james@russellandsons', client: 'Russell and Sons' },
  { query: 'from:certifieddemolition OR from:certdemo', client: 'Certified Demolition' },
  { query: 'from:snowdon', client: 'Snowdon Construction' },
  { query: 'from:soma', client: 'Soma Construction' },
  { query: 'from:tannen', client: 'Tannen Construction' },
  { query: 'from:adr', client: 'ADR Construction' },
  { query: 'from:mavacon', client: 'Mavacon' },
  { query: 'from:onni', client: 'Onni Group' },
  { query: 'from:dulex', client: 'Dulex Construction' },
  { query: 'subject:demolition OR subject:abatement', client: null }, // General
  { query: 'subject:quote OR subject:estimate', client: null },
  { query: 'subject:kamloops OR subject:kelowna', client: null },
  { query: 'subject:metrotown OR subject:"park royal"', client: null },
  { query: 'subject:invoice dehyl', client: null },
];

/**
 * Fetch all projects from Supabase
 */
async function fetchProjects() {
  const { data, error } = await supabase
    .from('projects')
    .select('id, code, client_code, client_name, description, status')
    .order('code', { ascending: false });
  
  if (error) throw error;
  return data || [];
}

/**
 * Fetch email threads from Gmail using gogcli
 */
function fetchEmails(query, limit = 50) {
  try {
    const cmd = `GOG_KEYRING_PASSWORD=robbie2025 gog gmail search "${query}" --account jp@dehyl.ca --limit ${limit} --json 2>/dev/null`;
    const output = execSync(cmd, { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024 });
    const data = JSON.parse(output);
    return data.threads || [];
  } catch (err) {
    // Ignore parse errors for empty results
    return [];
  }
}

/**
 * Match email to project based on content
 */
function matchEmailToProject(email, projects, hintClient = null) {
  const subject = (email.subject || '').toLowerCase();
  const from = (email.from || '').toLowerCase();
  const searchText = `${subject} ${from}`;
  
  let bestMatch = null;
  let bestScore = 0;
  
  for (const project of projects) {
    let score = 0;
    
    // Check for project code in subject
    if (project.code) {
      if (subject.includes(project.code.toLowerCase())) {
        score += 100;
      }
      // Check for partial code (YYMM)
      const shortCode = project.code.substring(0, 4);
      if (subject.includes(shortCode)) {
        score += 10;
      }
    }
    
    // Check for project description keywords (location, etc.)
    const descWords = (project.description || '').toLowerCase().split(/\s+/);
    for (const word of descWords) {
      if (word.length > 4 && searchText.includes(word)) {
        score += 30;
      }
    }
    
    // Client hint from search query
    if (hintClient && project.client_name?.toLowerCase().includes(hintClient.toLowerCase())) {
      score += 40;
    }
    
    // Client name match
    const clientName = (project.client_name || '').toLowerCase();
    if (clientName.length > 3 && (searchText.includes(clientName) || from.includes(clientName.split(' ')[0]))) {
      score += 50;
    }
    
    // Specific location matches
    const locations = ['kamloops', 'kelowna', 'surrey', 'burnaby', 'richmond', 'langley', 
                       'coquitlam', 'metrotown', 'park royal', 'willowbrook', 'guildford',
                       'davie', 'georgia', 'granville', 'purcell', 'dollarama', 'petrocan'];
    for (const loc of locations) {
      if (project.description?.toLowerCase().includes(loc) && subject.includes(loc)) {
        score += 40;
      }
    }
    
    if (score > bestScore && score >= 35) {
      bestScore = score;
      bestMatch = { project, score };
    }
  }
  
  return bestMatch;
}

/**
 * Check if email already exists in activities
 */
async function emailExists(threadId) {
  const { data } = await supabase
    .from('project_activities')
    .select('id')
    .eq('email_thread_id', threadId)
    .single();
  
  return !!data;
}

/**
 * Insert email as project activity
 */
async function insertEmailActivity(projectId, email, matchScore) {
  const activity = {
    project_id: projectId,
    activity_type: 'email',
    title: email.subject || '(No subject)',
    description: `From: ${email.from}`,
    activity_date: parseGmailDate(email.date),
    source_id: email.id,
    source_type: 'email',
    email_from: email.from,
    email_subject: email.subject,
    email_thread_id: email.id,
    metadata: {
      matchScore,
      labels: email.labels,
      messageCount: email.messageCount,
    }
  };
  
  const { error } = await supabase
    .from('project_activities')
    .insert(activity);
  
  if (error) {
    if (error.message?.includes('project_activities')) {
      console.error(`  ⚠️  Table not ready yet - run migration first`);
      return 'table_missing';
    }
    console.error(`  ❌ Error:`, error.message);
    return false;
  }
  return true;
}

/**
 * Parse Gmail date format to ISO
 */
function parseGmailDate(dateStr) {
  if (!dateStr) return new Date().toISOString();
  try {
    // Format: "2026-01-18 21:11"
    const [datePart, timePart] = dateStr.split(' ');
    return new Date(`${datePart}T${timePart}:00Z`).toISOString();
  } catch {
    return new Date().toISOString();
  }
}

/**
 * Main scan function
 */
async function scanEmails(options = {}) {
  const { days = 180, dryRun = false } = options;
  
  console.log('📧 DeHyl Email Scanner');
  console.log('======================\n');
  
  // Fetch projects
  console.log('📁 Fetching projects from Supabase...');
  const projects = await fetchProjects();
  console.log(`   Found ${projects.length} projects\n`);
  
  let totalEmails = 0;
  let matchedEmails = 0;
  let insertedEmails = 0;
  let skippedEmails = 0;
  let tableMissing = false;
  
  const processedIds = new Set();
  
  for (const { query, client } of CLIENT_SEARCHES) {
    const fullQuery = `newer_than:${days}d ${query}`;
    console.log(`\n🔍 ${client || 'General'}: ${query.substring(0, 40)}...`);
    
    const threads = fetchEmails(fullQuery, 30);
    if (threads.length === 0) {
      console.log(`   No emails found`);
      continue;
    }
    console.log(`   Found ${threads.length} threads`);
    
    for (const thread of threads) {
      // Skip if already processed
      if (processedIds.has(thread.id)) continue;
      processedIds.add(thread.id);
      
      totalEmails++;
      
      // Skip if already in database
      if (!dryRun && await emailExists(thread.id)) {
        skippedEmails++;
        continue;
      }
      
      // Try to match to a project
      const match = matchEmailToProject(thread, projects, client);
      
      if (match) {
        matchedEmails++;
        console.log(`\n   📧 "${thread.subject?.substring(0, 50)}..."`);
        console.log(`      From: ${thread.from?.substring(0, 40)}`);
        console.log(`      → ${match.project.code} - ${match.project.description?.substring(0, 30)} (score: ${match.score})`);
        
        if (!dryRun) {
          const result = await insertEmailActivity(match.project.id, thread, match.score);
          if (result === 'table_missing') {
            tableMissing = true;
            break;
          } else if (result) {
            insertedEmails++;
            console.log(`      ✅ Added to timeline`);
          }
        } else {
          console.log(`      🔸 [DRY RUN] Would add`);
        }
      }
    }
    
    if (tableMissing) break;
  }
  
  console.log('\n======================');
  console.log('📊 SCAN COMPLETE');
  console.log(`   Emails scanned: ${totalEmails}`);
  console.log(`   Matched to projects: ${matchedEmails}`);
  console.log(`   Added to timelines: ${insertedEmails}`);
  console.log(`   Already existed: ${skippedEmails}`);
  if (tableMissing) {
    console.log(`\n⚠️  project_activities table not found!`);
    console.log(`   Wait for Claude Code to finish migration, then re-run.`);
  }
  console.log('======================\n');
  
  return { totalEmails, matchedEmails, insertedEmails, skippedEmails };
}

// CLI
const args = process.argv.slice(2);
const options = {
  days: 180,
  dryRun: args.includes('--dry-run'),
};

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--days' && args[i + 1]) {
    options.days = parseInt(args[i + 1]);
  }
}

scanEmails(options).catch(console.error);
