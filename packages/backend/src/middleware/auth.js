const jwt = require('jsonwebtoken');

const { jwtSecret } = require('../config');
const logger = require('../logger');

const auth = (request, res, next) => {
  const token = request.headers.authorization;

  if (!token) {
    return res.status(401).json({ error: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token.split(' ', 2)[1], jwtSecret);

    request.user = decoded;
    next();
  } catch {
    logger.error('auth.invalid_token');
    res.status(401).json({ error: 'Failed to authenticate token' });
  }
};

module.exports = auth;
