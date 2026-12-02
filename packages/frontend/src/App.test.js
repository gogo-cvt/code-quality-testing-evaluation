import { fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import React from 'react';

import App from './App';

jest.mock('axios');

beforeEach(() => {
  window.history.replaceState({}, '', '/');
  axios.get.mockResolvedValue({ data: { data: [{ id: 1, name: 'Mouse', price: 25, stock: 3 }] } });
});

test('runs the login, authenticated navigation and logout flow with mocked HTTP calls', async () => {
  axios.post.mockResolvedValue({
    data: {
      token: 'token',
      user: { firstname: 'Alice', id: 1, lastname: 'Smith', username: 'alice' }
    }
  });
  render(<App />);
  fireEvent.change(await screen.findByPlaceholderText('Username'), { target: { value: 'alice' } });
  fireEvent.change(screen.getByPlaceholderText('Password'), { target: { value: 'Secret123' } });
  fireEvent.click(screen.getByRole('button', { name: 'Login' }));
  expect(await screen.findByRole('heading', { name: 'Mouse' })).toBeInTheDocument();
  expect(screen.getByRole('navigation')).toBeInTheDocument();
  expect(localStorage.getItem('token')).toBe('token');
  expect(axios.post).toHaveBeenCalledWith('http://localhost:3001/api/auth/login', {
    password: 'Secret123',
    username: 'alice'
  });
  fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
  expect(await screen.findByRole('heading', { name: 'Login' })).toBeInTheDocument();
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  expect(localStorage.getItem('token')).toBeNull();
  expect(localStorage.getItem('user')).toBeNull();
});

test('restores authenticated navigation and reacts to a storage event', async () => {
  localStorage.setItem('token', 'token');
  localStorage.setItem('user', JSON.stringify({ firstname: 'Alice' }));
  render(<App />);
  expect(await screen.findByRole('heading', { name: 'Mouse' })).toBeInTheDocument();
  expect(screen.getByRole('navigation')).toBeInTheDocument();
  localStorage.removeItem('token');
  fireEvent(window, new Event('storage'));
  expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
});

test('allows navigation from login to the registration form', async () => {
  render(<App />);
  fireEvent.click(await screen.findByRole('link', { name: 'Register' }));
  expect(screen.getByRole('heading', { name: 'Register' })).toBeInTheDocument();
  expect(screen.getByPlaceholderText('First Name')).toBeInTheDocument();
});
