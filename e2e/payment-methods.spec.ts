import { test, expect, type Page } from '@playwright/test';

test.use({ timezoneId: 'Asia/Kolkata' });
async function setup(page: Page, screen: 'History' | 'Analytics') {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date('2026-11-22T18:00:00+05:30') });
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Manage budgets', exact: true })
    .waitFor();
  await page.evaluate(() => {
    const template = JSON.parse(
      localStorage.getItem('trace.browser-demo.v1')!,
    )[0];
    const entries = [
      ['UPI shop', '2026-11-22', 10000, 'UPI', 'expense', 'INR', 'groceries'],
      [
        'Generic card shop',
        '2026-11-22',
        20000,
        'CARD',
        'expense',
        'INR',
        'groceries',
      ],
      [
        'Debit card shop',
        '2026-11-21',
        30000,
        'DEBIT_CARD',
        'expense',
        'INR',
        'food',
      ],
      [
        'Credit card shop',
        '2026-11-20',
        40000,
        'CREDIT_CARD',
        'expense',
        'INR',
        'travel',
      ],
      ['Cash shop', '2026-11-19', 50000, 'CASH', 'expense', 'INR', 'groceries'],
      ['Bank shop', '2026-11-18', 60000, 'BANK', 'expense', 'INR', 'bills'],
      [
        'Salary',
        '2026-11-01',
        900000,
        'BANK',
        'income',
        'INR',
        'income_salary',
      ],
      [
        'Card bill repayment',
        '2026-11-02',
        800000,
        'UPI',
        'transfer',
        'INR',
        'bills',
      ],
      ['Lent payment', '2026-11-03', 700000, 'UPI', 'lent', 'INR', 'other'],
      [
        'Foreign card shop',
        '2026-11-22',
        600000,
        'CARD',
        'expense',
        'USD',
        'food',
      ],
      [
        'Prior UPI shop',
        '2026-10-31',
        70000,
        'UPI',
        'expense',
        'INR',
        'groceries',
      ],
      [
        'Prior card shop',
        '2026-10-31',
        80000,
        'CARD',
        'expense',
        'INR',
        'groceries',
      ],
      [
        'Prior early card',
        '2026-10-20',
        10000,
        'DEBIT_CARD',
        'expense',
        'INR',
        'food',
      ],
      [
        'Prior cash shop',
        '2026-10-31',
        90000,
        'CASH',
        'expense',
        'INR',
        'food',
      ],
    ].map(
      ([
        recipient,
        date,
        amountPaise,
        method,
        category,
        currency,
        expenseCategory,
      ]) => ({
        ...template,
        id: recipient,
        recipient,
        amountPaise,
        method,
        category,
        currency,
        expenseCategory,
        receivedAt: Date.now(),
        transactionAt: new Date(date + 'T12:00:00+05:30').getTime(),
      }),
    );
    localStorage.setItem('trace.browser-demo.v1', JSON.stringify(entries));
  });
  await page.reload();
  await page.getByRole('button', { name: screen, exact: true }).click();
}
const filter = (page: Page, method: string) =>
  page.getByRole('button', { name: `Filter by ${method}`, exact: true });
async function select(page: Page, label: string, option: string) {
  const historyFilter = [
    'Filter payment method',
    'Filter category',
    'Sort transactions',
    'Type',
  ].includes(label);
  if (
    historyFilter &&
    !(await page.getByRole('button', { name: label, exact: true }).isVisible())
  )
    await page
      .getByRole('button', { name: 'Filters & sort', exact: true })
      .click();
  await page.getByRole('button', { name: label, exact: true }).click();
  await page.getByRole('radio', { name: option, exact: true }).click();
  if (historyFilter)
    await page
      .getByRole('button', { name: 'Show results', exact: true })
      .click();
}
async function month(page: Page, current: string, next: string) {
  await page.getByRole('button', { name: current, exact: true }).click();
  await page.getByRole('button', { name: next, exact: true }).click();
}

test('History exposes monthly UPI, grouped card and cash totals and preserves method when switching month', async ({
  page,
}) => {
  await setup(page, 'History');
  await expect(filter(page, 'UPI')).toContainText('₹100');
  await expect(filter(page, 'Cards')).toContainText('₹900');
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹2,100');
  await filter(page, 'Cards').click();
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹900');
  for (const recipient of [
    'Generic card shop',
    'Debit card shop',
    'Credit card shop',
  ])
    await expect(
      page.getByRole('button', { name: new RegExp(`^Edit ${recipient} ₹`) }),
    ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Edit UPI shop/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: /^Edit Foreign card shop/ }),
  ).toHaveCount(0);
  await page.screenshot({
    path: 'artifacts/payment-methods/history-cards.png',
    fullPage: true,
  });
  await month(page, 'Nov 2026', 'October 2026');
  await expect(filter(page, 'Cards')).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹900');
  await expect(
    page.getByRole('button', {
      name: 'Edit Prior card shop ₹800',
      exact: true,
    }),
  ).toBeVisible();
  await filter(page, 'UPI').click();
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹700');
  await filter(page, 'Cash').click();
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹900');
  await month(page, 'Oct 2026', 'November 2026');
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹500');
});

test('History combines payment methods with category/search filters and exact card subtypes without creating data', async ({
  page,
}) => {
  await setup(page, 'History');
  const before = await page.evaluate(() =>
    localStorage.getItem('trace.browser-demo.v1'),
  );
  await filter(page, 'Cards').click();
  await page
    .getByRole('button', { name: 'Filters & sort', exact: true })
    .click();
  await select(page, 'Filter payment method', 'Credit card');
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹400');
  await select(page, 'Filter payment method', 'Cards');
  await select(page, 'Filter category', 'Groceries');
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹200');
  await page
    .getByRole('textbox', { name: 'Search transactions', exact: true })
    .fill('Unknown shop');
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹0');
  await expect(
    page.getByText('No matching entries', { exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Filters & sort', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Clear filters', exact: true })
    .click();
  await expect(filter(page, 'All methods')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹2,100');
  expect(
    await page.evaluate(() => localStorage.getItem('trace.browser-demo.v1')),
  ).toBe(before);
});

test('Analytics applies card method to Overview, Categories, Compare and comparison History drill-down', async ({
  page,
}) => {
  await setup(page, 'Analytics');
  await filter(page, 'Cards').click();
  await expect(
    page.getByLabel('Spending in selected range', { exact: true }),
  ).toHaveText('₹900');
  await select(page, 'Card type', 'Credit card');
  await expect(
    page.getByLabel('Spending in selected range', { exact: true }),
  ).toHaveText('₹400');
  await select(page, 'Card type', 'Card · unspecified');
  await expect(
    page.getByLabel('Spending in selected range', { exact: true }),
  ).toHaveText('₹200');
  await filter(page, 'Cards').click();
  await page.getByRole('tab', { name: 'Categories', exact: true }).click();
  await expect(
    page.getByLabel('Category spending total', { exact: true }),
  ).toHaveText('₹900');
  await page.getByRole('tab', { name: 'Compare', exact: true }).click();
  await expect(
    page.getByLabel('Comparison target spending', { exact: true }),
  ).toHaveText('₹900');
  await expect(
    page.getByRole('button', { name: 'View Oct 2026 payments', exact: true }),
  ).toContainText('₹900');
  await expect(
    page.getByRole('button', { name: 'Choose comparison month', exact: true }),
  ).toContainText('1–31 Oct 2026');
  await page.screenshot({
    path: 'artifacts/payment-methods/analytics-compare-cards.png',
    fullPage: true,
  });
  await page
    .getByRole('button', { name: 'View Oct 2026 payments', exact: true })
    .click();
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹900');
  await expect(filter(page, 'Cards')).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('button', {
      name: 'Edit Prior card shop ₹800',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Edit Prior UPI shop/ }),
  ).toHaveCount(0);
  // Changing the header month must supersede October's drill-down dates.
  await month(page, 'Nov 2026', 'September 2026');
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹0');
  await expect(
    page.getByText('No matching entries', { exact: true }),
  ).toBeVisible();
});

test('Analytics retains method across months and custom date ranges, including an empty method', async ({
  page,
}) => {
  await setup(page, 'Analytics');
  await page.setViewportSize({ width: 320, height: 844 });
  await filter(page, 'UPI').click();
  await expect(
    page.getByLabel('Spending in selected range', { exact: true }),
  ).toHaveText('₹100');
  await month(page, 'Nov 2026', 'October 2026');
  await expect(
    page.getByLabel('Spending in selected range', { exact: true }),
  ).toHaveText('₹700');
  await page
    .getByRole('button', { name: 'Choose analytics date range', exact: true })
    .click();
  await page
    .getByLabel('Analytics from date (YYYY-MM-DD)', { exact: true })
    .fill('2026-10-01');
  await page
    .getByLabel('Analytics to date (YYYY-MM-DD)', { exact: true })
    .fill('2026-10-22');
  await page
    .getByRole('button', { name: 'Apply date range', exact: true })
    .click();
  await expect(
    page.getByLabel('Spending in selected range', { exact: true }),
  ).toHaveText('₹0');
  await filter(page, 'Cards').click();
  await expect(
    page.getByLabel('Spending in selected range', { exact: true }),
  ).toHaveText('₹100');
  await page.screenshot({
    path: 'artifacts/payment-methods/analytics-narrow.png',
    fullPage: true,
  });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page
    .getByRole('button', { name: 'View filtered payments', exact: true })
    .click();
  await expect(
    page.getByLabel('Filtered history spending', { exact: true }),
  ).toHaveText('₹100');
  await expect(
    page.getByRole('button', {
      name: 'Edit Prior early card ₹100',
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: /^Edit Prior card shop/ }),
  ).toHaveCount(0);
});
