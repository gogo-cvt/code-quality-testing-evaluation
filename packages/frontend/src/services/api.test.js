import axios from 'axios';

import { createProduct, getProducts, getUsers, loginUser, logout, registerUser } from './api';

jest.mock('axios');

test('posts credentials and stores the login session', async () => {
  const data = { token: 'token', user: { id: 1, username: 'alice' } };
  axios.post.mockResolvedValue({ data });
  await expect(loginUser('alice', 'Secret123')).resolves.toEqual(data);
  expect(axios.post).toHaveBeenCalledWith('http://localhost:3001/api/auth/login', {
    password: 'Secret123',
    username: 'alice'
  });
  expect(localStorage.getItem('token')).toBe('token');
  expect(JSON.parse(localStorage.getItem('user'))).toEqual(data.user);
});

test('forwards a login API error without saving a token', async () => {
  axios.post.mockRejectedValue({ response: { data: { error: 'Invalid credentials' } } });
  await expect(loginUser('alice', 'wrong')).rejects.toEqual({ error: 'Invalid credentials' });
  expect(localStorage.getItem('token')).toBeNull();
});

test('registers a user and stores the returned token', async () => {
  const user = { firstname: 'Alice', lastname: 'Smith', password: 'Secret123', username: 'alice' };
  axios.post.mockResolvedValue({ data: { token: 'registration-token' } });
  await expect(registerUser(user)).resolves.toEqual({ token: 'registration-token' });
  expect(axios.post).toHaveBeenCalledWith('http://localhost:3001/api/auth/register', user);
  expect(localStorage.getItem('token')).toBe('registration-token');
});

test('forwards registration failures', async () => {
  const error = new Error('Unavailable');
  axios.post.mockRejectedValue(error);
  await expect(registerUser({})).rejects.toBe(error);
  expect(localStorage.getItem('token')).toBeNull();
});

test('loads users with an authorization header', async () => {
  localStorage.setItem('token', 'token');
  axios.get.mockResolvedValue({ data: [{ id: 1, username: 'alice' }] });
  await expect(getUsers()).resolves.toEqual([{ id: 1, username: 'alice' }]);
  expect(axios.get).toHaveBeenCalledWith('http://localhost:3001/api/auth/users', {
    headers: { Authorization: 'Bearer token' }
  });
});

test('computes product price comparisons, including equal prices', async () => {
  localStorage.setItem('token', 'token');
  axios.get.mockResolvedValue({
    data: {
      data: [
        { id: 1, price: 20 },
        { id: 2, price: 10 },
        { id: 3, price: 10 }
      ]
    }
  });
  await expect(getProducts()).resolves.toEqual([
    { id: 1, isCheapest: false, moreExpensiveCount: 0, price: 20 },
    { id: 2, isCheapest: true, moreExpensiveCount: 1, price: 10 },
    { id: 3, isCheapest: true, moreExpensiveCount: 1, price: 10 }
  ]);
  expect(axios.get).toHaveBeenCalledWith('http://localhost:3001/api/products', {
    headers: { Authorization: 'Bearer token' }
  });
});

test('returns an empty product list', async () => {
  axios.get.mockResolvedValue({ data: { data: [] } });
  await expect(getProducts()).resolves.toEqual([]);
});

test('falls back to an empty list and logs product loading errors', async () => {
  const error = new Error('Unavailable');
  const log = jest.spyOn(console, 'error').mockImplementation(() => {});
  axios.get.mockRejectedValue(error);
  await expect(getProducts()).resolves.toEqual([]);
  expect(log).toHaveBeenCalledWith('Error fetching products:', error);
});

test('creates a product with authentication', async () => {
  localStorage.setItem('token', 'token');
  const product = { name: 'Mouse', price: 25, stock: 3 };
  axios.post.mockResolvedValue({ data: { id: 1, ...product } });
  await expect(createProduct(product)).resolves.toEqual({ id: 1, ...product });
  expect(axios.post).toHaveBeenCalledWith('http://localhost:3001/api/products', product, {
    headers: { Authorization: 'Bearer token' }
  });
});

test('clears authentication on logout', () => {
  localStorage.setItem('token', 'token');
  localStorage.setItem('user', '{}');
  logout();
  expect(localStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem('user')).toBeNull();
});

test('preserves network errors when a login failure has no response object', async () => {
  const error = new Error('Offline');
  axios.post.mockRejectedValueOnce(error);
  await expect(loginUser('alice', 'password')).rejects.toBe(error);
});
