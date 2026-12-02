const request = require('supertest');

const originalEnvironment = process.env;

beforeEach(() => {
  jest.resetModules();
  process.env = { ...originalEnvironment };
  delete process.env.PORT;
  delete process.env.LOG_LEVEL;
});

afterEach(() => {
  process.env = originalEnvironment;
});

test('defaults to the usual port and suppresses informational logs in Jest', () => {
  expect(require('./config')).toMatchObject({ logLevel: 'error', port: 3001 });
});

test('validates required environment variables', () => {
  delete process.env.JWT_SECRET;
  expect(() => require('./config')).toThrow('JWT_SECRET is required');

  process.env.JWT_SECRET = 'local-config-test-key';
  process.env.PORT = 'invalid';
  expect(() => require('./config')).toThrow('PORT must be an integer');

  process.env.PORT = '4100';
  process.env.LOG_LEVEL = 'verbose';
  expect(() => require('./config')).toThrow('LOG_LEVEL must be info or error');
});

test('logs request metadata without including credentials or query values', async () => {
  process.env.LOG_LEVEL = 'info';
  const info = jest.spyOn(console, 'info').mockImplementation(() => {});
  try {
    const app = require('./server');
    await request(app)
      .post('/unknown?value=test-query-value')
      .set('Authorization', 'Bearer test-token-value')
      .send({ password: 'test-password-value' })
      .expect(404);
    expect(info).toHaveBeenCalledTimes(1);
    expect(JSON.parse(info.mock.calls[0][0])).toEqual({
      details: { durationMs: expect.any(Number), method: 'POST', status: 404 },
      event: 'http.response',
      level: 'info',
      timestamp: expect.any(String)
    });
  } finally {
    info.mockRestore();
  }
});
