import { test, expect } from '@playwright/test';

test('location is an optional foreground action, not an automatic setting', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page
    .getByRole('button', { name: 'Payment location', exact: true })
    .click();
  await expect(
    page.getByText('Location is optional', { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      'Location is never requested just because an SMS arrives. Ignoring it does not affect payment recording.',
      { exact: true },
    ),
  ).toBeVisible();
  await expect(
    page.getByRole('switch', { name: 'Save payment location', exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('button', { name: 'Background location', exact: true }),
  ).toHaveCount(0);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page
    .getByRole('button', { name: 'Payment detection', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Preview payment popup', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Add current location', exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Show payment details', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Add current location', exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByText(
      'Location is available for real entries in the Android app. Sample payments do not collect location.',
      { exact: true },
    ),
  ).toBeVisible();
  await page.screenshot({
    path: 'artifacts/location-on-demand/popup-expanded.png',
  });
  await page.getByRole('button', { name: 'Save now', exact: true }).click();
  const rows = await page.evaluate(() =>
    JSON.parse(localStorage.getItem('trace.browser-demo.v1') || '[]'),
  );
  expect(rows[0].amountPaise).toBe(24000);
  expect(rows[0].location).toBeNull();
});
