require('dotenv').config({ debug: true });

const fs = require('fs');
const path = require('path');

const envPath = path.join(process.cwd(), '.env');
console.log('Env path exists:', fs.existsSync(envPath));
console.log('Env file content:\n', fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : 'Not found');

const config = require('dotenv').config();
console.log('Parsed keys:', Object.keys(config.parsed || {}));
