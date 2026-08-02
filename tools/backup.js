const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const destination = path.join(projectRoot, 'backups', timestamp);
const includedNames = new Set([
  'appsscript.json',
  '.clasp.json',
  'package.json'
]);

fs.mkdirSync(destination, { recursive: true });
fs.readdirSync(projectRoot, { withFileTypes: true })
  .filter(entry => entry.isFile())
  .filter(entry => entry.name.endsWith('.gs') || includedNames.has(entry.name))
  .forEach(entry => {
    fs.copyFileSync(
      path.join(projectRoot, entry.name),
      path.join(destination, entry.name)
    );
  });

console.log(`Backup created: ${destination}`);
