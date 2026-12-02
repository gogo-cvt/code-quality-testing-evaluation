const bodyParser = require('body-parser');
const cors = require('cors');
const express = require('express');

const { port } = require('./config');
const db = require('./db/database');
const logger = require('./logger');
const productRoutes = require('./routes/productRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();

app.use(
  cors({
    allowedHeaders: ['Content-Type', 'Authorization'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    origin: '*'
  })
);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

app.use((request, res, next) => {
  const startedAt = performance.now();
  res.once('finish', () => {
    logger.info('http.response', {
      durationMs: Math.round(performance.now() - startedAt),
      method: request.method,
      status: res.statusCode
    });
  });
  next();
});

// Routes setup
app.use('/api/auth', userRoutes);
app.use('/api', productRoutes);

app.use((error, req, res, next) => {
  if (res.headersSent) {
    return next(error);
  }
  logger.error('http.error');
  res.status(500).send('Something broke!');
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

if (require.main === module) {
  process.on('uncaughtException', () => {
    logger.error('process.uncaught_exception');
    process.exit(1);
  });

  process.on('unhandledRejection', () => {
    logger.error('process.unhandled_rejection');
    process.exit(1);
  });
}

// Start server only after the database is connected
const startServer = async () => {
  try {
    await db.connect();

    const server = app.listen(port, () => {
      logger.info('server.started', { port });
    });

    server.on('error', (err) => {
      logger.error('server.listen_error', { code: err.code });
      process.exit(1);
    });

    process.on('SIGTERM', () => {
      logger.info('server.shutdown');
      server.close(() => {
        db.closeConnection()
          .then(() => process.exit(0))
          .catch(() => process.exit(1));
      });
    });

    return server;
  } catch (error) {
    logger.error('server.start_error', { code: error.code });
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports.startServer = startServer;
