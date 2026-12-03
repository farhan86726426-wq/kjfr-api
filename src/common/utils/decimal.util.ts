import Decimal from 'decimal.js';

/**
 * Financial arithmetic helpers using Decimal.js so JavaScript IEEE-754
 * floating-point arithmetic is never used for monetary amounts.
 */
export function parseMoney(value: string | number | Decimal): Decimal {
  return new Decimal(value);
}

export function formatMoney(value: string | number | Decimal): string {
  return new Decimal(value).toFixed(2);
}

export function sumMoney(values: Array<string | number | Decimal>): string {
  const total = values.reduce<Decimal>(
    (acc, val) => acc.plus(new Decimal(val)),
    new Decimal(0),
  );
  return total.toFixed(2);
}

export function isPositiveMoney(value: string | number | Decimal): boolean {
  const d = new Decimal(value);
  return d.isFinite() && d.gt(0);
}
