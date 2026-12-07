const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const db = require('../db/database');
const products = require('./productController');
const users = require('./userController');

jest.mock('../db/database');
jest.mock('bcryptjs');
jest.mock('jsonwebtoken');

let database;
let res;
const databaseError = new Error('Database unavailable');

beforeEach(() => {
  database = { all: jest.fn(), get: jest.fn(), run: jest.fn() };
  db.getDb.mockReturnValue(database);
  res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
});

afterEach(() => jest.restoreAllMocks());

function expectLoggedError(action) {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  action();
  expect(log).toHaveBeenCalled();
}

describe('product controllers', () => {
  test('lists products with price statistics', async () => {
    database.all.mockImplementation((sql, params, callback) => callback(null, [{ id: 1, price: 20 }]));
    database.get.mockImplementation((sql, params, callback) => {
      callback(null, sql.includes('COUNT') ? { total: 1 } : { avg: 20 });
    });
    products.getAllProducts({}, res);
    await new Promise(setImmediate);
    expect(res.json).toHaveBeenCalledWith({
      data: [{ avgPrice: 20, cheaperCount: 1, id: 1, price: 20 }],
      message: 'success'
    });
    expect(database.get).toHaveBeenCalledWith(expect.stringContaining('price <= ?'), [20], expect.any(Function));
  });

  test('keeps the list available if optional statistics fail', async () => {
    database.all.mockImplementation((sql, params, callback) => callback(null, [{ id: 1, price: 20 }]));
    database.get.mockImplementation((sql, params, callback) => callback(databaseError));
    products.getAllProducts({}, res);
    await new Promise(setImmediate);
    expect(res.json).toHaveBeenCalledWith({ data: [{ id: 1, price: 20 }], message: 'success' });
  });

  test('reports a failed product query', () => {
    database.all.mockImplementation((sql, params, callback) => callback(databaseError));
    products.getAllProducts({}, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: databaseError.message });
  });

  test('creates a product using bound parameters', () => {
    database.run.mockImplementation((sql, params, callback) => callback.call({ lastID: 7 }, null));
    const product = { name: 'Keyboard', price: 30, stock: 5 };
    products.createProduct({ body: product }, res);
    expect(database.run).toHaveBeenCalledWith(
      expect.stringContaining('VALUES (?, ?, ?)'),
      ['Keyboard', 30, 5],
      expect.any(Function)
    );
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ id: 7, ...product });
  });

  test('reports a failed product insertion', () => {
    database.run.mockImplementation((sql, params, callback) => callback(databaseError));
    const product = { name: 'Keyboard', price: 30, stock: 5 };
    expectLoggedError(() => products.createProduct({ body: product }, res));
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Error creating product' });
  });

  test('gets a product by its bound identifier', () => {
    database.get.mockImplementation((sql, params, callback) => callback(null, { id: 2, name: 'Mouse' }));
    products.getProduct({ params: { id: '2' } }, res);
    expect(database.get).toHaveBeenCalledWith(expect.any(String), ['2'], expect.any(Function));
    expect(res.json).toHaveBeenCalledWith({ data: { id: 2, name: 'Mouse' }, message: 'success' });
  });

  test('reports a failed product lookup', () => {
    database.get.mockImplementation((sql, params, callback) => callback(databaseError));
    products.getProduct({ params: { id: '2' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ error: databaseError.message });
  });

  test.each([
    [null, 1, 200, { success: true }],
    [null, 0, 404, { error: 'Product not found' }],
    [databaseError, 0, 500, { error: 'Failed to update stock' }]
  ])('handles stock updates: error=%s changes=%s', (error, changes, status, body) => {
    database.run.mockImplementation((sql, params, callback) => callback.call({ changes }, error));
    products.updateStock({ body: { stock: 0 }, params: { id: '3' } }, res);
    expect(database.run).toHaveBeenCalledWith(expect.any(String), [0, '3'], expect.any(Function));
    if (status !== 200) expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledWith(body);
  });
});

describe('user controllers', () => {
  test('hashes passwords and signs a token after registration', () => {
    bcrypt.hashSync.mockReturnValue('hashed-password');
    jwt.sign.mockReturnValue('signed-token');
    database.run.mockImplementation((sql, params, callback) => callback.call({ lastID: 4 }, null));
    users.registerUser(
      { body: { firstname: 'Alice', lastname: 'Test', password: 'Secret123', username: 'alice' } },
      res
    );
    expect(bcrypt.hashSync).toHaveBeenCalledWith('Secret123', 10);
    expect(database.run).toHaveBeenCalledWith(
      expect.any(String),
      ['alice', 'hashed-password', 'Alice', 'Test'],
      expect.any(Function)
    );
    expect(jwt.sign).toHaveBeenCalledWith({ id: 4 }, expect.any(String), { expiresIn: 86_400 });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({ auth: true, token: 'signed-token' });
  });

  test('reports registration database errors', () => {
    bcrypt.hashSync.mockReturnValue('hash');
    database.run.mockImplementation((sql, params, callback) => callback(databaseError));
    expectLoggedError(() => users.registerUser({ body: { password: 'Secret123' } }, res));
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Error creating user' });
  });

  test.each([
    [databaseError, undefined, 500, { error: 'Error on the server.' }],
    [null, undefined, 404, { error: 'No user found.' }],
    [null, { password: 'hash' }, 401, { auth: false, token: null }]
  ])('rejects unsuccessful logins: error=%s user=%s', (error, user, status, body) => {
    bcrypt.compareSync.mockReturnValue(false);
    database.get.mockImplementation((sql, params, callback) => callback(error, user));
    users.loginUser({ body: { password: 'wrong', username: 'alice' } }, res);
    expect(res.status).toHaveBeenCalledWith(status);
    expect(res.json).toHaveBeenCalledWith(body);
  });

  test('returns a token and public user details on login', () => {
    const user = { firstname: 'Alice', id: 4, lastname: 'Test', password: 'hash', username: 'alice' };
    database.get.mockImplementation((sql, params, callback) => callback(null, user));
    bcrypt.compareSync.mockReturnValue(true);
    jwt.sign.mockReturnValue('token');
    users.loginUser({ body: { password: 'Secret123', username: 'alice' } }, res);
    expect(bcrypt.compareSync).toHaveBeenCalledWith('Secret123', 'hash');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      auth: true,
      token: 'token',
      user: {
        firstname: 'Alice',
        id: 4,
        lastname: 'Test',
        username: 'alice'
      }
    });
  });

  test('lists public user fields', () => {
    const list = [{ id: 1, username: 'alice' }];
    database.all.mockImplementation((sql, params, callback) => callback(null, list));
    users.getAllUsers({}, res);
    expect(database.all.mock.calls[0][0]).not.toMatch(/password/);
    expect(res.json).toHaveBeenCalledWith(list);
  });

  test('reports failed user list queries', () => {
    database.all.mockImplementation((sql, params, callback) => callback(databaseError));
    expectLoggedError(() => users.getAllUsers({}, res));
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: 'Error getting users' });
  });

  test('compares usernames case-insensitively and excludes distant matches', () => {
    database.all.mockImplementation((sql, params, callback) =>
      callback(null, [{ username: 'Alice' }, { username: 'alixe' }, { username: 'zzzzz' }])
    );
    users.findSimilarUsernames({}, res);
    expect(res.json).toHaveBeenCalledWith({
      similar: [{ distance: 1, user1: 'Alice', user2: 'alixe' }],
      totalComparisons: 3
    });
  });

  test('handles an empty username list', () => {
    database.all.mockImplementation((sql, params, callback) => callback(null, []));
    users.findSimilarUsernames({}, res);
    const result = res.json.mock.calls[0][0];
    expect(result.similar).toEqual([]);
    expect(result.totalComparisons === 0).toBe(true);
  });

  test('reports failed username comparisons', () => {
    database.all.mockImplementation((sql, params, callback) => callback(databaseError));
    users.findSimilarUsernames({}, res);
    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({ error: databaseError.message });
  });
});
