const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const { jwtSecret } = require('./config');
const db = require('./db/database');
const app = require('./server');

let token;
const run = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.getDb().run(sql, params, (error) => (error ? reject(error) : resolve()));
  });
const all = (sql, params = []) =>
  new Promise((resolve, reject) => {
    db.getDb().all(sql, params, (error, rows) => (error ? reject(error) : resolve(rows)));
  });

beforeAll(async () => {
  const log = jest.spyOn(console, 'log').mockImplementation(() => {});
  try {
    await db.connect(':memory:');
  } finally {
    log.mockRestore();
  }
});
beforeEach(async () => {
  await run('DELETE FROM products');
  await run('DELETE FROM users');
  token = jwt.sign({ id: 1 }, jwtSecret, { expiresIn: 60 });
});
afterEach(() => jest.restoreAllMocks());
afterAll(() => db.closeConnection());

test('registers, hashes passwords, logs in and lists only public user data', async () => {
  const user = { firstname: 'Alice', lastname: 'Smith', password: 'Secret123', username: 'alice' };
  const registration = await request(app).post('/api/auth/register').send(user).expect(201);
  expect(registration.body).toEqual({ auth: true, token: expect.any(String) });
  const [stored] = await all('SELECT * FROM users WHERE username = ?', ['alice']);
  expect(stored.password).not.toBe(user.password);
  expect(bcrypt.getRounds(stored.password)).toBe(10);
  expect(bcrypt.compareSync(user.password, stored.password)).toBe(true);
  const login = await request(app)
    .post('/api/auth/login')
    .send({ password: user.password, username: 'alice' })
    .expect(200);
  expect(login.body.user).toMatchObject({ firstname: 'Alice', lastname: 'Smith', username: 'alice' });
  expect(login.body.user).not.toHaveProperty('password');
  const list = await request(app).get('/api/auth/users').set('Authorization', `Bearer ${login.body.token}`).expect(200);
  expect(list.body).toHaveLength(1);
  expect(list.body[0].username).toBe('alice');
  expect(list.body[0]).not.toHaveProperty('password');
});

test('rejects an unknown user and a wrong password', async () => {
  await request(app).post('/api/auth/login').send({ password: 'wrong', username: 'unknown' }).expect(404);
  await request(app).post('/api/auth/register').send({ password: 'Secret123', username: 'alice' }).expect(201);
  const response = await request(app)
    .post('/api/auth/login')
    .send({ password: 'wrong', username: 'alice' })
    .expect(401);
  expect(response.body).toEqual({ auth: false, token: null });
});

test.each([undefined, 123, 'short', ' '.repeat(8), 'é'.repeat(37)])(
  'rejects invalid registration passwords without creating an account',
  async (password) => {
    await request(app).post('/api/auth/register').send({ password, username: 'alice' }).expect(400);
    expect(await all('SELECT id FROM users')).toEqual([]);
  }
);

test('accepts a password at the bcrypt byte limit and rejects an overlong login', async () => {
  const password = 'é'.repeat(36);
  await request(app).post('/api/auth/register').send({ password, username: 'alice' }).expect(201);
  await request(app).post('/api/auth/login').send({ password, username: 'alice' }).expect(200);
  await request(app)
    .post('/api/auth/login')
    .send({ password: `${password}a`, username: 'alice' })
    .expect(400);
});

test('reports a duplicate registration', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  const user = { password: 'Secret123', username: 'alice' };
  await request(app).post('/api/auth/register').send(user).expect(201);
  const response = await request(app).post('/api/auth/register').send(user).expect(500);
  expect(response.body.error).toBe('Error creating user');
  expect(log).toHaveBeenCalled();
});

test.each(['/api/products', '/api/products/1', '/api/auth/users', '/api/auth/similar-usernames'])(
  'protects GET %s without a token',
  async (path) => {
    const response = await request(app).get(path).expect(401);
    expect(response.body).toEqual({ error: 'No token provided' });
  }
);

test('protects write endpoints and rejects forged tokens', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  await request(app).post('/api/products').send({ name: 'Mouse' }).expect(401);
  await request(app).patch('/api/products/1/stock').send({ stock: 2 }).expect(401);
  await request(app).get('/api/products').set('Authorization', 'Bearer forged').expect(401);
  expect(log).toHaveBeenCalled();
});

test('creates, reads and updates products with real SQLite queries', async () => {
  const auth = `Bearer ${token}`;
  const product = { name: 'Mouse', price: 25, stock: 0 };
  const created = await request(app).post('/api/products').set('Authorization', auth).send(product).expect(201);
  expect(created.body).toMatchObject({ ...product, id: expect.any(Number) });
  const id = created.body.id;
  const list = await request(app).get('/api/products').set('Authorization', auth).expect(200);
  expect(list.body.data).toEqual([expect.objectContaining({ ...product, avgPrice: 25, cheaperCount: 1 })]);
  const detail = await request(app).get(`/api/products/${id}`).set('Authorization', auth).expect(200);
  expect(detail.body.data).toMatchObject(product);
  await request(app).patch(`/api/products/${id}/stock`).set('Authorization', auth).send({ stock: 8 }).expect(200);
  const [updated] = await all('SELECT stock FROM products WHERE id = ?', [id]);
  expect(updated.stock).toBe(8);
  await request(app).patch('/api/products/999999/stock').set('Authorization', auth).send({ stock: 8 }).expect(404);
});

test('returns an empty product list', async () => {
  const response = await request(app).get('/api/products').set('Authorization', `Bearer ${token}`).expect(200);
  expect(response.body).toEqual({ data: [], message: 'success' });
});

test.each([
  [{ price: -1 }, 'Price must be a non-negative number'],
  [{ price: ' ' }, 'Price must be a non-negative number'],
  [{ stock: -1 }, 'Stock must be a non-negative integer'],
  [{ stock: 1.5 }, 'Stock must be a non-negative integer'],
  [{ name: ' ' }, 'Product name is required']
])('rejects invalid product fields %j', async (fields, message) => {
  const response = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Mouse', price: 25, stock: 2, ...fields })
    .expect(400);
  expect(response.body).toEqual({ error: message });
  expect(await all('SELECT id FROM products')).toEqual([]);
});

test('accepts numeric form values and rejects a negative stock update', async () => {
  const auth = `Bearer ${token}`;
  const created = await request(app)
    .post('/api/products')
    .set('Authorization', auth)
    .send({ name: 'Mouse', price: '25.50', stock: '0' })
    .expect(201);
  const { id } = created.body;
  await request(app).patch(`/api/products/${id}/stock`).set('Authorization', auth).send({ stock: -1 }).expect(400);
  expect(await all('SELECT price, stock FROM products WHERE id = ?', [id])).toEqual([{ price: 25.5, stock: 0 }]);
});

test('finds similar usernames through the authenticated endpoint', async () => {
  await run('INSERT INTO users (username) VALUES (?)', ['alice']);
  await run('INSERT INTO users (username) VALUES (?)', ['alixe']);
  const response = await request(app)
    .get('/api/auth/similar-usernames')
    .set('Authorization', `Bearer ${token}`)
    .expect(200);
  expect(response.body).toEqual({ similar: [{ distance: 1, user1: 'alice', user2: 'alixe' }], totalComparisons: 1 });
});

test('returns CORS headers and handles unknown paths', async () => {
  const response = await request(app).get('/unknown').expect(404);
  expect(response.body).toEqual({ error: 'Not found' });
  expect(response.headers['access-control-allow-origin']).toBe('*');
});

test('uses the product router error handler for unexpected failures', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(db, 'getDb').mockImplementation(() => {
    throw new Error('Connection lost');
  });
  const response = await request(app).get('/api/products').set('Authorization', `Bearer ${token}`).expect(500);
  expect(response.body).toEqual({ error: 'Something went wrong!' });
  expect(log).toHaveBeenCalled();
});

test('uses the app error handler for malformed JSON', async () => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  const response = await request(app)
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{invalid')
    .expect(500);
  expect(response.text).toBe('Something broke!');
  expect(log).toHaveBeenCalled();
});

test('returns 404 when reading a product that does not exist', async () => {
  const response = await request(app).get('/api/products/999999').set('Authorization', `Bearer ${token}`).expect(404);
  expect(response.body).toEqual({ error: 'Product not found' });
});
