import {
  isCardMethod,
  matchesPaymentMethod,
  paymentMethodSpending,
} from '../src/finance/paymentMethods';
import {
  comparePeriods,
  monthRange,
  periodSummary,
} from '../src/finance/analytics';
import type { PaymentMethod, Transaction } from '../src/types';

const tx = (
  method: PaymentMethod,
  amountPaise: number,
  patch: Partial<Transaction> = {},
): Transaction => ({
  id: `${method}-${amountPaise}`,
  source: 'sms',
  amountPaise,
  bank: 'HDFC Bank',
  account: '1234',
  method,
  recipient: 'Example shop',
  category: 'expense',
  expenseCategory: 'groceries',
  remarks: '',
  reference: '',
  receivedAt: new Date(2026, 10, 22, 12).getTime(),
  transactionAt: null,
  autoSaveAt: 0,
  confirmed: true,
  demo: true,
  location: null,
  locationStatus: 'sample',
  ...patch,
});

test.each(['CARD', 'DEBIT_CARD', 'CREDIT_CARD'])(
  'Cards includes saved %s payments without changing their classification',
  method => {
    expect(isCardMethod(method)).toBe(true);
    expect(matchesPaymentMethod(method, 'cards')).toBe(true);
  },
);

test('exact card filters never guess whether unspecified cards are debit or credit', () => {
  expect(matchesPaymentMethod('CARD', 'DEBIT_CARD')).toBe(false);
  expect(matchesPaymentMethod('CARD', 'CREDIT_CARD')).toBe(false);
  expect(matchesPaymentMethod('DEBIT_CARD', 'CREDIT_CARD')).toBe(false);
  expect(matchesPaymentMethod('CARD', 'CARD')).toBe(true);
});

test.each(['UPI', 'CASH', 'BANK'] as PaymentMethod[])(
  '%s remains separate from cards and other methods',
  method => {
    expect(matchesPaymentMethod(method, method)).toBe(true);
    expect(matchesPaymentMethod(method, 'cards')).toBe(false);
    expect(matchesPaymentMethod('CARD', method)).toBe(false);
  },
);

test('group totals include all card variants once and exclude income, lending and card bills', () => {
  const rows = [
    tx('UPI', 10001),
    tx('CARD', 20002),
    tx('DEBIT_CARD', 30003),
    tx('CREDIT_CARD', 40004),
    tx('CASH', 50005),
    tx('BANK', 60006),
    tx('BANK', 70007, { category: 'income' }),
    tx('UPI', 80008, { category: 'lent' }),
    tx('UPI', 90009, { category: 'transfer' }),
  ];
  const before = JSON.stringify(rows);
  expect(paymentMethodSpending(rows)).toEqual({
    all: 210021,
    UPI: 10001,
    cards: 90009,
    CASH: 50005,
    BANK: 60006,
  });
  expect(JSON.stringify(rows)).toBe(before);
  expect(paymentMethodSpending([])).toEqual({
    all: 0,
    UPI: 0,
    cards: 0,
    CASH: 0,
    BANK: 0,
  });
});

test('month and currency scoping apply before totals, using payment date rather than receipt date', () => {
  const now = new Date(2026, 10, 22, 18);
  const rows = [
    tx('UPI', 10000),
    tx('CARD', 20000),
    tx('CREDIT_CARD', 30000, { currency: 'USD' }),
    tx('CARD', 40000, {
      transactionAt: new Date(2026, 9, 31, 23, 58).getTime(),
    }),
    tx('CARD', 50000, { transactionAt: new Date(2026, 10, 23, 12).getTime() }),
  ];
  expect(
    paymentMethodSpending(
      periodSummary(rows, monthRange('2026-11', now), 'INR', now).rows,
    ),
  ).toEqual({ all: 30000, UPI: 10000, cards: 20000, CASH: 0, BANK: 0 });
  expect(
    paymentMethodSpending(
      periodSummary(rows, monthRange('2026-10', now), 'INR', now).rows,
    ).cards,
  ).toBe(40000);
});

test('a method comparison keeps a full reference month and independent target cutoff', () => {
  const now = new Date(2026, 10, 22, 18);
  const rows = [
    tx('CARD', 10000),
    tx('DEBIT_CARD', 20000),
    tx('UPI', 90000),
    tx('CREDIT_CARD', 40000, {
      transactionAt: new Date(2026, 9, 31, 12).getTime(),
    }),
    tx('CARD', 80000, { transactionAt: new Date(2026, 10, 23, 12).getTime() }),
    tx('BANK', 50000, { category: 'transfer' }),
  ];
  const result = comparePeriods(
    rows.filter(t => matchesPaymentMethod(t.method, 'cards')),
    monthRange('2026-11', now, 'day-number'),
    monthRange('2026-10', now, 'full'),
    'INR',
    now,
  );
  expect(result.current).toBe(30000);
  expect(result.previous).toBe(40000);
  expect(result.delta).toBe(-10000);
  expect(result.reference.range.to).toBe('2026-10-31');
});
