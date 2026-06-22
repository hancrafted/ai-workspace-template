const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

function isMatch(filePath, patterns) {
  const includes = patterns.filter(p => !p.startsWith('!'));
  const excludes = patterns.filter(p => p.startsWith('!')).map(p => p.slice(1).trim());
  
  // Check excludes first
  for (const pattern of excludes) {
    if (pattern.endsWith('**')) {
      const prefix = pattern.slice(0, -2);
      if (filePath.startsWith(prefix)) return false;
    } else {
      if (filePath === pattern || filePath.startsWith(pattern + '/')) return false;
    }
  }

  // Then includes
  for (const pattern of includes) {
    if (pattern.endsWith('**')) {
      const prefix = pattern.slice(0, -2);
      if (filePath.startsWith(prefix)) return true;
    } else if (pattern.includes('*')) {
      const regex = new RegExp('^' + pattern.replace(/\*/g, '[^/]+') + '$');
      if (regex.test(filePath)) return true;
    } else {
      if (filePath === pattern) return true;
      if (filePath.startsWith(pattern + '/')) return true; // Directory match
    }
  }
  return false;
}

function run() {
  const includeContent = fs.readFileSync('.showcaseinclude', 'utf8');
  const patterns = includeContent.split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'));

  const destDir = process.argv[2] || '/tmp/showcase-public';
  console.log(`Copying files to ${destDir} based on .showcaseinclude...`);

  // Create dest
  fs.mkdirSync(destDir, { recursive: true });

  // Walk directory
  function walk(dir) {
    const files = fs.readdirSync(dir);
    for (const file of files) {
      if (file === '.git' || file === 'node_modules') continue;
      
      const fullPath = path.join(dir, file);
      const relativePath = path.relative('.', fullPath);
      
      const stat = fs.statSync(fullPath);
      
      if (stat.isDirectory()) {
        walk(fullPath);
      } else {
        if (isMatch(relativePath, patterns)) {
          const targetPath = path.join(destDir, relativePath);
          fs.mkdirSync(path.dirname(targetPath), { recursive: true });
          
          if (file.endsWith('.md')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            content = content.replace(/<!--\s*showcase-ignore-start\s*-->[\s\S]*?<!--\s*showcase-ignore-end\s*-->\n?/g, '');
            fs.writeFileSync(targetPath, content);
          } else {
            fs.copyFileSync(fullPath, targetPath);
          }
        }
      }
    }
  }

  walk('.');
  
  // Overlay stubs
  if (fs.existsSync('.showcase-stubs')) {
    console.log('Overlaying .showcase-stubs...');
    execSync(`cp -a .showcase-stubs/* ${destDir}/`);
    // Copy hidden files/dirs from stubs as well
    try { execSync(`cp -a .showcase-stubs/.[!.]* ${destDir}/ 2>/dev/null`); } catch (e) {}
  }
  
  console.log('Copy complete.');
}

run();
