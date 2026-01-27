#!/usr/bin/env node
/**
 * Upload Photo to Project Drive Folder
 * 
 * Usage: node upload-photo.js --project PROJECT_CODE --file /path/to/photo.jpg [--caption "Description"]
 */

import { createClient } from '@supabase/supabase-js';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const SUPABASE_URL = 'https://pwcczlrjguvhvhnzupuv.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB3Y2N6bHJqZ3V2aHZobnp1cHV2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2ODg3OTE4OSwiZXhwIjoyMDg0NDU1MTg5fQ.YQm9CDHBqFU7OAKEBCH_0A27UrVkn9C3HjDtVs0mRDA';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

/**
 * Get project by code
 */
async function getProject(code) {
  const { data, error } = await supabase
    .from('projects')
    .select('id, code, description, client_name, drive_id')
    .eq('code', code)
    .single();
  
  if (error) throw new Error(`Project not found: ${code}`);
  return data;
}

/**
 * Find or create Photos subfolder in project folder
 */
function getOrCreatePhotosFolder(projectDriveId) {
  // List folders to find Photos
  try {
    const listCmd = `gog drive ls --account jp@dehyl.ca --parent ${projectDriveId} --json 2>/dev/null`;
    const output = execSync(listCmd, { encoding: 'utf8' });
    const data = JSON.parse(output);
    
    const photosFolder = data.files?.find(f => 
      f.mimeType === 'application/vnd.google-apps.folder' && 
      f.name.toLowerCase() === 'photos'
    );
    
    if (photosFolder) {
      return photosFolder.id;
    }
  } catch (err) {
    // Folder listing failed, try to create anyway
  }
  
  // Create Photos folder
  // Note: gogcli doesn't have mkdir, so we'll upload to project folder directly
  // with a Photos/ prefix in filename for now
  return projectDriveId;
}

/**
 * Upload file to Google Drive
 */
function uploadToDrive(localPath, parentId, filename = null) {
  const name = filename || path.basename(localPath);
  
  try {
    const cmd = `gog drive upload "${localPath}" --account jp@dehyl.ca --parent ${parentId} --name "${name}" --json 2>/dev/null`;
    const output = execSync(cmd, { encoding: 'utf8' });
    const data = JSON.parse(output);
    return data;
  } catch (err) {
    throw new Error(`Upload failed: ${err.message}`);
  }
}

/**
 * Add photo to project timeline
 */
async function addPhotoToTimeline(projectId, filename, caption, driveFileId) {
  const activity = {
    project_id: projectId,
    activity_type: 'photo',
    title: caption || `Photo: ${filename}`,
    description: `Uploaded via WhatsApp`,
    activity_date: new Date().toISOString(),
    source_id: driveFileId,
    source_type: 'drive_photo',
    metadata: {
      filename,
      driveFileId,
      uploadedAt: new Date().toISOString(),
    }
  };
  
  const { error } = await supabase
    .from('project_activities')
    .insert(activity);
  
  if (error) {
    console.error('Warning: Could not add to timeline:', error.message);
    return false;
  }
  return true;
}

/**
 * Main upload function
 */
async function uploadPhoto(projectCode, filePath, caption = null) {
  console.log('📸 DeHyl Photo Uploader');
  console.log('=======================\n');
  
  // Validate file exists
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }
  
  // Get project
  console.log(`🔍 Looking up project: ${projectCode}`);
  const project = await getProject(projectCode);
  console.log(`   Found: ${project.description}`);
  
  if (!project.drive_id) {
    throw new Error(`Project has no Drive folder linked`);
  }
  
  // Get/create photos folder
  console.log(`\n📁 Finding Photos folder...`);
  const photosFolder = getOrCreatePhotosFolder(project.drive_id);
  
  // Generate filename with timestamp
  const ext = path.extname(filePath);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').substring(0, 19);
  const filename = `${timestamp}${ext}`;
  
  // Upload
  console.log(`\n⬆️  Uploading ${path.basename(filePath)}...`);
  const result = uploadToDrive(filePath, photosFolder, filename);
  console.log(`   ✅ Uploaded to Drive`);
  
  // Add to timeline
  console.log(`\n📋 Adding to project timeline...`);
  const timelineResult = await addPhotoToTimeline(
    project.id, 
    filename, 
    caption, 
    result.id || result.fileId
  );
  
  if (timelineResult) {
    console.log(`   ✅ Added to timeline`);
  }
  
  console.log('\n=======================');
  console.log('✅ UPLOAD COMPLETE');
  console.log(`   Project: ${project.code} - ${project.description}`);
  console.log(`   File: ${filename}`);
  if (caption) console.log(`   Caption: ${caption}`);
  console.log('=======================\n');
  
  return {
    success: true,
    project: project.code,
    filename,
    driveId: result.id || result.fileId,
  };
}

/**
 * List recent projects for selection
 */
async function listRecentProjects(limit = 10) {
  const { data, error } = await supabase
    .from('projects')
    .select('code, description, client_name, status')
    .eq('status', 'active')
    .order('updated_at', { ascending: false })
    .limit(limit);
  
  if (error) throw error;
  
  console.log('\n📁 Active Projects:\n');
  data.forEach((p, i) => {
    console.log(`   ${i + 1}. ${p.code} - ${p.description?.substring(0, 30)}`);
  });
  console.log('');
  
  return data;
}

// CLI
const args = process.argv.slice(2);
let projectCode = null;
let filePath = null;
let caption = null;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--project' && args[i + 1]) {
    projectCode = args[i + 1];
    i++;
  } else if (args[i] === '--file' && args[i + 1]) {
    filePath = args[i + 1];
    i++;
  } else if (args[i] === '--caption' && args[i + 1]) {
    caption = args[i + 1];
    i++;
  } else if (args[i] === '--list') {
    await listRecentProjects();
    process.exit(0);
  }
}

if (!projectCode || !filePath) {
  console.log('Usage: node upload-photo.js --project PROJECT_CODE --file /path/to/photo.jpg [--caption "Description"]');
  console.log('       node upload-photo.js --list  (show active projects)');
  process.exit(1);
}

uploadPhoto(projectCode, filePath, caption).catch(err => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});

export { uploadPhoto, listRecentProjects };
