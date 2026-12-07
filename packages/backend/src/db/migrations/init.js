const initDatabase = async (db) => {
  const run = (sql, params = []) =>
    new Promise((resolve, reject) => {
      db.run(sql, params, (err) => (err ? reject(err) : resolve()));
    });
  const get = (sql) =>
    new Promise((resolve, reject) => {
      db.get(sql, [], (err, result) => (err ? reject(err) : resolve(result)));
    });

  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      firstname TEXT,
      lastname TEXT,
      username TEXT UNIQUE,
      password TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME
    )
  `);
  await run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      price REAL DEFAULT 0,
      stock INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT (datetime('now')),
      updated_at DATETIME
    )
  `);

  const products = await get('SELECT COUNT(*) as count FROM products');
  if (products.count === 0) {
    for (const [name, price, stock] of [
      ['Laptop', 999.99, 10],
      ['Smartphone', 499.99, 15],
      ['Headphones', 79.99, 20]
    ]) {
      await run('INSERT INTO products (name, price, stock) VALUES (?, ?, ?)', [name, price, stock]);
    }
  }
};

module.exports = initDatabase;
