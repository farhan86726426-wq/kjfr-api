import {
  formatMoney,
  isPositiveMoney,
  sumMoney,
} from './decimal.util';

describe('Financial Decimal Utilities', () => {
  it('avoids JavaScript floating-point inaccuracy on 0.1 + 0.2', () => {
    expect(sumMoney(['0.1', '0.2'])).toBe('0.30');
    expect(sumMoney(['100.10', '200.20', '0.05'])).toBe('300.35');
  });

  it('formats monetary strings to 2 decimal places', () => {
    expect(formatMoney('1500')).toBe('1500.00');
    expect(formatMoney('99.5')).toBe('99.50');
  });

  it('validates positive monetary amounts', () => {
    expect(isPositiveMoney('0.01')).toBe(true);
    expect(isPositiveMoney('0')).toBe(false);
    expect(isPositiveMoney('-10.00')).toBe(false);
  });
});
