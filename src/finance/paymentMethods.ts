import type { PaymentMethod, Transaction } from '../types';
import { methodLabels } from './model';

export type PaymentMethodFilter = 'all' | 'cards' | PaymentMethod;

export const paymentMethodGroups = [
  { value: 'all', label: 'All methods' },
  { value: 'UPI', label: 'UPI' },
  { value: 'cards', label: 'Cards' },
  { value: 'CASH', label: 'Cash' },
  { value: 'BANK', label: 'Bank transfer' },
] as const;

export const paymentMethodOptions: {
  value: PaymentMethodFilter;
  label: string;
}[] = [
  ...paymentMethodGroups,
  { value: 'DEBIT_CARD', label: methodLabels.DEBIT_CARD },
  { value: 'CREDIT_CARD', label: methodLabels.CREDIT_CARD },
  { value: 'CARD', label: methodLabels.CARD },
];

export function isCardMethod(method: string): boolean {
  return (
    method === 'CARD' || method === 'DEBIT_CARD' || method === 'CREDIT_CARD'
  );
}

export function matchesPaymentMethod(
  method: string,
  filter: PaymentMethodFilter,
): boolean {
  return (
    filter === 'all' ||
    (filter === 'cards' ? isCardMethod(method) : method === filter)
  );
}

export function paymentMethodLabel(filter: PaymentMethodFilter): string {
  return paymentMethodOptions.find(option => option.value === filter)!.label;
}

/** Input is already scoped to the selected dates, currency and other filters. */
export function paymentMethodSpending(items: Transaction[]) {
  const totals = { all: 0, UPI: 0, cards: 0, CASH: 0, BANK: 0 };
  for (const item of items) {
    // Card bill repayments, lending and income are never consumption spending.
    if (item.category !== 'expense') continue;
    totals.all += item.amountPaise;
    if (isCardMethod(item.method)) totals.cards += item.amountPaise;
    else if (
      item.method === 'UPI' ||
      item.method === 'CASH' ||
      item.method === 'BANK'
    )
      totals[item.method] += item.amountPaise;
  }
  return totals;
}
