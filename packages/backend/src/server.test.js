const db = require('./db/database');
const app = require('./server');
jest.mock('./db/database', () => ({ closeConnection: jest.fn(), connect: jest.fn() }));

let server;
let listeners;
let exit;
beforeEach(() => {
  server = { close: jest.fn((callback) => callback()), on: jest.fn() };
  listeners = {};
  jest.spyOn(process, 'on').mockImplementation((event, callback) => {
    listeners[event] = callback;
    return process;
  });
  exit = jest.spyOn(process, 'exit').mockImplementation(() => {});
  jest.spyOn(console, 'log').mockImplementation(() => {});
  jest.spyOn(console, 'info').mockImplementation(() => {});
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(app, 'listen').mockImplementation((port, callback) => {
    callback();
    return server;
  });
  db.connect.mockResolvedValue({});
  db.closeConnection.mockResolvedValue();
});
afterEach(() => jest.restoreAllMocks());

test('connects the database before listening', async () => {
  expect(await app.startServer()).toBe(server);
  expect(db.connect).toHaveBeenCalledTimes(1);
  expect(app.listen).toHaveBeenCalledWith(Number(process.env.PORT ?? 3001), expect.any(Function));
  expect(db.connect.mock.invocationCallOrder[0]).toBeLessThan(app.listen.mock.invocationCallOrder[0]);
  expect(server.on).toHaveBeenCalledWith('error', expect.any(Function));
  expect(exit).not.toHaveBeenCalled();
});

test('exits on a failed database connection', async () => {
  const error = new Error('Database unavailable');
  db.connect.mockRejectedValue(error);
  await app.startServer();
  expect(app.listen).not.toHaveBeenCalled();
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining('server.start_error'));
  expect(exit).toHaveBeenCalledWith(1);
});

test('handles a server listening error', async () => {
  await app.startServer();
  const error = new Error('Port in use');
  server.on.mock.calls.find(([event]) => event === 'error')[1](error);
  expect(console.error).toHaveBeenCalledWith(expect.stringContaining('server.listen_error'));
  expect(exit).toHaveBeenCalledWith(1);
});

test.each([false, true])('closes the HTTP server and database on SIGTERM: failure=%s', async (failure) => {
  if (failure) db.closeConnection.mockRejectedValue(new Error('Cannot close database'));
  await app.startServer();
  listeners.SIGTERM();
  await new Promise(setImmediate);
  expect(server.close).toHaveBeenCalledTimes(1);
  expect(db.closeConnection).toHaveBeenCalledTimes(1);
  expect(exit).toHaveBeenCalledWith(failure ? 1 : 0);
});
