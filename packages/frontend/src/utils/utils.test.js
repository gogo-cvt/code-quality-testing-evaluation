import { formatDate, formatPrice, formatSearchTerm, formatStock, formatUserName } from './formatting';
import { validateEmail, validatePassword, validateProduct, validateUser } from './validation';

describe('validation', () => {
  test.each([
    ['alice@example.com', true],
    ['alice+tag@example.fr', true],
    ['invalid', false],
    ['', false]
  ])('validates email %s', (value, expected) => expect(validateEmail(value)).toBe(expected));

  test('accepts a strong password and lists all failures for a weak one', () => {
    expect(validatePassword('Secret123')).toEqual({ errors: [], isValid: true });
    expect(validatePassword('!')).toEqual({
      errors: [
        'Password must be at least 8 characters',
        'Password must contain uppercase',
        'Password must contain lowercase',
        'Password must contain number'
      ],
      isValid: false
    });
  });

  test('validates a complete user and identifies missing fields', () => {
    expect(validateUser({ firstname: 'Alice', lastname: 'Smith', password: 'Secret123', username: 'alice' })).toEqual({
      errors: {},
      isValid: true
    });
    expect(validateUser({})).toEqual({
      errors: {
        firstname: 'First name is required',
        lastname: 'Last name is required',
        password: 'Password is required',
        username: 'Username is required'
      },
      isValid: false
    });
    const errors = validateUser({ firstname: 'Alice', lastname: 'Smith', password: 'short', username: 'ab' }).errors;
    expect(errors.username).toBe('Username too short');
    expect(errors.password).toContain('Password must contain number');
  });

  test('accepts a positive-priced product with available stock', () => {
    expect(validateProduct({ name: 'Mouse', price: 25, stock: 3 })).toEqual({ errors: {}, valid: true });
  });

  test.each([
    [{ name: ' ', price: 'invalid', stock: 'invalid' }, 'name', 'Name is required'],
    [{ price: 2, stock: 3 }, 'name', 'Name is required'],
    [{ name: 'Mouse', price: -1, stock: 3 }, 'price', 'Price must be positive'],
    [{ name: 'Mouse', price: 2, stock: -1 }, 'stock', ['Stock cannot be negative']],
    [{ name: 'Mouse' }, 'price', 'Valid price is required']
  ])('rejects invalid products: %s', (product, field, error) => {
    const result = validateProduct(product);
    expect(result.valid).toBe(false);
    expect(result.errors[field]).toEqual(error);
  });

  test.each([0, '0'])('accepts zero stock: %s', (stock) => {
    expect(validateProduct({ name: 'Mouse', price: 25, stock })).toEqual({ errors: {}, valid: true });
  });

  test.each([undefined, null, '', 'invalid'])('rejects missing or nonnumeric stock: %s', (stock) => {
    expect(validateProduct({ name: 'Mouse', price: 25, stock })).toEqual({
      errors: { stock: ['Stock must be a number'] },
      valid: false
    });
  });
});

describe('formatting', () => {
  test('formats calendar dates and absent dates', () => {
    expect(formatDate(new Date(2026, 9, 12))).toBe('12/10/2026');
    expect(formatDate(null)).toBe('Invalid Date');
    const log = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(formatDate(Symbol('invalid'))).toBe('Invalid Date');
    expect(log).toHaveBeenCalled();
  });

  test.each([
    [1234.5, '$1,234.50'],
    ['12.3', '$12.30'],
    [0, '$0.00'],
    [null, '$0.00'],
    ['invalid', '$0.00']
  ])('formats prices %s', (price, expected) => expect(formatPrice(price)).toBe(expected));

  test('handles values that cannot be converted into prices', () => {
    const value = {
      toString() {
        throw new Error('Cannot convert');
      }
    };
    expect(formatPrice(value)).toBe('$0.00');
  });

  test.each([
    ['invalid', 'Out of Stock'],
    [0, 'Out of Stock'],
    [4, 'Low Stock (4 left)'],
    [5, 'Limited Stock (5 available)'],
    [10, 'In Stock (10)']
  ])('formats stock boundaries %s', (stock, expected) => expect(formatStock(stock)).toBe(expected));

  test.each([
    [' Alice ', ' Smith ', 'Alice Smith'],
    ['Alice', null, 'Alice'],
    [null, 'Smith', 'Smith'],
    [null, null, 'Unknown User']
  ])('formats user names %s %s', (first, last, expected) => expect(formatUserName(first, last)).toBe(expected));

  test('normalizes search terms and handles missing terms', () => {
    expect(formatSearchTerm('  hELLo   WORLD ')).toBe('Hello World');
    expect(formatSearchTerm(null)).toBe('');
  });

  test('returns Invalid Date for an invalid date string', () => {
    expect(formatDate('not a date')).toBe('Invalid Date');
  });

  test('returns Unknown User for names containing only whitespace', () => {
    expect(formatUserName('  ', '\t\n')).toBe('Unknown User');
  });
});
