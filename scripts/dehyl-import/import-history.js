#!/usr/bin/env node
/**
 * DeHyl Historical Data Import
 * 
 * Parses Google Drive folders and imports bid/project history into Supabase.
 * Run with: node import-history.js
 */

import { createClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';

// Supabase config
const SUPABASE_URL = 'https://pwcczlrjguvhvhnzupuv.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3Y2N6bHJqZ3V2aHZobnp1cHV2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODg3OTE4OSwiZXhwIjoyMDg0NDU1MTg5fQ.YQm9CDHBqFU7OAKEBCH_0A27UrVkn9C3HjDtVs0mRDA';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Google Drive folder IDs
const FOLDERS = {
  // Bids
  bidsActive: '1-1hwF_RdO_0Ew3oGx7f7i6UMmc4TP91f',
  bidsClosed: '1O-jcjcUIvDj01soqufbMpo2ArwVYf4OK',
  bidsNoGo: '1KdA_IhMM8WbCXbwfRpRFtrpdsHpOc4oa',
  bidsOnHold: '13EpGMNSzhW79v2oAV_J1ofpZ7CbUq7Bg',
  // Projects
  projectsActive: '1qRGYL7NylTEkjjvoZStyjPWJyWR9fI6n',
  projectsClosed: '12mqpQMBs_AuXtq40CMMYVdsHHgFsUmlG',
};

// Client code mappings
const CLIENT_MAPPINGS = {
  'CD': 'Certified Demolition',
  'Cert Demo': 'Certified Demolition',
  'ADR': 'ADR Construction',
  'R&S': 'Russell and Sons',
  'Russell': 'Russell and Sons',
  'Russell & Sons': 'Russell and Sons',
  'James Russell': 'Russell and Sons',
  'Snowdon': 'Snowdon Construction',
  'Snowden': 'Snowdon Construction',
  'Soma': 'Soma Construction',
  'SOMA': 'Soma Construction',
  'Tannen': 'Tannen Construction',
  'Mavacon': 'Mavacon',
  'Onni': 'Onni Group',
  'UBC': 'UBC',
  'DULEX': 'Dulex Construction',
  'Dulex': 'Dulex Construction',
  'ROMA': 'Roma Construction',
  'WDC': 'WDC',
  'Davaco': 'Davaco',
  'Premium': 'Premium Restaurants',
  'Plannit': 'Plannit',
  'Twin Shores': 'Twin Shores',
  'Cambria Design': 'Cambria Design',
  'Coquitlam': 'City of Coquitlam',
  'Phil': 'Phil (Private)',
  'Moe': 'Moe (Private)',
  'RR': 'RR Construction',
  'MS': 'MS Construction',
  'VeConcrete': 'VeConcrete',
};

/**
 * Fetch folders from Google Drive using gogcli
 */
function fetchDriveFolders(folderId) {
  try {
    const cmd = `gog drive ls --account jp@dehyl.ca --parent ${folderId} --max 200 --json 2>/dev/null`;
    const output = execSync(cmd, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 });
    const data = JSON.parse(output);
    return data.files || [];
  } catch (err) {
    console.error(`Error fetching folder ${folderId}:`, err.message);
    return [];
  }
}

/**
 * Parse folder name to extract project info
 * Handles various formats:
 * - 2601007 - CD - Landmark Terrace
 * - 25-06-009 - Russell & Sons - 18111 Blundell
 * - 2512-005 - ROMA - 74 Seymour
 * - 25-04-015 - Mavacon - Swaroski Guildford
 */
function parseFolderName(name) {
  // Skip non-project folders
  const skipPatterns = ['Closed', 'On-hold', 'No go', 'Cleaners', 'Xactimate', 'Unorganized', 'Painters', 'Template'];
  if (skipPatterns.some(p => name.includes(p))) {
    return null;
  }
  
  // Skip files (spreadsheets, PDFs, docs)
  if (name.includes('.pdf') || name.includes('.xlsx') || name.includes('.docx')) {
    return null;
  }

  // Pattern 1: YYMMXXX - Client - Name (e.g., 2601007 - CD - Landmark)
  let match = name.match(/^(\d{7})\s*-\s*([^-]+)\s*-\s*(.+)$/);
  if (match) {
    return {
      code: match[1],
      clientCode: match[2].trim(),
      description: match[3].trim(),
    };
  }

  // Pattern 2: YY-MM-XXX - Client - Name (e.g., 25-06-009 - Russell)
  match = name.match(/^(\d{2})-(\d{2})-(\d{3})\s*-\s*([^-]+)\s*-\s*(.+)$/);
  if (match) {
    return {
      code: `${match[1]}${match[2]}${match[3]}`,
      clientCode: match[4].trim(),
      description: match[5].trim(),
    };
  }

  // Pattern 3: YYMM-XXX - Client - Name (e.g., 2512-005 - ROMA)
  match = name.match(/^(\d{4})-(\d{3})\s*-\s*([^-]+)\s*-\s*(.+)$/);
  if (match) {
    return {
      code: `${match[1]}${match[2]}`,
      clientCode: match[3].trim(),
      description: match[4].trim(),
    };
  }

  // Pattern 4: YY-MM-XXX- Client - Name (note extra dash, e.g., 25-05-051-)
  match = name.match(/^(\d{2})-(\d{2})-(\d{3})-\s*([^-]+)\s*-\s*(.+)$/);
  if (match) {
    return {
      code: `${match[1]}${match[2]}${match[3]}`,
      clientCode: match[4].trim(),
      description: match[5].trim(),
    };
  }

  // Pattern 5: YYMMXXX- Client - Name (no space after code)
  match = name.match(/^(\d{7})-\s*([^-]+)\s*-\s*(.+)$/);
  if (match) {
    return {
      code: match[1],
      clientCode: match[2].trim(),
      description: match[3].trim(),
    };
  }

  // Pattern 6: YYMMXXX - Client - Name (spaces vary)
  match = name.match(/^(\d{6,7})\s*-\s*([^-]+)\s*-\s*(.+)$/);
  if (match) {
    return {
      code: match[1],
      clientCode: match[2].trim(),
      description: match[3].trim(),
    };
  }

  // Pattern 7: YY-M-X - Client - Name (short format like 24-7-002)
  match = name.match(/^(\d{2})-(\d{1,2})-(\d{1,3})\s*-\s*([^-]+)\s*-\s*(.+)$/);
  if (match) {
    const month = match[2].padStart(2, '0');
    const seq = match[3].padStart(3, '0');
    return {
      code: `${match[1]}${month}${seq}`,
      clientCode: match[4].trim(),
      description: match[5].trim(),
    };
  }

  // Pattern 8: Legacy format with @ symbol
  match = name.match(/^(\d{2})-(\d{2})-(\d{3})\s+([^@]+)\s*@\s*(.+)$/);
  if (match) {
    return {
      code: `${match[1]}${match[2]}${match[3]}`,
      clientCode: match[4].trim(),
      description: match[5].trim(),
    };
  }

  console.log(`  ⚠️ Could not parse: "${name}"`);
  return null;
}

/**
 * Resolve client code to full name
 */
function resolveClientName(clientCode) {
  // Direct match
  if (CLIENT_MAPPINGS[clientCode]) {
    return CLIENT_MAPPINGS[clientCode];
  }
  
  // Partial match
  for (const [key, value] of Object.entries(CLIENT_MAPPINGS)) {
    if (clientCode.toLowerCase().includes(key.toLowerCase())) {
      return value;
    }
  }
  
  // Return as-is if no mapping found
  return clientCode;
}

/**
 * Convert code to approximate date
 * Code format: YYMMXXX (e.g., 2601007 = Jan 2026)
 */
function codeToDate(code) {
  if (!code || code.length < 4) return null;
  
  const year = parseInt(code.substring(0, 2));
  const month = parseInt(code.substring(2, 4));
  
  if (year < 20 || year > 30 || month < 1 || month > 12) return null;
  
  const fullYear = 2000 + year;
  return new Date(fullYear, month - 1, 1);
}

/**
 * Import bids into Supabase
 */
async function importBids() {
  console.log('\n📋 IMPORTING BIDS\n');
  
  const bidFolders = [
    { id: FOLDERS.bidsActive, status: 'submitted' },
    { id: FOLDERS.bidsClosed, status: 'won' },
    { id: FOLDERS.bidsNoGo, status: 'lost' },
    { id: FOLDERS.bidsOnHold, status: 'draft' },
  ];

  let imported = 0;
  let skipped = 0;

  for (const { id, status } of bidFolders) {
    console.log(`\n📁 Fetching ${status} bids...`);
    const folders = fetchDriveFolders(id);
    
    for (const folder of folders) {
      if (folder.mimeType !== 'application/vnd.google-apps.folder') continue;
      
      const parsed = parseFolderName(folder.name);
      if (!parsed) {
        skipped++;
        continue;
      }

      const clientName = resolveClientName(parsed.clientCode);
      const submittedDate = codeToDate(parsed.code);

      const bid = {
        name: parsed.description,
        client_code: parsed.clientCode.substring(0, 10), // Limit length
        client_name: clientName,
        description: folder.name,
        status: status,
        drive_folder_id: folder.id,
        submitted_date: submittedDate ? submittedDate.toISOString().split('T')[0] : null,
        updated_at: new Date(folder.modifiedTime).toISOString(),
      };

      const { error } = await supabase
        .from('bids')
        .upsert(bid, { onConflict: 'drive_folder_id' });

      if (error) {
        console.error(`  ❌ Error inserting ${parsed.description}:`, error.message);
      } else {
        console.log(`  ✅ ${status.toUpperCase()}: ${parsed.description}`);
        imported++;
      }
    }
  }

  console.log(`\n📊 Bids: ${imported} imported, ${skipped} skipped`);
  return imported;
}

/**
 * Import projects into Supabase
 */
async function importProjects() {
  console.log('\n🏗️ IMPORTING PROJECTS\n');
  
  const projectFolders = [
    { id: FOLDERS.projectsActive, status: 'active' },
    { id: FOLDERS.projectsClosed, status: 'closed' },
  ];

  let imported = 0;
  let skipped = 0;

  for (const { id, status } of projectFolders) {
    console.log(`\n📁 Fetching ${status} projects...`);
    const folders = fetchDriveFolders(id);
    
    for (const folder of folders) {
      if (folder.mimeType !== 'application/vnd.google-apps.folder') continue;
      
      const parsed = parseFolderName(folder.name);
      if (!parsed) {
        skipped++;
        continue;
      }

      const clientName = resolveClientName(parsed.clientCode);

      const project = {
        code: parsed.code,
        client_code: parsed.clientCode.substring(0, 10),
        client_name: clientName,
        description: parsed.description,
        status: status,
        drive_id: folder.id,
        updated_at: new Date(folder.modifiedTime).toISOString(),
      };

      const { error } = await supabase
        .from('projects')
        .upsert(project, { onConflict: 'drive_id' });

      if (error) {
        console.error(`  ❌ Error inserting ${parsed.description}:`, error.message);
      } else {
        console.log(`  ✅ ${status.toUpperCase()}: ${parsed.description}`);
        imported++;
      }
    }
  }

  console.log(`\n📊 Projects: ${imported} imported, ${skipped} skipped`);
  return imported;
}

/**
 * Main
 */
async function main() {
  console.log('🚀 DeHyl Historical Data Import');
  console.log('================================\n');
  
  const bidsCount = await importBids();
  const projectsCount = await importProjects();
  
  console.log('\n================================');
  console.log('✅ IMPORT COMPLETE');
  console.log(`   Bids: ${bidsCount}`);
  console.log(`   Projects: ${projectsCount}`);
  console.log('================================\n');
}

main().catch(console.error);
