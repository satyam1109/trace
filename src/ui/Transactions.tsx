import DateField from './DateField';
import React, { useEffect, useRef, useState } from 'react';
import {
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Icon } from '../components/Icon';
import { CategoryIcon } from '../components/CategoryIcon';
import {
  transactionTime,
  type Transaction,
  type TransactionCategory,
  type PaymentMethod,
} from '../types';
import type { ExpenseCategory } from '../categories';
import { localPaymentTime } from '../services/manualExpense';
import {
  allCategories,
  incomeCategories,
  localDate,
  categoryFor,
  currencyOf,
  dateText,
  formatMoney,
  methodLabels,
  monthLabel,
  parseAmount,
  sum,
  timeText,
} from '../finance/model';
import {
  Amount,
  Button,
  Card,
  Chip,
  Confirm,
  Copy,
  Empty,
  Field,
  FormSheet,
  Section,
  Select,
  Setting,
  Sheet,
} from './components';
import { useFinance } from './store';
import { useTheme, ui } from './theme';
import { GlassPanel } from './GlassSurface';
import { GlassPressable } from './GlassPressable';
import { useToday } from './useToday';
import { LocationAction } from './LocationAction';
import { PaymentMethodFilters } from './PaymentMethodFilters';
import {
  matchesPaymentMethod,
  paymentMethodLabel,
  paymentMethodOptions,
  type PaymentMethodFilter,
} from '../finance/paymentMethods';
export function TransactionRow({
  item,
  onPress,
  glass = false,
  quiet = false,
  groupedByDate = false,
}: {
  item: Transaction;
  onPress: () => void;
  glass?: boolean;
  quiet?: boolean;
  groupedByDate?: boolean;
}) {
  const { finance } = useFinance(),
    { colors: c, dark } = useTheme();
  const cat = categoryFor(finance, item.expenseCategory),
    income = item.category === 'income';
  const label = `Edit ${item.recipient || 'payment'} ${formatMoney(
    item.amountPaise,
    currencyOf(item),
  )}`;
  const content = (
    <>
      <View
        style={[
          ui.iconBox,
          { backgroundColor: c.subtle },
          { width: quiet ? 42 : 48, height: quiet ? 42 : 48, borderRadius: 14 },
        ]}
      >
        <CategoryIcon
          name={item.category === 'lent' ? 'lend' : cat.icon}
          color={
            quiet ? c.muted : item.category === 'lent' ? c.goldInk : cat.color
          }
          size={quiet ? 34 : 38}
        />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 5 }}>
        <Copy bold size={quiet ? 14 : 15}>
          {item.recipient || (income ? 'Income' : 'Payment')}
        </Copy>
        <Copy size={11} muted>
          {quiet
            ? cat.name
            : groupedByDate
            ? timeText(transactionTime(item))
            : dateText(transactionTime(item))}{' '}
          ·{' '}
          {quiet
            ? new Date(transactionTime(item)).toDateString() ===
              new Date().toDateString()
              ? timeText(transactionTime(item))
              : dateText(transactionTime(item))
            : methodLabels[item.method] || 'Card'}
        </Copy>
      </View>
      <View
        style={{
          alignItems: 'flex-end',
          gap: 5,
          maxWidth: '42%',
          flexShrink: 0,
        }}
      >
        <Copy bold size={quiet ? 14 : 15} color={income ? c.positive : c.ink}>
          {income ? '+' : '−'}
          {formatMoney(item.amountPaise, currencyOf(item))}
        </Copy>
        {!quiet ? (
          <Copy muted size={10}>
            {item.category === 'lent'
              ? 'Lent money'
              : item.category === 'transfer'
              ? 'Transfer / card bill'
              : cat.name}
          </Copy>
        ) : null}
      </View>
    </>
  );
  return glass ? (
    <GlassPressable
      label={label}
      onPress={onPress}
      light={!dark}
      radius={18}
      contentStyle={[
        ui.setting,
        { borderColor: c.line, paddingVertical: 10 },
        quiet && { borderBottomWidth: 0, minHeight: 66, paddingVertical: 12 },
      ]}
    >
      {content}
    </GlassPressable>
  ) : (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={[ui.setting, { borderColor: c.line, paddingVertical: 10 }]}
    >
      {content}
    </Pressable>
  );
}
function TransactionKindPicker({
  value,
  onChange,
}: {
  value: TransactionCategory;
  onChange: (v: TransactionCategory) => void;
}) {
  const { colors: c } = useTheme();
  const [open, setOpen] = useState(false);
  const options: { value: TransactionCategory; label: string }[] = [
    { value: 'expense', label: 'Expense' },
    { value: 'income', label: 'Income' },
    { value: 'lent', label: 'Lent money' },
    { value: 'transfer', label: 'Own transfer / card bill' },
  ];
  return (
    <View style={{ gap: 8 }}>
      <View style={ui.row}>
        {options.slice(0, 2).map(option => (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityLabel={`Add ${option.label.toLowerCase()}`}
            accessibilityState={{ selected: value === option.value }}
            onPress={() => {
              onChange(option.value);
              setOpen(false);
            }}
            style={[
              ui.chip,
              {
                flex: 1,
                minHeight: 44,
                alignItems: 'center',
                backgroundColor: value === option.value ? c.gold : c.subtle,
              },
            ]}
          >
            <Copy bold color={value === option.value ? c.onAccent : c.muted}>
              {option.label}
            </Copy>
          </Pressable>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Transaction type"
          accessibilityState={{ expanded: open }}
          onPress={() => setOpen(!open)}
          style={[ui.chip, { minHeight: 44, backgroundColor: c.subtle }]}
        >
          <Copy size={12}>
            {value === 'lent'
              ? 'Lent'
              : value === 'transfer'
              ? 'Transfer'
              : 'More'}{' '}
            ⌄
          </Copy>
        </Pressable>
      </View>
      {open ? (
        <Card>
          {options.map(option => (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: value === option.value }}
              onPress={() => {
                onChange(option.value);
                setOpen(false);
              }}
              style={{ minHeight: 44, justifyContent: 'center' }}
            >
              <Copy color={value === option.value ? c.goldInk : c.ink}>
                {option.label}
              </Copy>
            </Pressable>
          ))}
        </Card>
      ) : null}
    </View>
  );
}
export function TransactionEditor({
  item,
  type = 'expense',
  initialCategorySelected = false,
  onClose,
  onSaved,
}: {
  item?: Transaction;
  type?: TransactionCategory;
  initialCategorySelected?: boolean;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const { finance, preferences, demo, create, edit } = useFinance();
  const [kind, setKind] = useState<TransactionCategory>(item?.category || type),
    [amount, setAmount] = useState(
      item ? (item.amountPaise / 100).toFixed(2) : '',
    ),
    [recipient, setRecipient] = useState(item?.recipient || ''),
    [remarks, setRemarks] = useState(item?.remarks || ''),
    [method, setMethod] = useState<PaymentMethod>(item?.method || 'CASH'),
    [category, setCategory] = useState<string>(
      item?.expenseCategory ||
        (type === 'income' ? 'income_salary' : 'uncategorised'),
    );
  const [categorySelected, setCategorySelected] = useState(
    initialCategorySelected,
  );
  const initial = new Date(item ? transactionTime(item) : Date.now()),
    pad = (v: number) => String(v).padStart(2, '0');
  const [date, setDate] = useState(
      `${initial.getFullYear()}-${pad(initial.getMonth() + 1)}-${pad(
        initial.getDate(),
      )}`,
    ),
    [time, setTime] = useState(
      `${pad(initial.getHours())}:${pad(initial.getMinutes())}`,
    );
  const currency = item ? currencyOf(item) : preferences.currency;
  async function save() {
    const amountPaise = parseAmount(amount),
      occurredAt = localPaymentTime(date, time);
    if (occurredAt > Date.now() || occurredAt < 946684800000)
      throw Error('Choose a past or current payment time.');
    const expenseCategory = (
      kind === 'income'
        ? category.startsWith('income_')
          ? category
          : 'income_other'
        : category.startsWith('income_')
        ? 'uncategorised'
        : category
    ) as ExpenseCategory;
    if (item)
      await edit(
        {
          ...item,
          amountPaise,
          recipient,
          remarks,
          category: kind,
          expenseCategory,
          method,
          transactionAt: occurredAt,
        },
        categorySelected,
      );
    else
      await create({
        amount,
        recipient,
        remarks,
        category: kind,
        expenseCategory,
        method,
        currency,
        occurredAt,
        demo,
        categorySelected,
      });
    onSaved?.();
  }
  return (
    <FormSheet
      title={
        item
          ? 'Edit transaction'
          : kind === 'income'
          ? 'Add income'
          : 'Add expense'
      }
      onClose={onClose}
      onSave={save}
      saveLabel={
        item
          ? 'Save changes'
          : kind === 'income'
          ? 'Save income'
          : 'Save expense'
      }
    >
      <TransactionKindPicker
        value={kind}
        onChange={v => {
          setKind(v);
          setCategorySelected(false);
          setCategory(v === 'income' ? 'income_salary' : 'uncategorised');
        }}
      />
      <Field
        label={`Amount (${currency})`}
        value={amount}
        onChangeText={setAmount}
        numeric
        emphasis
        placeholder="0.00"
        maxLength={12}
      />
      <Select
        label="Category"
        value={category}
        onChange={v => {
          setCategory(v);
          setCategorySelected(true);
        }}
        options={(kind === 'income'
          ? incomeCategories
          : allCategories(finance)
        ).map(c => ({ value: c.id, label: c.name, icon: c.icon }))}
      />
      {kind === 'expense' ? (
        <Copy muted size={12}>
          Choosing a category remembers it for future payments to this vendor.
          You can manage this in Settings.
        </Copy>
      ) : null}
      <Select
        label="Payment method"
        value={method}
        onChange={setMethod}
        options={Object.entries(methodLabels).map(([value, label]) => ({
          value: value as PaymentMethod,
          label,
        }))}
      />
      <Field
        label={
          kind === 'income'
            ? 'Received from · optional'
            : 'Recipient · optional'
        }
        compact
        value={recipient}
        onChangeText={setRecipient}
      />
      <Field
        label="Remarks · optional"
        value={remarks}
        onChangeText={setRemarks}
        compact
        multiline
        maxLength={500}
      />
      <View style={[ui.row, { alignItems: 'flex-start' }]}>
        <View style={ui.fill}>
          <DateField label="Date" value={date} onChangeText={setDate} />
        </View>
        <View style={{ width: 115 }}>
          <DateField
            mode="time"
            label="Time"
            value={time}
            onChangeText={setTime}
          />
        </View>
      </View>
      {kind === 'transfer' ? (
        <Copy muted size={12}>
          Transfers and card-bill repayments are excluded from spending so card
          purchases are counted once.
        </Copy>
      ) : kind === 'lent' ? (
        <Copy muted size={12}>
          Tracked as money owed to you, separate from consumption expenses.
        </Copy>
      ) : null}
      <Copy muted size={12}>
        {item
          ? 'Currency stays with the original record.'
          : 'Saved on this device.'}
      </Copy>
    </FormSheet>
  );
}
export function TransactionDetails({
  item,
  onClose,
  onEdit,
  onLending,
}: {
  item: Transaction;
  onClose: () => void;
  onEdit: () => void;
  onLending: () => void;
}) {
  const { finance, edit, discard } = useFinance(),
    { colors: c } = useTheme();
  const [confirm, setConfirm] = useState(false),
    [error, setError] = useState('');
  const currency = currencyOf(item);
  return (
    <>
      <Sheet title="Payment details" onClose={onClose}>
        <Card style={{ alignItems: 'center' }}>
          <Copy muted size={11}>
            {item.category.toUpperCase()}
          </Copy>
          <Amount value={item.amountPaise} currency={currency} size={42} />
          <Text style={[ui.title, { color: c.ink, textAlign: 'center' }]}>
            {item.recipient || 'Unknown recipient'}
          </Text>
          <Chip label={categoryFor(finance, item.expenseCategory).name} />
          <Copy muted size={12}>
            {dateText(transactionTime(item))} ·{' '}
            {timeText(transactionTime(item))}
          </Copy>
        </Card>
        <Setting
          title="Remarks"
          subtitle={item.remarks || 'Add a note'}
          onPress={onEdit}
        />
        <Setting
          title="Payment method"
          subtitle={`${methodLabels[item.method]}${
            item.bank && item.source === 'sms' ? ' · ' + item.bank : ''
          }${item.account ? ' · ••' + item.account : ''}`}
          onPress={onEdit}
        />
        <Setting
          title="Category"
          subtitle={categoryFor(finance, item.expenseCategory).name}
          onPress={onEdit}
        />
        <Setting
          title="Source"
          subtitle={
            item.source === 'sms' ? 'Detected from bank SMS' : 'Manually added'
          }
        />
        {item.location ? (
          <Setting
            title="Saved location"
            subtitle={`${
              item.location.approximate ? 'Approximate · ' : ''
            }${item.location.latitude.toFixed(
              4,
            )}, ${item.location.longitude.toFixed(4)} · ±${Math.round(
              item.location.accuracyMeters,
            )}m`}
            onPress={() =>
              Linking.openURL(
                `https://www.google.com/maps/search/?api=1&query=${
                  item.location!.latitude
                },${item.location!.longitude}`,
              )
            }
          />
        ) : (
          <Setting
            title="Payment location"
            subtitle={
              item.demo
                ? 'Not collected for sample payments.'
                : 'No location added.'
            }
          />
        )}
        {item.location ? (
          <Copy muted size={12}>
            {item.location.source === 'user_request'
              ? 'Added by you'
              : 'Recorded near SMS receipt'}{' '}
            · {dateText(item.location.capturedAt)} ·{' '}
            {timeText(item.location.capturedAt)}. This may differ from the
            payment location.
          </Copy>
        ) : (
          <LocationAction item={item} />
        )}
        <Button label="Edit transaction" onPress={onEdit} />
        {item.category === 'lent' ? (
          <Button
            label="View lending & repayments"
            secondary
            onPress={onLending}
          />
        ) : item.category === 'expense' ? (
          <Button
            label="Mark as money lent"
            secondary
            onPress={async () => {
              try {
                await edit({
                  ...item,
                  category: 'lent',
                  transactionAt: transactionTime(item),
                });
                onClose();
                onLending();
              } catch (e) {
                setError(String(e));
              }
            }}
          />
        ) : null}
        {error ? <Copy color={c.danger}>{error}</Copy> : null}
        <Button label="Discard entry" danger onPress={() => setConfirm(true)} />
      </Sheet>
      {confirm ? (
        <Confirm
          title="Discard this entry?"
          copy="This removes the entry from MoneyNoted and updates its totals. Your bank payment and SMS stay unchanged."
          label="Discard entry"
          onClose={() => setConfirm(false)}
          onConfirm={async () => {
            await discard(item.id);
            onClose();
          }}
        />
      ) : null}
    </>
  );
}
export type HistoryFilter = {
  category?: string;
  method?: PaymentMethodFilter;
  type?: string;
  from?: string;
  to?: string;
};
export function History({
  items,
  month,
  initial,
  onOpen,
}: {
  items: Transaction[];
  month: string;
  initial?: HistoryFilter;
  onOpen: (t: Transaction) => void;
}) {
  const { finance, preferences } = useFinance();
  const { colors: c } = useTheme();
  const today = useToday();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const [search, setSearch] = useState(''),
    [type, setType] = useState(initial?.type || 'all'),
    [category, setCategory] = useState(initial?.category || 'all'),
    [method, setMethod] = useState<PaymentMethodFilter>(
      initial?.method || 'all',
    ),
    [sort, setSort] = useState('newest'),
    [allDates, setAllDates] = useState(false),
    [filters, setFilters] = useState(false),
    [from, setFrom] = useState(initial?.from || ''),
    [to, setTo] = useState(initial?.to || '');
  const previousMonth = useRef(month);
  useEffect(() => {
    if (previousMonth.current === month) return;
    previousMonth.current = month;
    // An explicit month selection takes precedence over an older drill-down range.
    setFrom('');
    setTo('');
    setAllDates(false);
  }, [month]);
  let rows = items
    .filter(t => currencyOf(t) === preferences.currency)
    .filter(
      t =>
        (allDates ||
          from ||
          to ||
          new Date(transactionTime(t)).getFullYear() +
            '-' +
            String(new Date(transactionTime(t)).getMonth() + 1).padStart(
              2,
              '0',
            ) ===
            month) &&
        (type === 'all' || t.category === type) &&
        (category === 'all' || t.expenseCategory === category) &&
        `${t.recipient} ${t.remarks} ${t.bank} ${
          categoryFor(finance, t.expenseCategory).name
        }`
          .toLowerCase()
          .includes(search.toLowerCase()),
    );
  if (from)
    rows = rows.filter(
      t => transactionTime(t) >= new Date(from + 'T00:00:00').getTime(),
    );
  if (to)
    rows = rows.filter(
      t =>
        transactionTime(t) <
        new Date(new Date(to + 'T00:00:00').getTime() + 86400000).getTime(),
    );
  const methodScope = rows;
  rows = rows.filter(t => matchesPaymentMethod(t.method, method));
  const spent = sum(rows.filter(t => t.category === 'expense'));
  rows = rows.sort((a, b) =>
    sort === 'highest'
      ? b.amountPaise - a.amountPaise
      : sort === 'lowest'
      ? a.amountPaise - b.amountPaise
      : sort === 'oldest'
      ? transactionTime(a) - transactionTime(b)
      : transactionTime(b) - transactionTime(a),
  );
  const byDate = new Map<string, Transaction[]>();
  for (const row of rows) {
    const day = localDate(new Date(transactionTime(row)));
    const group = byDate.get(day);
    if (group) group.push(row);
    else byDate.set(day, [row]);
  }
  const days = [...byDate.entries()].sort(([a], [b]) =>
    sort === 'oldest' ? a.localeCompare(b) : b.localeCompare(a),
  );
  return (
    <>
      <View style={ui.row}>
        <View
          style={[
            historyStyles.search,
            { backgroundColor: c.surface, borderColor: c.line },
          ]}
        >
          <Icon name="search" color={c.muted} size={18} />
          <TextInput
            accessibilityLabel="Search transactions"
            value={search}
            onChangeText={setSearch}
            placeholder="Search payments"
            placeholderTextColor={c.muted}
            style={{
              flex: 1,
              minWidth: 0,
              color: c.ink,
              fontSize: 15,
              paddingVertical: 10,
            }}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Filters & sort"
          accessibilityState={{ expanded: filters }}
          onPress={() => setFilters(true)}
          style={[historyStyles.filterButton, { backgroundColor: c.subtle }]}
        >
          <Icon name="filters" color={c.ink} size={20} />
        </Pressable>
      </View>
      <PaymentMethodFilters
        value={method}
        onChange={setMethod}
        items={methodScope}
        currency={preferences.currency}
      />
      {filters ? (
        <Sheet
          title="Filters & sort"
          onClose={() => setFilters(false)}
          footer={
            <Button label="Show results" onPress={() => setFilters(false)} />
          }
        >
          <Chip
            label="All dates"
            selected={allDates}
            onPress={() => setAllDates(!allDates)}
          />
          <Select
            label="Type"
            value={type}
            onChange={setType}
            options={[
              { value: 'all', label: 'All types' },
              { value: 'expense', label: 'Expense' },
              { value: 'income', label: 'Income' },
              { value: 'lent', label: 'Lent money' },
              { value: 'transfer', label: 'Transfer / card bill' },
            ]}
          />
          <Select
            label="Filter category"
            value={category}
            onChange={setCategory}
            options={[
              { value: 'all', label: 'All categories' },
              ...allCategories(finance).map(c => ({
                value: c.id,
                label: c.name,
              })),
              ...incomeCategories.map(c => ({ value: c.id, label: c.name })),
            ]}
          />
          <Select
            label="Filter payment method"
            value={method}
            onChange={setMethod}
            options={paymentMethodOptions}
          />
          <Select
            label="Sort transactions"
            value={sort}
            onChange={setSort}
            options={[
              { value: 'newest', label: 'Newest first' },
              { value: 'oldest', label: 'Oldest first' },
              { value: 'highest', label: 'Highest amount per day' },
              { value: 'lowest', label: 'Lowest amount per day' },
            ]}
          />
          <DateField
            label="From date · optional (YYYY-MM-DD)"
            value={from}
            onChangeText={setFrom}
          />
          <DateField
            label="To date · optional (YYYY-MM-DD)"
            value={to}
            onChangeText={setTo}
          />
          <Button
            label="Clear filters"
            secondary
            onPress={() => {
              setType('all');
              setCategory('all');
              setMethod('all');
              setFrom('');
              setTo('');
              setSearch('');
              setAllDates(false);
              setSort('newest');
              setFilters(false);
            }}
          />
        </Sheet>
      ) : null}
      <View style={{ gap: 3 }}>
        <Copy muted size={12}>
          Spent · {paymentMethodLabel(method)}
        </Copy>
        <Amount
          value={spent}
          currency={preferences.currency}
          size={32}
          label="Filtered history spending"
          fit
        />
        <View style={ui.spread}>
          <Copy muted size={11}>
            {from || to
              ? `${from || 'Start'} – ${to || 'Today'}`
              : allDates
              ? 'All dates'
              : monthLabel(month)}
            {' · '}Expenses only
          </Copy>
          <Copy muted size={12}>
            {rows.length} {rows.length === 1 ? 'entry' : 'entries'}
          </Copy>
        </View>
      </View>
      {rows.length ? (
        days.map(([day, transactions]) => {
          const relative =
            day === localDate(today)
              ? 'Today'
              : day === localDate(yesterday)
              ? 'Yesterday'
              : '';
          return (
            <View
              key={day}
              testID={`history-day-${day}`}
              style={historyStyles.day}
            >
              <Text accessibilityRole="header" style={historyStyles.heading}>
                <Copy muted size={12}>
                  {relative ? `${relative} · ` : ''}
                  {dateText(transactionTime(transactions[0]))}
                </Copy>
              </Text>
              <GlassPanel
                style={[historyStyles.entries, { backgroundColor: c.surface }]}
              >
                {transactions.map(t => (
                  <TransactionRow
                    key={t.id}
                    item={t}
                    groupedByDate
                    onPress={() => onOpen(t)}
                  />
                ))}
              </GlassPanel>
            </View>
          );
        })
      ) : (
        <Empty
          title="No matching entries"
          copy="Try another month, a broader date range or fewer filters."
          icon="search"
        />
      )}
    </>
  );
}
const historyStyles = StyleSheet.create({
  search: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  filterButton: {
    height: 46,
    width: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: { gap: 4, marginBottom: 4 },
  heading: { paddingTop: 4, paddingBottom: 4 },
  entries: { paddingHorizontal: 14, borderRadius: 18 },
});
