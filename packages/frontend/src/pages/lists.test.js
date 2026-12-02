import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';

import { getProducts, getUsers } from '../services/api';
import ProductList from './ProductList';
import UserList from './UserList';

jest.mock('../services/api');

const products = [
  { id: 1, name: 'Keyboard', price: 49, stock: 0 },
  { id: 2, name: 'Headphones', price: 50, stock: 9 },
  { id: 3, name: 'Laptop', price: 100, stock: 10 }
];

const headings = () => screen.queryAllByRole('heading', { level: 3 }).map((heading) => heading.textContent);

function renderProducts() {
  getProducts.mockResolvedValue(products);
  return render(
    <MemoryRouter future={{ v7_relativeSplatPath: true, v7_startTransition: true }}>
      <ProductList />
    </MemoryRouter>
  );
}

describe('product list', () => {
  test('loads products and links to the creation form', async () => {
    renderProducts();
    await screen.findByRole('heading', { name: 'Keyboard' });
    expect(headings()).toEqual(['Keyboard', 'Headphones', 'Laptop']);
    expect(screen.getByRole('link', { name: 'Add Product' })).toHaveAttribute('href', '/add-product');
    expect(screen.getByText('Stock: 0')).toBeInTheDocument();
    expect(getProducts).toHaveBeenCalledTimes(1);
  });

  test('matches a misspelled name and shows an empty result for an unrelated query', async () => {
    renderProducts();
    await screen.findByRole('heading', { name: 'Keyboard' });
    fireEvent.change(screen.getByPlaceholderText('Search products...'), { target: { value: 'keybord' } });
    expect(headings()).toEqual(['Keyboard']);
    fireEvent.change(screen.getByPlaceholderText('Search products...'), { target: { value: 'unknownproductname' } });
    expect(screen.getByText('No products found matching your criteria')).toBeInTheDocument();
    expect(headings()).toEqual([]);
  });

  test.each([
    [0, 'low', 'Keyboard'],
    [0, 'medium', 'Headphones'],
    [0, 'high', 'Laptop'],
    [1, 'out', 'Keyboard'],
    [1, 'low', 'Headphones'],
    [1, 'available', 'Laptop']
  ])('filters by control %s and value %s', async (control, value, name) => {
    renderProducts();
    await screen.findByRole('heading', { name: 'Keyboard' });
    fireEvent.change(screen.getAllByRole('combobox')[control], { target: { value } });
    expect(headings()).toEqual([name]);
  });

  test('shows API failures', async () => {
    const error = new Error('Unavailable');
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    getProducts.mockRejectedValue(error);
    render(
      <MemoryRouter>
        <ProductList />
      </MemoryRouter>
    );
    expect(await screen.findByText('Failed to load products')).toBeInTheDocument();
    expect(log).toHaveBeenCalledWith(error);
  });
});

describe('user list', () => {
  beforeEach(() => {
    const date = (days) => new Date(Date.now() - days * 86400000).toISOString();
    getUsers.mockResolvedValue([
      { created_at: date(1), firstname: 'Alice', id: 1, lastname: 'Smith', username: 'zoe' },
      { created_at: date(14), firstname: 'Bob', id: 2, lastname: 'Brown', username: 'alice' },
      { created_at: date(60), firstname: 'Zoe', id: 3, lastname: 'Black', username: 'bob' }
    ]);
  });

  test('loads users and sorts names in both directions', async () => {
    render(<UserList />);
    await screen.findByRole('heading', { name: 'Alice Smith' });
    expect(headings()).toEqual(['Alice Smith', 'Bob Brown', 'Zoe Black']);
    fireEvent.click(screen.getByRole('button', { name: '↑' }));
    expect(headings()).toEqual(['Zoe Black', 'Bob Brown', 'Alice Smith']);
    fireEvent.click(screen.getByRole('button', { name: '↓' }));
    expect(headings()).toEqual(['Alice Smith', 'Bob Brown', 'Zoe Black']);
  });

  test('sorts by username and join date', async () => {
    render(<UserList />);
    await screen.findByRole('heading', { name: 'Alice Smith' });
    const sort = screen.getAllByRole('combobox')[1];
    fireEvent.change(sort, { target: { value: 'username' } });
    expect(headings()).toEqual(['Bob Brown', 'Zoe Black', 'Alice Smith']);
    fireEvent.change(sort, { target: { value: 'joined' } });
    expect(headings()).toEqual(['Zoe Black', 'Bob Brown', 'Alice Smith']);
  });

  test('searches names and usernames with fuzzy matching', async () => {
    render(<UserList />);
    await screen.findByRole('heading', { name: 'Alice Smith' });
    const search = screen.getByPlaceholderText('Search users...');
    fireEvent.change(search, { target: { value: 'smth' } });
    expect(headings()).toEqual(['Alice Smith']);
    fireEvent.change(search, { target: { value: 'bob brown' } });
    expect(headings()).toEqual(['Bob Brown']);
    fireEvent.change(search, { target: { value: 'unknownusername' } });
    expect(screen.getByText('No users found matching your criteria')).toBeInTheDocument();
  });

  test.each([
    ['week', 'Alice Smith'],
    ['older', 'Zoe Black']
  ])('filters join dates: %s', async (value, name) => {
    render(<UserList />);
    await screen.findByRole('heading', { name: 'Alice Smith' });
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value } });
    expect(headings()).toEqual([name]);
  });

  test('the month filter includes a user registered two weeks ago and excludes older users', async () => {
    render(<UserList />);
    await screen.findByRole('heading', { name: 'Alice Smith' });
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'month' } });
    expect(screen.getByRole('heading', { name: 'Bob Brown' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Zoe Black' })).not.toBeInTheDocument();
  });

  test('shows an API failure', async () => {
    const error = new Error('Unavailable');
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    getUsers.mockRejectedValue(error);
    render(<UserList />);
    expect(await screen.findByText('Failed to load users')).toBeInTheDocument();
    expect(log).toHaveBeenCalledWith(error);
  });

  test('includes users registered this week in the month filter too', async () => {
    render(<UserList />);
    await screen.findByRole('heading', { name: 'Alice Smith' });
    fireEvent.change(screen.getAllByRole('combobox')[0], { target: { value: 'month' } });
    expect(headings()).toEqual(['Alice Smith', 'Bob Brown']);
  });
});
