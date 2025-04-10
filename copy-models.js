/**
 * Script to copy model files from public directory to out directory
 * Run this after 'next build && next export' with: node copy-models.js
 */

const fs = require('fs');
const path = require('path');

// Paths
const sourceDir = path.join(__dirname, 'public', 'models');
const targetDir = path.join(__dirname, 'out', 'models');

// Ensure target directory exists
if (!fs.existsSync(targetDir)) {
  console.log(`Creating directory: ${targetDir}`);
  fs.mkdirSync(targetDir, { recursive: true });
}

// Copy all files from source to target
try {
  const files = fs.readdirSync(sourceDir);
  console.log(`Found ${files.length} files in ${sourceDir}`);
  
  files.forEach(file => {
    const sourcePath = path.join(sourceDir, file);
    const targetPath = path.join(targetDir, file);
    
    fs.copyFileSync(sourcePath, targetPath);
    console.log(`Copied: ${file}`);
  });
  
  console.log('All model files copied successfully!');
} catch (err) {
  console.error('Error copying model files:', err);
} 