import { expect, test } from '@playwright/test';

test.skip(process.env.VITE_SHOP !== '1', 'Requires the opt-in shop build');
test.use({ locale: 'en-US' });

test.beforeEach(async ({ page }) => {
  // Keep these browser checks independent of any running API or payment service.
  await page.route('**/api/**', route => route.abort());
  await page.route('**/api/me', route => route.fulfill({
    json: { id: 1, email: 'owner@example.com', is_admin: true },
  }));
});

test('clearing a listing price does not save it as zero', async ({ page }) => {
  const writes: string[] = [];
  await page.route('**/api/admin/products', route => {
    if (route.request().method() !== 'GET') writes.push(route.request().method());
    return route.fulfill({ json: [] });
  });
  await page.goto('shop/admin.html');
  await page.getByLabel(/^SKU/).fill('example');
  await page.getByLabel(/^Title/).fill('Example');
  const price = page.getByLabel(/^Price/);
  await price.fill('123');
  await price.fill('');
  await page.getByRole('button', { name: 'Save listing' }).click();
  await expect(page.getByText('Price must be a whole number of minor units.')).toBeVisible();
  await expect(price).toHaveValue('');
  expect(writes).toEqual([]);
});

test('cart disables checkout when the total exceeds the safe integer range', async ({ page }) => {
  await page.route('**/api/products', route => route.fulfill({
    json: [{ id: 1, name: 'Key', title: 'Key', kind: 'digital', currency: 'usd', price_cents: Number.MAX_SAFE_INTEGER, previews: [] }],
  }));
  await page.goto('shop/');
  await page.getByRole('button', { name: 'Add to cart' }).click();
  const checkout = page.getByRole('button', { name: 'Checkout securely' });
  await expect(checkout).toBeEnabled();
  await expect(page.locator('.shop__total strong')).toHaveText('$90,071,992,547,409.91');
  await page.getByRole('button', { name: /Add another/ }).click();
  await expect(checkout).toBeDisabled();
  await expect(page.locator('.shop__total')).toContainText('Amount too large');
});

test('checkout return requests and displays the exact decimal order ID', async ({ page }) => {
  const id = '9007199254740993';
  await page.route(`**/api/orders/${id}/deliverables`, route => route.fulfill({
    json: { order_id: Number(id), status: 'pending', created_at: 0, items: [] },
  }));
  await page.goto(`shop/success.html?order=${id}`);
  await expect(page.locator('.shop__order-summary')).toContainText(`#${id}`);
});
