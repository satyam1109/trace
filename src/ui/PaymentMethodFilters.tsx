import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import {
  isCardMethod,
  paymentMethodGroups,
  paymentMethodSpending,
  type PaymentMethodFilter,
} from '../finance/paymentMethods';
import { formatMoney, methodLabels, type Currency } from '../finance/model';
import type { Transaction } from '../types';
import { Copy, Select } from './components';
import { useTheme } from './theme';

export function PaymentMethodFilters({
  value,
  onChange,
  items,
  currency,
  cardTypes = false,
}: {
  value: PaymentMethodFilter;
  onChange: (value: PaymentMethodFilter) => void;
  items: Transaction[];
  currency: Currency;
  cardTypes?: boolean;
}) {
  const { colors: c } = useTheme();
  const totals = paymentMethodSpending(items);
  const cardsSelected = value === 'cards' || isCardMethod(value);
  return (
    <View style={styles.stack}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.options}
        keyboardShouldPersistTaps="handled"
      >
        {paymentMethodGroups.map(option => {
          const selected =
            option.value === value ||
            (option.value === 'cards' && cardsSelected);
          return (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              accessibilityLabel={`Filter by ${option.label}`}
              accessibilityState={{ selected }}
              aria-pressed={selected}
              accessibilityHint={`${formatMoney(
                totals[option.value],
                currency,
              )} in expenses before the payment method filter`}
              onPress={() => onChange(option.value)}
              style={[
                styles.option,
                {
                  backgroundColor: selected ? c.goldSoft : c.surface,
                  borderColor: selected ? c.gold : c.line,
                },
              ]}
            >
              <Copy size={12} color={selected ? c.goldInk : c.muted}>
                {option.value === 'all' ? 'All' : option.label}
              </Copy>
              <Copy bold size={12} color={selected ? c.ink : c.muted}>
                {formatMoney(totals[option.value], currency)}
              </Copy>
            </Pressable>
          );
        })}
      </ScrollView>
      {cardTypes && cardsSelected ? (
        <Select<PaymentMethodFilter>
          label="Card type"
          value={value}
          onChange={onChange}
          options={[
            { value: 'cards', label: 'All cards' },
            { value: 'DEBIT_CARD', label: methodLabels.DEBIT_CARD },
            { value: 'CREDIT_CARD', label: methodLabels.CREDIT_CARD },
            { value: 'CARD', label: methodLabels.CARD },
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: 9, minWidth: 0 },
  options: { gap: 8, paddingVertical: 2 },
  option: {
    minWidth: 72,
    minHeight: 54,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 3,
  },
});
