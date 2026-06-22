const { execSync } = require('child_process');

const allowedScopes = [
  'root', 'workflows', 'governance', 'rules', 'prd', 
  '.agents', '.archgate', '.claude', '.husky', 'scripts'
];

function isAllowedScope(scope) {
  if (!scope) return false; // Exclude commits without scope
  if (allowedScopes.includes(scope)) return true;
  if (scope.startsWith('skills/') || scope === 'skills') return true;
  return false;
}

function run() {
  let previousTag;
  try {
    // Get the most recent tag reachable from HEAD^
    previousTag = execSync('git describe --tags --abbrev=0 HEAD^', { encoding: 'utf8', stdio: ['pipe', 'pipe', 'ignore'] }).trim();
  } catch (err) {
    // Fallback to the first commit if no previous tag exists
    previousTag = execSync('git rev-list --max-parents=0 HEAD', { encoding: 'utf8' }).trim();
  }

  const currentRef = 'HEAD';
  console.log(`Generating changelog from ${previousTag} to ${currentRef}...`);

  // We use a custom delimiter to split commits safely
  const DELIMITER = '===COMMIT_DELIMITER===';
  const gitLogCmd = `git log ${previousTag}..${currentRef} --pretty=format:"%s%n%b%n${DELIMITER}"`;
  
  const output = execSync(gitLogCmd, { encoding: 'utf8' });
  const rawCommits = output.split(DELIMITER).map(c => c.trim()).filter(Boolean);

  const changelog = [];

  for (const rawCommit of rawCommits) {
    const lines = rawCommit.split('\n');
    const subject = lines[0];
    const body = lines.slice(1).join('\n').trim();

    // Parse conventional commit subject
    const match = subject.match(/^(\w+)(?:\(([^)]+)\))?(!?):\s*(.*)$/);
    if (!match) continue; // Not a conventional commit, skip

    const type = match[1];
    const scope = match[2];
    
    if (isAllowedScope(scope)) {
      changelog.push(`- **${type}(${scope})**: ${match[4]}`);
      if (body) {
        // Append body indented
        changelog.push(body.split('\n').map(line => `  ${line}`).join('\n'));
      }
    }
  }

  if (changelog.length === 0) {
    changelog.push('- No public-facing framework changes in this release.');
  }

  const finalChangelog = `Release Update\n\n${changelog.join('\n')}\n`;
  
  const fs = require('fs');
  fs.writeFileSync('showcase-changelog.txt', finalChangelog);
  console.log('Changelog generated at showcase-changelog.txt');
}

run();
