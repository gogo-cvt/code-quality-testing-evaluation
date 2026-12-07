const sqlite3 = require('sqlite3').verbose();
const path = require('node:path');

const logger = require('../logger');
const initDatabase = require('./migrations/init');

let db;

const DB_PATH = path.join(__dirname, '..', '..', 'database.sqlite');

const connect = async (dbPath = DB_PATH) => {
  if (db) {
    return db;
  }

  return new Promise((resolve, reject) => {
    try {
      db = new sqlite3.Database(dbPath, async (err) => {
        if (err) {
          logger.error('db.connect_error', { code: err.code });
          reject(err);
          return;
        }

        logger.info('db.connected');

        try {
          await initDatabase(db);
          logger.info('db.initialized');
          resolve(db);
        } catch (error) {
          logger.error('db.init_error', { code: error.code });
          reject(error);
        }
      });
    } catch (error) {
      logger.error('db.create_error', { code: error.code });
      reject(error);
    }
  });
};

// Get database instance - throws error if not connected
const getDb = () => {
  if (!db) {
    throw new Error('Database not connected. Call connect() first.');
  }
  return db;
};

const closeConnection = () => {
  return new Promise((resolve, reject) => {
    if (!db) {
      resolve();
      return;
    }

    db.close((err) => {
      if (err) {
        logger.error('db.close_error', { code: err.code });
        reject(err);
        return;
      }
      db = undefined;
      resolve();
    });
  });
};

module.exports = {
  closeConnection,
  connect,
  getDb
};
