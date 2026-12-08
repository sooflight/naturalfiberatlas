import { expect, test } from '@playwright/test';

test.describe('mobile viewport shell height', () => {
  const viewports = [
    { width: 390, height: 844 },
    { width: 375, height: 667 },
  ];

  for (const viewport of viewports) {
    test(`TopNav shell height matches viewport at ${viewport.width}x${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto('/', { waitUntil: 'domcontentloaded', timeout: 45000 });
      await expect(page.getByRole('button', { name: 'Natural Fiber Atlas' })).toBeVisible({ timeout: 15000 });

      /* WebKit can report a transient inflated layout for dvh before the first stable frame.
         Mobile uses document scroll: shell is at least viewport tall (often taller when the grid is long). */
      await expect
        .poll(
          async () => {
            return page.evaluate(() => {
              const wordmarkButton = Array.from(document.querySelectorAll('button')).find(
                (button) => button.textContent?.trim() === 'Natural Fiber Atlas',
              );
              if (!wordmarkButton) return { ok: false as const };
              const shell = wordmarkButton.closest('[data-atlas-viewport-shell="topnav"]');
              if (!shell) return { ok: false as const };
              const shellBlockSize = shell.getBoundingClientRect().height;
              const viewportHeight = window.innerHeight;
              const mobile = window.innerWidth < 768;
              const satisfied = mobile
                ? shellBlockSize >= viewportHeight - 2
                : Math.abs(shellBlockSize - viewportHeight) <= 2;
              return { ok: satisfied as const, mobile };
            });
          },
          { timeout: 15000 },
        )
        .toMatchObject({ ok: true, mobile: viewport.width < 768 });

      const { classList, htmlClass, mobile } = await page.evaluate(() => {
        const wordmarkButton = Array.from(document.querySelectorAll('button')).find(
          (button) => button.textContent?.trim() === 'Natural Fiber Atlas',
        );
        const shell = wordmarkButton?.closest('[data-atlas-viewport-shell="topnav"]');
        return {
          classList: shell?.className ?? '',
          htmlClass: document.documentElement.className,
          mobile: window.innerWidth < 768,
        };
      });

      expect(classList).toContain('min-h-atlas-vvh');
      if (mobile) {
        expect(htmlClass).toContain('atlas-mobile-document-scroll');
      } else {
        expect(classList).toContain('h-full');
      }
    });
  }
});
