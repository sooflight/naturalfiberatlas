import { devices, expect, test } from '@playwright/test';

test.use({ ...devices['iPhone 12'] });

test.describe('mobile top nav scroll collapse', () => {
  test('wordmark row is fixed while search and category are in secondary chrome', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 45_000 });
    await expect(page.getByRole('button', { name: 'Natural Fiber Atlas' })).toBeVisible({ timeout: 15_000 });

    // Verify secondary chrome (search + category) exists
    const secondary = page.getByTestId('atlas-mobile-secondary-chrome');
    await expect(secondary).toBeVisible({ timeout: 10_000 });

    // Verify search input is inside secondary chrome
    const searchInput = secondary.locator('input[aria-label="Search fibers"]');
    await expect(searchInput).toBeVisible();

    // Verify category slot is inside secondary chrome
    const categorySlot = secondary.locator('[data-testid="atlas-nav-category-slot"]');
    await expect(categorySlot).toBeVisible();

    // Scroll down - the wordmark should stay visible (fixed) while secondary chrome scrolls away
    await page.evaluate(() => {
      window.scrollTo({ top: 500, behavior: 'instant' });
    });

    // Wordmark should still be visible after scroll
    await expect(page.getByRole('button', { name: 'Natural Fiber Atlas' })).toBeVisible();
  });
});
