import { test, expect } from '@playwright/test';

test('Midnight Navy surfaces, medium corners and payment popup follow Light and Dark preferences', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install({ time: new Date(2026, 10, 15, 18) });
  await page.goto('/');
  await page
    .getByRole('button', { name: 'Manage budgets', exact: true })
    .waitFor();
  await page.evaluate(() => {
    const template = JSON.parse(
      localStorage.getItem('trace.browser-demo.v1')!,
    )[0];
    const rows = [
      {
        ...template,
        id: 'blue-coffee',
        recipient: 'Blue Tokai',
        amountPaise: 24000,
        expenseCategory: 'food',
        category: 'expense',
      },
      {
        ...template,
        id: 'blue-market',
        recipient: 'Fresh Market',
        amountPaise: 128000,
        expenseCategory: 'groceries',
        category: 'expense',
      },
      {
        ...template,
        id: 'blue-travel',
        recipient: 'Uber',
        amountPaise: 31000,
        expenseCategory: 'travel',
        category: 'expense',
      },
      {
        ...template,
        id: 'blue-salary',
        recipient: 'Salary',
        amountPaise: 6000000,
        expenseCategory: 'income_salary',
        category: 'income',
      },
    ].map((t, i) => ({
      ...t,
      currency: 'INR',
      receivedAt: new Date(2026, 10, i === 0 ? 15 : 14, 12, 30).getTime(),
      transactionAt: null,
    }));
    localStorage.setItem('trace.browser-demo.v1', JSON.stringify(rows));
    const state = JSON.parse(
      localStorage.getItem('trace.finance.demo.v1') || '{}',
    );
    localStorage.setItem(
      'trace.finance.demo.v1',
      JSON.stringify({
        ...state,
        version: 1,
        months: {
          'INR:2026-11': { budget: 3000000, savingsTarget: null, limits: {} },
        },
        defaults: {},
        categories: [],
        repayments: [],
        goals: [
          {
            id: 'blue-laptop',
            name: 'Laptop fund',
            target: 8000000,
            currency: 'INR',
            due: '',
            icon: 'laptop',
          },
          {
            id: 'blue-holiday',
            name: 'Holiday fund',
            target: 5000000,
            currency: 'INR',
            due: '',
            icon: 'car',
          },
        ],
        contributions: [
          {
            id: 'blue-saved',
            goalId: 'blue-laptop',
            amount: 3250000,
            at: Date.now(),
            note: '',
          },
        ],
      }),
    );
  });
  await page.reload();
  for (const [theme, income, expense, popup] of [
    [
      'Light',
      'rgb(255, 255, 255)',
      'rgb(237, 242, 252)',
      'rgba(255, 255, 255, 0.9)',
    ],
    ['Dark', 'rgb(20, 40, 63)', 'rgb(26, 49, 73)', 'rgba(20, 40, 63, 0.9)'],
  ]) {
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('button', { name: 'Appearance', exact: true }).click();
    await page.getByRole('button', { name: theme, exact: true }).click();
    await page.getByRole('button', { name: 'Home', exact: true }).click();
    const incomeCard = page.getByTestId('monthly-income-card');
    const expenseCard = page.getByTestId('monthly-expense-card');
    await expect(incomeCard).toHaveCSS('background-color', income);
    await expect(expenseCard).toHaveCSS('background-color', expense);
    for (const card of [
      incomeCard,
      expenseCard,
      page.getByTestId('today-spend-card'),
      page.getByTestId('budget-summary'),
      page.getByTestId('recent-activity-section'),
    ]) {
      await expect(card).toHaveCSS('border-radius', '18px');
    }
    const finish = page.getByTestId('surface-finish');
    await expect(finish.first()).toBeVisible();
    await expect(page.getByTestId('glass-bottom-navigation')).toBeVisible();
    await expect(incomeCard).toHaveCSS('opacity', '1');
    await page.screenshot({
      path: `artifacts/carbon-cobalt/home-${theme.toLowerCase()}.png`,
    });
    await page
      .getByRole('button', { name: 'Expand savings funds', exact: true })
      .click();
    await expect(
      page.getByRole('button', { name: 'Open Holiday fund goal', exact: true }),
    ).toBeVisible();
    await page.screenshot({
      path: `artifacts/carbon-cobalt/funds-${theme.toLowerCase()}.png`,
    });
    await page
      .getByRole('button', { name: 'Savings goals', exact: true })
      .click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page
      .getByRole('button', { name: 'Payment detection', exact: true })
      .click();
    await page
      .getByRole('button', { name: 'Preview payment popup', exact: true })
      .click();
    await expect(page.getByTestId('incoming-payment-popup')).toHaveCSS(
      'background-color',
      popup,
    );
    await expect(page.getByTestId('incoming-payment-popup')).toHaveCSS(
      'border-radius',
      '18px',
    );
    await page.screenshot({
      path: `artifacts/carbon-cobalt/popup-${theme.toLowerCase()}.png`,
    });
    await page.clock.runFor(5500);
    await expect(page.getByTestId('incoming-payment-popup')).not.toBeVisible();
    await page.evaluate(() => {
      const rows = JSON.parse(localStorage.getItem('trace.browser-demo.v1')!);
      localStorage.setItem(
        'trace.browser-demo.v1',
        JSON.stringify(
          rows.filter((row: { id: string }) => row.id.startsWith('blue-')),
        ),
      );
    });
    await page.reload();
  }
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
  });
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page
    .getByRole('button', { name: 'Payment detection', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Preview payment popup', exact: true })
    .click();
  await expect(page.getByTestId('glass-finish-dark').first()).toHaveCSS(
    'background-color',
    'rgb(20, 40, 63)',
  );
  await expect(page.getByTestId('glass-finish-dark').first()).toHaveCSS(
    'backdrop-filter',
    'none',
  );
  await page.screenshot({
    path: 'artifacts/carbon-cobalt/reduced-transparency.png',
  });
  await page.clock.runFor(5500);
  await page.getByRole('button', { name: 'Home', exact: true }).click();
  await page.setViewportSize({ width: 320, height: 740 });
  await expect(page.getByTestId('silver-hero-art')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test('a new ledger starts in Midnight Navy while preserving explicit appearance choices', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByTestId('monthly-income-card')).toHaveCSS(
    'background-color',
    'rgb(20, 40, 63)',
  );
  // Larger amounts take the full row; decorative art is reserved for short totals.
  await expect(page.getByTestId('silver-hero-art')).toHaveCount(0);
  await page.getByRole('button', { name: 'Hide amounts', exact: true }).click();
  await expect(page.getByTestId('silver-hero-art')).toHaveCount(0);
  await expect(page.getByLabel("Today's expenses", { exact: true })).toHaveText(
    '••••',
  );
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Appearance', exact: true }).click();
  await page
    .getByRole('button', { name: 'System default', exact: true })
    .click();
  await page.reload();
  await expect(page.getByTestId('monthly-income-card')).toHaveCSS(
    'background-color',
    'rgb(255, 255, 255)',
  );
});
