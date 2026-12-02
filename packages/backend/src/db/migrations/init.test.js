const sqlite3 = require('sqlite3');

const initDatabase = require('./init');

test('is idempotent and keeps existing data', async () => {
  const db = new sqlite3.Database(':memory:');
  const all = (sql) =>
    new Promise((resolve, reject) => db.all(sql, [], (error, rows) => (error ? reject(error) : resolve(rows))));
  try {
    await initDatabase(db);
    await initDatabase(db);
    const users = await all('SELECT * FROM users');
    expect(users.map((user) => user.username)).toEqual(['admin']);
    expect(await all('SELECT * FROM products')).toHaveLength(3);
  } finally {
    await new Promise((resolve, reject) => db.close((error) => (error ? reject(error) : resolve())));
  }
});

test('rejects table creation errors', async () => {
  const error = new Error('Cannot create table');
  const db = { run: jest.fn((sql, params, callback) => callback(error)) };
  await expect(initDatabase(db)).rejects.toBe(error);
});

test('rejects sample-data lookup errors', async () => {
  const error = new Error('Cannot read users');
  const db = {
    get: jest.fn((sql, params, callback) => callback(error)),
    run: jest.fn((sql, params, callback) => callback(null))
  };
  await expect(initDatabase(db)).rejects.toBe(error);
});
