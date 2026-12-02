const jwt = require('jsonwebtoken');

const auth = require('./auth');
const secret = 'your-super-secret-key-that-should-not-be-hardcoded';

test('attaches a verified user and continues the request', () => {
  const token = jwt.sign({ id: 42 }, secret, { expiresIn: 60 });
  const req = { headers: { authorization: `Bearer ${token}` } };
  const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
  const next = jest.fn();
  auth(req, res, next);
  expect(req.user.id).toBe(42);
  expect(next).toHaveBeenCalledTimes(1);
  expect(res.status).not.toHaveBeenCalled();
});

test.each([
  [undefined, 'No token provided'],
  ['Bearer invalid', 'Failed to authenticate token'],
  ['Bearer', 'Failed to authenticate token'],
  [`Bearer ${jwt.sign({ id: 1 }, 'wrong-secret')}`, 'Failed to authenticate token'],
  [`Bearer ${jwt.sign({ id: 1 }, secret, { expiresIn: -1 })}`, 'Failed to authenticate token']
])('rejects missing, malformed, expired and forged tokens: %s', (authorization, error) => {
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const req = { headers: { authorization } };
    const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
    const next = jest.fn();
    auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ error });
    expect(next).not.toHaveBeenCalled();
    expect(req.user).toBeUndefined();
  } finally {
    log.mockRestore();
  }
});
