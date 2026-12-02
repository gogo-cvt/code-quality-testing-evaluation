import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import ErrorBoundary from './ErrorBoundary';
import LoadingSpinner from './LoadingSpinner';
import Navigation from './Navigation';

test('renders a loading animation', () => {
  const { container } = render(<LoadingSpinner />);
  expect(container.querySelector('style').textContent).toContain('@keyframes spin');
  expect(container.querySelector('div div div').style.animation).toContain('spin');
});

describe('navigation', () => {
  test.each([
    [8, 'morning'],
    [14, 'afternoon'],
    [20, 'evening']
  ])('greets the user at hour %s', (hour, greeting) => {
    jest.spyOn(Date.prototype, 'getHours').mockReturnValue(hour);
    jest.spyOn(Math, 'random').mockReturnValue(0);
    localStorage.setItem('user', JSON.stringify({ firstname: 'Alice' }));
    render(
      <MemoryRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
        <Navigation onLogout={jest.fn()} />
      </MemoryRouter>
    );
    expect(screen.getByText(`Good ${greeting}, Alice 👋`)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Users' })).toHaveAttribute('href', '/users');
    expect(screen.getByRole('link', { name: 'Products' })).toHaveAttribute('href', '/products');
  });

  test('uses a fallback greeting and clears authentication on logout', () => {
    localStorage.setItem('token', 'token');
    const onLogout = jest.fn();
    render(
      <MemoryRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
        <Routes>
          <Route element={<Navigation onLogout={onLogout} />} path="/" />
          <Route element={<h1>Login destination</h1>} path="/login" />
        </Routes>
      </MemoryRouter>
    );
    expect(screen.getByText(/, User /)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Logout' }));
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(onLogout).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { name: 'Login destination' })).toBeInTheDocument();
  });
});

describe('error boundary', () => {
  test('renders children normally', () => {
    render(
      <ErrorBoundary>
        <p>Healthy content</p>
      </ErrorBoundary>
    );
    expect(screen.getByText('Healthy content')).toBeInTheDocument();
    expect(screen.queryByText('Something went wrong!')).not.toBeInTheDocument();
  });

  test('catches render failures and offers a page reload', () => {
    const errorLog = jest.spyOn(console, 'error').mockImplementation(() => {});
    const originalLocation = window.location;
    const reload = jest.fn();
    Object.defineProperty(window, 'location', { configurable: true, value: { reload } });
    function BrokenChild() {
      throw new Error('Render failed');
    }
    try {
      render(
        <ErrorBoundary>
          <BrokenChild />
        </ErrorBoundary>
      );
      expect(screen.getByRole('heading', { name: 'Something went wrong!' })).toBeInTheDocument();
      expect(screen.queryByText('Error: Render failed')).not.toBeInTheDocument();
      expect(screen.getByRole('alert')).toHaveTextContent('Reload the page');
      expect(errorLog).toHaveBeenCalled();
      expect(errorLog).toHaveBeenCalledWith('React render failed:', expect.any(Error), expect.any(Object));
      fireEvent.click(screen.getByRole('button', { name: 'Reload Page' }));
      expect(reload).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: originalLocation });
    }
  });
});
