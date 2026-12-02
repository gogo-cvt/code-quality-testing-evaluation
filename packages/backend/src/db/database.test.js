const bcrypt = require('bcryptjs');

const db = require('./database');

const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.getDb().all(sql, params, (error, rows) => (error ? reject(error) : resolve(rows)));
  });

const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.getDb().run(sql, params, function (error) {
      // eslint-disable-next-line unicorn/no-this-outside-of-class -- SQLite provides statement metadata via this.
      error ? reject(error) : resolve({ changes: this.changes, id: this.lastID });
    });
  });

beforeEach(async () => {
  jest.spyOn(console, 'log').mockImplementation(() => {});
  await db.connect(':memory:');
});

afterEach(async () => {
  await db.closeConnection();
  jest.restoreAllMocks();
});

test('waits until tables and sample data are ready', async () => {
  const users = await all('SELECT * FROM users');
  const products = await all('SELECT * FROM products');
  expect(users).toHaveLength(1);
  expect(users[0].username).toBe('admin');
  expect(bcrypt.compareSync('admin123', users[0].password)).toBe(true);
  expect(products.map((product) => product.name)).toEqual(['Laptop', 'Smartphone', 'Headphones']);
});

test('reuses the connection and supports insert, read, update and delete', async () => {
  expect(await db.connect(':memory:')).toBe(db.getDb());
  const created = await run('INSERT INTO products (name, price, stock) VALUES (?, ?, ?)', ['Mouse', 25, 0]);
  expect(await all('SELECT name, price, stock FROM products WHERE id = ?', [created.id])).toEqual([
    { name: 'Mouse', price: 25, stock: 0 }
  ]);
  const updated = await run('UPDATE products SET stock = ? WHERE id = ?', [12, created.id]);
  expect(updated.changes).toBe(1);
  const [product] = await all('SELECT stock FROM products WHERE id = ?', [created.id]);
  expect(product.stock).toBe(12);
  await run('DELETE FROM products WHERE id = ?', [created.id]);
  expect(await all('SELECT * FROM products WHERE id = ?', [created.id])).toEqual([]);
});

test('enforces unique usernames', async () => {
  await run('INSERT INTO users (username) VALUES (?)', ['duplicate']);
  await expect(run('INSERT INTO users (username) VALUES (?)', ['duplicate'])).rejects.toThrow(/UNIQUE/);
});

test('clears the connection on close and tolerates repeated closes', async () => {
  await db.closeConnection();
  expect(() => db.getDb()).toThrow('Database not connected');
  await expect(db.closeConnection()).resolves.toBeUndefined();
});
