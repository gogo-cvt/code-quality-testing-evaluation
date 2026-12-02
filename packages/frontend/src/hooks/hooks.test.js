import { act, renderHook, screen } from '@testing-library/react';
import axios from 'axios';
import React from 'react';
import { MemoryRouter, useLocation } from 'react-router-dom';

import { useApi } from './useApi';
import { useAuth } from './useAuth';

jest.mock('axios');

// React Testing Library supplies the wrapper children.
// eslint-disable-next-line react/prop-types
function AuthWrapper({ children }) {
  return (
    <MemoryRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      {children}
      <CurrentPath />
    </MemoryRouter>
  );
}
function CurrentPath() {
  return <p data-testid="current-path">{useLocation().pathname}</p>;
}

describe('authentication hook', () => {
  test('restores a stored session', () => {
    const user = { id: 1, username: 'alice' };
    localStorage.setItem('token', 'token');
    localStorage.setItem('user', JSON.stringify(user));
    const { result } = renderHook(useAuth, { wrapper: AuthWrapper });
    expect(result.current.user).toEqual(user);
    expect(result.current.loading).toBe(false);
  });

  test.each(['none', 'token', 'user'])('does not authenticate an incomplete session: %s', (part) => {
    if (part === 'token') localStorage.setItem('token', 'token');
    if (part === 'user') localStorage.setItem('user', '{}');
    const { result } = renderHook(useAuth, { wrapper: AuthWrapper });
    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  test('ignores a malformed stored user', () => {
    localStorage.setItem('token', 'token');
    localStorage.setItem('user', '{bad json');
    const { result } = renderHook(useAuth, { wrapper: AuthWrapper });
    expect(result.current.user).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  test('logs in, saves the session, logs out and navigates', () => {
    const user = { id: 1, username: 'alice' };
    const { result } = renderHook(useAuth, { wrapper: AuthWrapper });
    act(() => result.current.login('token', user));
    expect(result.current.user).toEqual(user);
    expect(localStorage.getItem('token')).toBe('token');
    expect(JSON.parse(localStorage.getItem('user'))).toEqual(user);
    act(() => result.current.logout());
    expect(result.current.user).toBeNull();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(screen.getByTestId('current-path')).toHaveTextContent('/login');
  });

  test('reports unavailable local storage', () => {
    const error = new Error('Storage unavailable');
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw error;
    });
    const { result } = renderHook(useAuth, { wrapper: AuthWrapper });
    act(() => result.current.login('token', { id: 1 }));
    expect(result.current.user).toBeNull();
    expect(log).toHaveBeenCalledWith('Failed to save auth data:', error);
  });
});

describe('API hook', () => {
  test('tracks pending requests and preserves custom headers with authentication', async () => {
    localStorage.setItem('token', 'token');
    let resolve;
    axios.mockReturnValue(
      new Promise((done) => {
        resolve = done;
      })
    );
    const { result } = renderHook(useApi);
    let request;
    act(() => {
      request = result.current.request({ headers: { 'X-Trace': 'trace' }, url: '/items' });
    });
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();
    expect(axios).toHaveBeenCalledWith({
      headers: { Authorization: 'Bearer token', 'X-Trace': 'trace' },
      url: '/items'
    });
    await act(async () => {
      resolve({ data: { success: true } });
      expect(await request).toEqual({ success: true });
    });
    expect(result.current.loading).toBe(false);
  });

  test.each([
    ['get', 'GET'],
    ['post', 'POST'],
    ['put', 'PUT'],
    ['delete', 'DELETE']
  ])('supports %s without a token', async (method, verb) => {
    axios.mockResolvedValue({ data: 'result' });
    const { result } = renderHook(useApi);
    await act(async () => {
      expect(await result.current[method]('/items', { name: 'Mouse' })).toBe('result');
    });
    expect(axios).toHaveBeenCalledWith(
      expect.objectContaining({
        headers: { Authorization: undefined },
        method: verb,
        url: '/items'
      })
    );
    if (verb === 'POST' || verb === 'PUT') expect(axios.mock.calls[0][0].data).toEqual({ name: 'Mouse' });
    expect(result.current.loading).toBe(false);
  });

  test.each([
    [{ response: { data: { error: 'Access denied' } } }, 'Access denied'],
    [new Error('Network unavailable'), 'An error occurred'],
    [{ response: {} }, 'An error occurred']
  ])('sets an error and stops loading on failure: %s', async (error, message) => {
    axios.mockRejectedValue(error);
    const { result } = renderHook(useApi);
    await act(async () => {
      await expect(result.current.get('/items')).rejects.toBe(error);
    });
    expect(result.current.error).toBe(message);
    expect(result.current.loading).toBe(false);
    axios.mockResolvedValue({ data: [] });
    await act(async () => {
      await result.current.get('/items');
    });
    expect(result.current.error).toBeNull();
  });
});
