import { devices, expect, test } from '@playwright/test';

test.use({ ...devices['iPhone 12'] });

/**
 * Regression: mobile profile open + detail plates must not hit router/module errors
 * (e.g. invalid /fiber/... paths or failed overlay chunk loads surfacing as "Navigation error").
 */
test.describe('mobile fiber + detail flow', () => {
  test.setTimeout(90_000);

  test('opens profile from grid, shows detail slots, no navigation error', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main')).toBeVisible();

    const firstProfile = page.locator('[data-atlas-fiber-id]').first();
    await expect(firstProfile).toBeVisible({ timeout: 20_000 });
    await firstProfile.click();

    await expect(page).toHaveURL(/\/fiber\//, { timeout: 15_000 });
    await expect(page.getByText('Navigation error')).toHaveCount(0);

    const detailSlot = page.locator('.detail-card-slot').first();
    await expect(detailSlot).toBeVisible({ timeout: 20_000 });

    /* Tap center of first detail plate (ScreenPlate / lightbox / in-card scroll — must not crash). */
    const box = await detailSlot.boundingBox();
    expect(box).toBeTruthy();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await expect(page.getByText('Navigation error')).toHaveCount(0);
  });
});
