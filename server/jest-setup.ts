export {};
const fs = require('fs');
const path = require('path');
const { parseEnv } = require('util');

const envFilePath = path.join(__dirname, '.env.test');

if (fs.existsSync(envFilePath)) process.env = { ...parseEnv(fs.readFileSync(envFilePath, 'utf8')), ...process.env };
