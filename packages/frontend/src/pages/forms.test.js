import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { createProduct, loginUser, registerUser } from '../services/api';
import AddProduct from './AddProduct';
import Login from './Login';
import Register from './Register';

jest.mock('../services/api');

function fill(fields) {
  Object.entries(fields).forEach(([placeholder, value]) => {
    fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });
  });
}

function renderForm(component) {
  return render(
    <MemoryRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }} initialEntries={['/form']}>
      <Routes>
        <Route element={component} path="/form" />
        <Route element={<h1>Products destination</h1>} path="/products" />
        <Route element={<h1>Login destination</h1>} path="/login" />
        <Route element={<h1>Register destination</h1>} path="/register" />
      </Routes>
    </MemoryRouter>
  );
}

describe('login form', () => {
  test('submits credentials, refreshes authentication and navigates', async () => {
    loginUser.mockResolvedValue({ token: 'token' });
    const onLogin = jest.fn();
    renderForm(<Login onLogin={onLogin} />);
    fill({ Password: 'Secret123', Username: 'alice' });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByRole('heading', { name: 'Products destination' })).toBeInTheDocument();
    expect(loginUser).toHaveBeenCalledWith('alice', 'Secret123');
    expect(onLogin).toHaveBeenCalledTimes(1);
  });

  test.each([
    [{ error: 'Invalid credentials' }, 'Invalid credentials'],
    [new Error('Network unavailable'), 'An error occurred']
  ])('shows login errors without navigating: %s', async (error, message) => {
    loginUser.mockRejectedValue(error);
    const onLogin = jest.fn();
    renderForm(<Login onLogin={onLogin} />);
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(onLogin).not.toHaveBeenCalled();
  });

  test('links to registration', () => {
    renderForm(<Login onLogin={jest.fn()} />);
    fireEvent.click(screen.getByRole('link', { name: 'Register' }));
    expect(screen.getByRole('heading', { name: 'Register destination' })).toBeInTheDocument();
  });
});

describe('registration form', () => {
  test('submits all user fields and navigates on success', async () => {
    registerUser.mockResolvedValue({ token: 'token' });
    renderForm(<Register />);
    fill({ 'First Name': 'Alice', 'Last Name': 'Smith', Password: 'Secret123', Username: 'alice' });
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByRole('heading', { name: 'Products destination' })).toBeInTheDocument();
    expect(registerUser).toHaveBeenCalledWith({
      firstname: 'Alice',
      lastname: 'Smith',
      password: 'Secret123',
      username: 'alice'
    });
  });

  test.each([
    [{ response: { data: { error: 'Username already exists' } } }, 'Username already exists'],
    [new Error('Network unavailable'), 'Registration failed']
  ])('shows registration errors: %s', async (error, message) => {
    registerUser.mockRejectedValue(error);
    renderForm(<Register />);
    fireEvent.click(screen.getByRole('button', { name: 'Register' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByText('Products destination')).not.toBeInTheDocument();
  });

  test('links back to login', () => {
    renderForm(<Register />);
    fireEvent.click(screen.getByRole('link', { name: 'Login' }));
    expect(screen.getByRole('heading', { name: 'Login destination' })).toBeInTheDocument();
  });
});

describe('product form', () => {
  test.each(['Product Name', 'Price', 'Stock'])('rejects a missing %s', async (missing) => {
    renderForm(<AddProduct />);
    const fields = { Price: '49', 'Product Name': 'Keyboard', Stock: '3' };
    delete fields[missing];
    fill(fields);
    fireEvent.click(screen.getByRole('button', { name: 'Add Product' }));
    expect(screen.getByText('All fields are required!')).toBeInTheDocument();
    expect(createProduct).not.toHaveBeenCalled();
  });

  test('submits a product with zero stock', async () => {
    createProduct.mockResolvedValue({ id: 1 });
    renderForm(<AddProduct />);
    fill({ Price: '49', 'Product Name': 'Keyboard', Stock: '0' });
    fireEvent.click(screen.getByRole('button', { name: 'Add Product' }));
    expect(await screen.findByRole('heading', { name: 'Products destination' })).toBeInTheDocument();
    expect(createProduct).toHaveBeenCalledWith({ name: 'Keyboard', price: '49', stock: '0' });
  });

  test.each([
    [{ response: { data: { error: 'Cannot save product' } } }, 'Cannot save product'],
    [new Error('Network unavailable'), 'Failed to create product']
  ])('shows product creation errors: %s', async (error, message) => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    createProduct.mockRejectedValue(error);
    renderForm(<AddProduct />);
    fill({ Price: '49', 'Product Name': 'Keyboard', Stock: '3' });
    fireEvent.click(screen.getByRole('button', { name: 'Add Product' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(log).toHaveBeenCalledWith('Error creating product:', error);
  });

  test('cancels without saving', () => {
    renderForm(<AddProduct />);
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.getByRole('heading', { name: 'Products destination' })).toBeInTheDocument();
    expect(createProduct).not.toHaveBeenCalled();
  });

  test.each([
    ['Price', 'Price must be positive'],
    ['Stock', 'Stock cannot be negative']
  ])('rejects a negative %s before submitting', (field, message) => {
    renderForm(<AddProduct />);
    const fields = { Price: '49', 'Product Name': 'Keyboard', Stock: '3' };
    fields[field] = '-1';
    fill(fields);
    fireEvent.click(screen.getByRole('button', { name: 'Add Product' }));
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(createProduct).not.toHaveBeenCalled();
  });
});
