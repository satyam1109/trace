import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import {
  expenseCategories,
  expenseCategoryLabel,
  type ExpenseCategory,
} from '../categories';
import { baseCategories } from '../finance/model';
import { useTheme } from '../ui/theme';
import { CategoryIcon } from './CategoryIcon';
import { Icon } from './Icon';

export type PopupCategoryOption = {
  value: ExpenseCategory;
  label: string;
  icon?: string;
};
export function PaymentCategoryPicker({
  category,
  value,
  custom,
  open,
  disabled,
  remembered,
  onOpen,
  onSelect,
}: {
  category: string;
  value: ExpenseCategory;
  custom: PopupCategoryOption[];
  open: boolean;
  disabled: boolean;
  remembered: boolean;
  onOpen: () => void;
  onSelect: (value: ExpenseCategory | 'lent') => void;
}) {
  const { colors: c } = useTheme();
  const options = [
    ...expenseCategories.map(option => ({
      ...option,
      icon: baseCategories.find(cat => cat.id === option.value)?.icon,
    })),
    ...custom,
    { value: 'lent' as const, label: 'Lent money', icon: 'lend' },
  ];
  const selected = category === 'lent' ? 'lent' : value;
  const option = options.find(item => item.value === selected);
  return (
    <View style={{ gap: 8 }}>
      <Text style={{ color: c.muted, fontSize: 13 }}>Category (optional)</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose popup category"
        accessibilityState={{ expanded: open }}
        disabled={disabled}
        onPress={onOpen}
        style={{
          minHeight: 54,
          paddingHorizontal: 14,
          paddingVertical: 8,
          borderRadius: 12,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          backgroundColor: c.subtle,
        }}
      >
        <CategoryIcon
          name={option?.icon || 'tag'}
          size={32}
          color={c.goldInk}
        />
        <Text style={{ flex: 1, color: c.ink, fontSize: 14 }}>
          {selected === 'uncategorised'
            ? 'Choose category'
            : option?.label || expenseCategoryLabel(value)}
        </Text>
        <Icon name="down" color={c.muted} size={18} />
      </Pressable>
      {open ? (
        <ScrollView
          nestedScrollEnabled
          keyboardShouldPersistTaps="handled"
          style={{
            maxHeight: 200,
            borderRadius: 12,
            backgroundColor: c.subtle,
          }}
        >
          {options.map(item => (
            <Pressable
              key={item.value}
              accessibilityRole="radio"
              accessibilityLabel={item.label}
              accessibilityState={{ checked: selected === item.value }}
              disabled={disabled}
              onPress={() => onSelect(item.value)}
              style={{
                minHeight: 52,
                padding: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                backgroundColor:
                  selected === item.value ? c.goldSoft : undefined,
              }}
            >
              <CategoryIcon
                name={item.icon || 'tag'}
                size={32}
                color={c.goldInk}
              />
              <Text style={{ color: c.ink, fontSize: 14, flex: 1 }}>
                {item.label}
              </Text>
              {selected === item.value ? (
                <Icon name="check" color={c.goldInk} size={18} />
              ) : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : selected === 'uncategorised' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ gap: 8 }}
        >
          {options
            .filter(item =>
              ['food', 'groceries', 'travel'].includes(item.value),
            )
            .map(item => (
              <Pressable
                key={item.value}
                accessibilityRole="button"
                accessibilityLabel={`Quick category: ${item.label}`}
                disabled={disabled}
                onPress={() => onSelect(item.value)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  minHeight: 48,
                  paddingHorizontal: 10,
                  borderRadius: 12,
                  backgroundColor: c.subtle,
                }}
              >
                <CategoryIcon name={item.icon || 'tag'} size={26} />
                <Text style={{ color: c.ink, fontSize: 12 }}>{item.label}</Text>
              </Pressable>
            ))}
        </ScrollView>
      ) : (
        <Text style={{ color: c.muted, fontSize: 12, lineHeight: 17 }}>
          {remembered
            ? 'Remembered for this merchant. You can change it.'
            : 'Your choice is remembered for this merchant.'}
        </Text>
      )}
    </View>
  );
}
