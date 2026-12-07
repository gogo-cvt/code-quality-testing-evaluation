import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import sqlite3Package from 'sqlite3';

import { initDatabase } from './migrations/init.js';

const sqlite3 = sqlite3Package.verbose();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let database;

const DB_PATH = path.join(__dirname, '..', 'database.sqlite');

const connect = async () => {
  if (database) {
    return database;
  }

  return new Promise((resolve, reject) => {
    try {
      if (fs.existsSync(DB_PATH)) {
        const stats = fs.statSync(DB_PATH);
        console.log('Database file size:', stats.size, 'bytes');

        const files = fs.readdirSync(__dirname);
        console.log('Files in db directory:', files.length);
      }

      database = new sqlite3.Database(DB_PATH, async (error) => {
        if (error) {
          console.error('Error connecting to database:', error);
          reject(error);
          return;
        }

        console.log('Connected to SQLite database');

        try {
          await initDatabase(database);
          console.log('Database initialized');
          resolve(database);
        } catch (error) {
          console.error('Error initializing database:', error);
          reject(error);
        }
      });
    } catch (error) {
      console.error('Failed to create database connection:', error);
      reject(error);
    }
  });
};

// Get database instance - throws error if not connected
const getDatabase = () => {
  if (!database) {
    throw new Error('Database not connected. Call connect() first.');
  }
  return database;
};

const closeConnection = () => {
  return new Promise((resolve, reject) => {
    if (!database) {
      resolve();
      return;
    }

    database.close((error) => {
      if (error) {
        console.error('Error closing database:', error);
        reject(error);
        return;
      }
      database = undefined;
      resolve();
    });
  });
};

export { closeConnection, connect, getDatabase as getDb };