const fs = require('fs');
const path = require('path');

const pkg = require('../package.json');
const target = path.resolve(__dirname, '..', '.env');
const content = `REACT_APP_VERSION=${pkg.version}\n`;

fs.writeFileSync(target, content);
console.log(`[generate-version-env] REACT_APP_VERSION=${pkg.version}`);
