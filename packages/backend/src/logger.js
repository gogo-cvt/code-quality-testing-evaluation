const { logLevel } = require('./config');

const write = (level, event, details) => {
  const entry = JSON.stringify({ details, event, level, timestamp: new Date().toISOString() });
  if (level === 'error') {
    console.error(entry);
  } else if (logLevel === 'info') {
    console.info(entry);
  }
};

module.exports = {
  error: (event, details) => write('error', event, details),
  info: (event, details) => write('info', event, details)
};
