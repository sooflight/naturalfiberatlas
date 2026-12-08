import { devices, expect, test } from '@playwright/test';

test.use({ ...devices['iPhone 12'] });

/**
 * Regression: opening a profile on a phone must show the single-column profile view
 * (MobileDetailView) without router/module errors (e.g. invalid /fiber/... paths or failed
 * overlay chunk loads surfacing as "Navigation error"), and the site header must stay usable.
 */
test.describe('mobile fiber + detail flow', () => {
  test.setTimeout(90_000);

  test('opens profile from grid, shows the phone profile view, no navigation error', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main')).toBeVisible();

    const firstProfile = page.locator('[data-atlas-fiber-id]').first();
    await expect(firstProfile).toBeVisible({ timeout: 20_000 });
    await firstProfile.click();

    await expect(page).toHaveURL(/\/fiber\//, { timeout: 15_000 });
    await expect(page.getByText('Navigation error')).toHaveCount(0);

    const profileView = page.locator('.mobile-detail-scroll');
    await expect(profileView).toBeVisible({ timeout: 20_000 });
    /* Phones lay no plates into the two-column grid behind the profile view. */
    await expect(page.locator('.detail-card-slot')).toHaveCount(0);

    /* Tap the first plate after the hero (ScreenPlate / in-card scroll — must not crash). */
    const firstPlate = page.locator('.mobile-detail-snap').nth(1);
    await firstPlate.scrollIntoViewIfNeeded();
    const box = await firstPlate.boundingBox();
    expect(box).toBeTruthy();
    await page.mouse.click(box!.x + box!.width / 2, box!.y + Math.min(box!.height / 2, 120));
    await expect(page.getByText('Navigation error')).toHaveCount(0);

    /* The header's wordmark stays above the profile view and returns to the grid. */
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /^Natural Fiber Atlas$/ }).first().click();
    await expect.poll(() => page.evaluate(() => window.location.pathname)).toBe('/');
    await expect(profileView).toHaveCount(0);
  });
});
