import { test, expect } from '@playwright/test';

test('popup preference persists without changing capture, history or explicit preview', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const initialRows = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('trace.browser-demo.v1') || '[]'),
  );
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page
    .getByRole('button', { name: 'Payment detection', exact: true })
    .click();
  const toggle = page.getByRole('switch', {
    name: 'Show payment popups',
    exact: true,
  });
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(
    page.getByText(
      'Payments still save automatically. Notifications follow Android notification settings.',
      { exact: true },
    ),
  ).toBeVisible();
  await page.screenshot({
    path: 'artifacts/privacy-popup-controls/popups-off.png',
  });
  await page.reload();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page
    .getByRole('button', { name: 'Payment detection', exact: true })
    .click();
  await expect(toggle).not.toBeChecked();
  expect(
    await page.evaluate(() =>
      JSON.parse(localStorage.getItem('trace.browser-demo.v1') || '[]'),
    ),
  ).toEqual(initialRows);
  // Manual review is a deliberate action and remains available with auto cards off.
  await page
    .getByRole('button', { name: 'Preview payment popup', exact: true })
    .click();
  await expect(page.getByTestId('incoming-payment-popup')).toBeVisible();
  await page
    .getByRole('button', { name: 'Dismiss payment popup', exact: true })
    .click();
  await expect(page.getByTestId('incoming-payment-popup')).toHaveCount(0);
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('trace.browser-demo.v1') || '[]')
          .length,
    ),
  ).toBe(initialRows.length + 1);
  await toggle.click();
  await expect(toggle).toBeChecked();
});

test('bundled policy is accessible from Settings and before SMS consent', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page
    .getByRole('button', { name: 'Privacy policy', exact: true })
    .click();
  await expect(page.getByTestId('privacy-policy')).toBeVisible();
  await expect(
    page.getByText('satyamlearnings@gmail.com', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('+91 9548149557', { exact: true })).toBeVisible();
  await page.screenshot({
    path: 'artifacts/privacy-popup-controls/policy-in-app.png',
  });
  await page
    .getByText('10. Retention, deletion and your controls', { exact: true })
    .scrollIntoViewIfNeeded();
  await expect(
    page.getByText('10. Retention, deletion and your controls', {
      exact: true,
    }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page
    .getByRole('button', { name: 'Payment detection', exact: true })
    .click();
  await page
    .getByRole('switch', {
      name: 'Automatically capture payments',
      exact: true,
    })
    .click();
  await page
    .getByRole('button', { name: 'Read privacy policy', exact: true })
    .click();
  await expect(page.getByTestId('privacy-policy')).toBeVisible();
  expect(
    await page.evaluate(
      () =>
        JSON.parse(localStorage.getItem('trace.preferences.v1') || '{}')
          .paymentPopups,
    ),
  ).toBeUndefined();
});

test('hosting-ready policy is readable without JavaScript and contains no third-party assets', async ({
  browser,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  try {
    await page.goto('/privacy.html');
    await expect(
      page.getByRole('heading', { name: 'Privacy policy', exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole('link', {
        name: 'satyamlearnings@gmail.com',
        exact: true,
      }),
    ).toHaveAttribute('href', 'mailto:satyamlearnings@gmail.com');
    await expect(
      page.getByRole('link', { name: '+91 9548149557', exact: true }),
    ).toHaveAttribute('href', 'tel:+919548149557');
    await expect(
      page.locator('script, iframe, form, img, link[rel="stylesheet"]'),
    ).toHaveCount(0);
    expect(
      await page.locator('body').evaluate(el => el.scrollWidth <= innerWidth),
    ).toBe(true);
    await page.screenshot({
      path: 'artifacts/privacy-popup-controls/policy-web.png',
      fullPage: true,
    });
  } finally {
    await context.close();
  }
});
