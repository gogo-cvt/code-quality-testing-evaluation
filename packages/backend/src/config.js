const dotenv = require('dotenv');
const path = require('node:path');

if (process.env.NODE_ENV !== 'test') {
  dotenv.config({ path: path.resolve(__dirname, '../.env'), quiet: true });
}

const jwtSecret = process.env.JWT_SECRET?.trim();
if (!jwtSecret) {
  throw new Error('JWT_SECRET is required. Set it in the environment or in packages/backend/.env.');
}

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65_535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const logLevel = process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'test' ? 'error' : 'info');
if (!['error', 'info'].includes(logLevel)) {
  throw new Error('LOG_LEVEL must be info or error.');
}

module.exports = { jwtSecret, logLevel, port };
