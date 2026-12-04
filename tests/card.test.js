const { checkCard, detectBrand, isWeakNumber } = require('../src/utils/card');

describe('Card number rules (unit tests, no database)', () => {
  test.each([
    ['4242424242424242', 'Visa'], ['5555555555554444', 'Mastercard'], ['2221000000000009', 'Mastercard'],
    ['8600491234567897', 'UzCard'], ['9860123456789015', 'Humo'], ['378282246310005', 'Amex'],
    ['6200000000000005', 'UnionPay'], ['2200000000000004', 'Mir'],
  ])('%s is detected as %s', (number, brand) => {
    expect(detectBrand(number).brand).toBe(brand);
  });

  test('repeated and sequential numbers are weak', () => {
    expect(isWeakNumber('4444444444444444')).toBe(true);
    expect(isWeakNumber('1234567890123456')).toBe(true);
    expect(isWeakNumber('9876543210987654')).toBe(true);
    expect(isWeakNumber('4242424242424242')).toBe(false);
  });

  test('wrong length, wrong CVC length and unknown types are refused', () => {
    expect(checkCard('42424242424242', '123').error).toMatch(/digits/);
    expect(checkCard('378282246310005', '123').error).toMatch(/4 digits/);
    expect(checkCard('7000000000000000', '123').error).toMatch(/not supported/);
    expect(checkCard('4242424242424242', '123')).toEqual({ brand: 'Visa' });
  });
});
