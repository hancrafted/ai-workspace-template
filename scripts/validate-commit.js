#!/usr/bin/env node

const fs = require('fs');
const { execSync } = require('child_process');

const msgPath = process.argv[2];
const msgContent = fs.readFileSync(msgPath, 'utf8').trim();
if (!msgContent) {
  process.exit(0);
}

const msg = msgContent.split('\n')[0];

const match = msg.match(/^(feat|fix|docs|chore|refactor|ci)(?:\(([^)]+)\))?!?: .+$/);

if (!match) {
  console.error(`ERROR: Invalid format. Got: ${msg}`);
  console.error("See: governance/rules/RULE-001-git-commits.md");
  process.exit(1);
}

const declaredScope = match[2];
if (!declaredScope) {
  console.error("ERROR: Missing commit scope.");
  console.error("See: governance/rules/RULE-001-git-commits.md");
  process.exit(1);
}

// Validate body structure and Keep a Changelog format
const bodyLines = msgContent.split('\n').slice(1);
if (bodyLines.length > 0 && bodyLines[0].trim() !== '') {
  console.error("ERROR: The second line of the commit message must be empty.");
  console.error("See: governance/rules/RULE-001-git-commits.md");
  process.exit(1);
}

const linesToCheck = bodyLines.slice(1).map(l => l.trim()).filter(l => l !== '');

if (linesToCheck.length === 0) {
  console.error("ERROR: Commit message must include a body in Keep a Changelog format.");
  console.error("See: governance/rules/RULE-001-git-commits.md");
  process.exit(1);
}

const allowedHeaders = new Set(['### Added', '### Changed', '### Deprecated', '### Removed', '### Fixed', '### Security']);
let hasChangelogHeader = false;
let currentHeader = null;
let bulletCountForCurrentHeader = 0;

for (const line of linesToCheck) {
  if (line.startsWith('### ')) {
    if (currentHeader && bulletCountForCurrentHeader === 0) {
      console.error(`ERROR: Header '${currentHeader}' must have at least one bullet point list item starting with '- '.`);
      process.exit(1);
    }
    if (!allowedHeaders.has(line)) {
      console.error(`ERROR: Invalid Keep a Changelog header '${line}'.`);
      console.error("Allowed headers: ### Added, ### Changed, ### Deprecated, ### Removed, ### Fixed, ### Security");
      process.exit(1);
    }
    hasChangelogHeader = true;
    currentHeader = line;
    bulletCountForCurrentHeader = 0;
  } else if (line.startsWith('- ')) {
    if (!currentHeader) {
      console.error(`ERROR: Found list item '${line}' before any Keep a Changelog header.`);
      process.exit(1);
    }
    bulletCountForCurrentHeader++;
  } else if (/^[A-Za-z0-9-]+:\s*.+$/.test(line)) {
    if (currentHeader && bulletCountForCurrentHeader === 0) {
      console.error(`ERROR: Header '${currentHeader}' must have at least one bullet point list item starting with '- '.`);
      process.exit(1);
    }
    currentHeader = null;
  } else {
    console.error(`ERROR: Invalid line in commit body: '${line}'.`);
    console.error("Lines in commit body must be empty, start with '### ' (valid header), start with '- ' (list item), or be a trailer (e.g. 'Source: <path>').");
    process.exit(1);
  }
}

if (currentHeader && bulletCountForCurrentHeader === 0) {
  console.error(`ERROR: Header '${currentHeader}' must have at least one bullet point list item starting with '- '.`);
  process.exit(1);
}

if (!hasChangelogHeader) {
  console.error("ERROR: Commit message body must contain at least one Keep a Changelog header (e.g. ### Added, ### Changed).");
  console.error("See: governance/rules/RULE-001-git-commits.md");
  process.exit(1);
}

// Get staged files
let stagedFiles = [];
try {
  const output = execSync('git diff --cached --name-only', { encoding: 'utf8' });
  stagedFiles = output.split('\n').filter(Boolean);
} catch (e) {
  console.error("Failed to get staged files.", e);
  process.exit(1);
}

if (stagedFiles.length === 0) {
  process.exit(0);
}

function getScopeForFile(file) {
  const parts = file.split('/');
  const root = parts[0];

  if (parts.length === 1) return 'root';

  if (root.startsWith('.')) return root;

  if (root === 'vault') {
    const sub = parts[1];
    if (sub === 'projects') {
      if (parts.length > 2 && !parts[2].includes('.')) return `projects/${parts[2]}`;
      return 'projects';
    }
    if (sub === 'skills') {
      if (parts.length > 2 && !parts[2].includes('.')) return `skills/${parts[2]}`;
      return 'skills';
    }
    if (['wiki', 'workflows', 'tmp'].includes(sub)) return sub;
    return 'vault';
  }

  if (root === 'governance') {
    const sub = parts[1];
    if (['rules', 'prd'].includes(sub)) return sub;
    return 'governance';
  }

  return root;
}

const scopesFound = new Set(stagedFiles.map(getScopeForFile));

if (scopesFound.size > 1) {
  console.error(`ERROR: Mixed scopes found: ${Array.from(scopesFound).join(', ')}`);
  console.error("See: governance/rules/RULE-001-git-commits.md");
  process.exit(1);
}

const actualScope = Array.from(scopesFound)[0];

if (actualScope !== declaredScope) {
  console.error(`ERROR: Declared scope '${declaredScope}' != actual scope '${actualScope}'`);
  console.error("See: governance/rules/RULE-001-git-commits.md");
  process.exit(1);
}

process.exit(0);
