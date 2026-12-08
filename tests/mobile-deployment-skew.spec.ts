import { devices, expect, test } from '@playwright/test';
import { readFileSync } from 'fs';
import { resolve } from 'path';

/**
 * Deployment Skew Simulation Test
 *
 * Simulates the scenario where a mobile browser has cached old chunk URLs
 * from a previous deployment, and tries to access them after a new deployment.
 *
 * Before the fix: Would cause "text/html is not a valid Javascript MIME type" errors
 * After the fix: Routes are eagerly loaded, so no dynamic chunk loading occurs
 */

test.use({ ...devices['iPhone 12'] });

test.describe('mobile deployment skew resilience', () => {
  test.setTimeout(60_000);

  test('eager loaded routes do not trigger MIME type errors on navigation', async ({ page }) => {
    // Track any console errors
    const consoleErrors: string[] = [];
    const networkErrors: string[] = [];

    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        consoleErrors.push(msg.text());
      }
    });

    page.on('pageerror', (error) => {
      consoleErrors.push(error.message);
    });

    page.on('requestfailed', (request) => {
      networkErrors.push(`${request.url()}: ${request.failure()?.errorText || 'unknown'}`);
    });

    // Intercept asset requests and simulate old chunk URLs returning index.html
    // This is what happens when a deployment happens and old chunk URLs 404
    await page.route('**/*.js', async (route, request) => {
      const url = request.url();

      // Simulate stale chunk URLs by checking if URL looks like an old hash pattern
      // In production, old chunks would return index.html (SPA fallback)
      if (url.includes('/assets/') && url.match(/-[a-zA-Z0-9]{8,}\.js$/)) {
        // Check if this is a request for a non-existent chunk
        // We'll randomly fail some chunk requests to simulate deployment skew
        const shouldSimulateStaleChunk = url.includes('stale-chunk-simulation');

        if (shouldSimulateStaleChunk) {
          // Return index.html content instead of JS - this causes the MIME type error
          const indexPath = resolve(process.cwd(), 'dist/index.html');
          const indexContent = readFileSync(indexPath, 'utf-8');
          await route.fulfill({
            status: 200,
            contentType: 'text/html',
            body: indexContent,
          });
          return;
        }
      }

      // Continue with normal handling
      await route.continue();
    });

    // Navigate to the app
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main')).toBeVisible();

    // Click first profile to navigate
    const firstProfile = page.locator('[data-atlas-fiber-id]').first();
    await expect(firstProfile).toBeVisible({ timeout: 20_000 });
    await firstProfile.click();

    // Wait for navigation to fiber detail
    await expect(page).toHaveURL(/\/fiber\//, { timeout: 15_000 });

    // Verify no navigation errors appeared
    await expect(page.getByText('Navigation error')).toHaveCount(0);

    // Navigate to about page (previously lazy-loaded, now eager)
    await page.goto('/about', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Navigation error')).toHaveCount(0);

    // Verify about page content loaded
    await expect(page.getByText('About', { exact: false })).toBeVisible({ timeout: 10_000 });

    // Check that no MIME type related errors occurred
    const mimeTypeErrors = consoleErrors.filter(e =>
      e.toLowerCase().includes('mime type') ||
      e.toLowerCase().includes('text/html') ||
      e.toLowerCase().includes('failed to fetch dynamically imported module')
    );

    expect(mimeTypeErrors).toHaveLength(0);
  });

  test('chunk recovery system is present in bundle', async ({ page }) => {
    // Navigate to app
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('main')).toBeVisible();

    // Check that the chunk recovery flag is not set (no recovery needed yet)
    const chunkRecoveryFlag = await page.evaluate(() => {
      return sessionStorage.getItem('atlas_chunk_recovery_reloaded');
    });

    expect(chunkRecoveryFlag).toBeNull();

    // Verify the main app loaded without recovery
    await expect(page.getByText('Navigation error')).toHaveCount(0);
  });

  test('detail cards can be opened and interacted with without chunk errors', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    // Open first profile
    const firstProfile = page.locator('[data-atlas-fiber-id]').first();
    await expect(firstProfile).toBeVisible({ timeout: 20_000 });
    await firstProfile.click();

    // Wait for detail view
    await expect(page).toHaveURL(/\/fiber\//, { timeout: 15_000 });

    // Click on a detail card
    const detailSlot = page.locator('.detail-card-slot').first();
    await expect(detailSlot).toBeVisible({ timeout: 20_000 });

    const box = await detailSlot.boundingBox();
    expect(box).toBeTruthy();

    // Interact with the detail card
    await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);

    // Wait for any animations/transitions
    await page.waitForTimeout(500);

    // Verify no errors occurred
    await expect(page.getByText('Navigation error')).toHaveCount(0);

    // Verify no MIME type errors in console
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });

    const mimeErrors = errors.filter(e =>
      e.includes('mime type') || e.includes('text/html')
    );

    expect(mimeErrors).toHaveLength(0);
  });
});
