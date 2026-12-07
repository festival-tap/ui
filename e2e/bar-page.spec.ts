/**
 * ============================================================================
 * FRONTEND E2E TEST SPEC – Bar Page (Public)
 * ============================================================================
 *
 * PURPOSE:
 *   Verify the core user interactions on the public bar page without requiring a backend.
 *   All API responses are mocked using Playwright's `page.route()`.
 *
 * TESTS COVERED:
 *   1. US-03: Open tap → auto‑close at 0.15L → volume resets
 *   2. US-04: Close tap manually → spending report updates (via admin dashboard)
 *   3. Navigation away with open tap → confirmation modal → closes taps
 *
 * HOW IT WORKS:
 *   - Playwright starts/reuses the app server configured via `webServer` / `baseURL`
 *     in `playwright.config.ts` (defaults to `http://localhost:4200` or `process.env.BASE_URL`).
 *   - Before each test, all API endpoints (/api/v1/dispenser, /status, /spending, /login)
 *     are mocked to return predefined data.
 *   - The browser navigates to `/public`, interacts with the UI, and asserts expected changes.
 *
 * RUNNING THE TEST:
 *   From `ui/`: `npm run e2e` (or `npx playwright test`)
 *
 * NOTE:
 *   No backend is required – all HTTP requests are intercepted and mocked.
 * ============================================================================
 */

import { test, expect } from '@playwright/test';

// Mock data – consistent across all tests
const MOCK_TAP_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
const MOCK_SHORT_ID = MOCK_TAP_ID.substring(0, 8);
const MOCK_FLOW_VOLUME = 0.064;

test.describe('Bar Page - Static Build (Mocked API)', () => {
  // --------------------------------------------------------------------------
  // Setup: Mock all API endpoints before each test, then navigate to /public
  // --------------------------------------------------------------------------
  test.beforeEach(async ({ page }) => {
    // Mock GET /api/v1/dispenser (list of taps)
    await page.route('**/api/v1/dispenser', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify([{ id: MOCK_TAP_ID, flow_volume: MOCK_FLOW_VOLUME }]),
      });
    });

    // Mock PUT /api/v1/dispenser/:id/status (open/close)
    await page.route('**/api/v1/dispenser/*/status', async (route) => {
      const body = route.request().postDataJSON();
      if (body?.status === 'open' || body?.status === 'close') {
        await route.fulfill({ status: 204 });
      } else {
        await route.fulfill({ status: 400 });
      }
    });

    // Mock GET /api/v1/dispenser/:id/spending (spending report)
    await page.route('**/api/v1/dispenser/*/spending', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          amount: 1.23,
          usages: [
            {
              opened_at: new Date().toISOString(),
              closed_at: new Date().toISOString(),
              flow_volume: 0.064,
              total_spent: 1.23,
            },
          ],
        }),
      });
    });

    // Mock POST /api/v1/login (admin authentication) – not actually used in public bar,
    // but included to prevent network errors if the app makes a call.
    await page.route('**/api/v1/login', async (route) => {
      await route.fulfill({ status: 200, contentType: 'text/plain', body: 'OK' });
    });

    // Navigate to the bar page using Playwright's configured baseURL
    await page.goto('/public');
  });

  // ==========================================================================
  // TEST: US-03 – Open tap → auto‑close at 0.15L → volume resets
  // ==========================================================================
  test('US-03: Open tap → auto‑close at 0.15L → volume resets', async ({ page }) => {
    // Wait for the mocked tap card to appear
    await page.waitForSelector(`.tap-card:has-text("${MOCK_SHORT_ID}")`, { state: 'visible' });
    const tapCard = page.locator('.tap-card').first();

    // Click "Open" button
    await tapCard.getByRole('button', { name: 'Open' }).click();
    await expect(tapCard.locator('.status.open')).toBeVisible();

    // The frontend auto‑closes the tap after reaching 0.15 litres
    await expect(tapCard.locator('.status.closed')).toBeVisible({ timeout: 20000 });

    // The volume display should disappear after closing
    await expect(tapCard.locator('.volume')).not.toBeVisible();
  });

  // ==========================================================================
  // TEST: US-04 – Close tap manually → spending report updates
  // ==========================================================================
  test('US-04: Close tap manually → spending report updates', async ({ page }) => {
    await page.waitForSelector(`.tap-card:has-text("${MOCK_SHORT_ID}")`, { state: 'visible' });
    const tapCard = page.locator('.tap-card').first();

    // Open tap
    await tapCard.getByRole('button', { name: 'Open' }).click();
    await expect(tapCard.locator('.status.open')).toBeVisible();

    // Simulate pouring for 1 second (so the usage has positive duration)
    await page.waitForTimeout(1000);

    // Close manually
    await tapCard.getByRole('button', { name: 'Close' }).click();
    await expect(tapCard.locator('.status.closed')).toBeVisible();

    // Go to admin login page
    await page.goto('/login');
    await page.fill('input[type="text"]', 'admin');
    await page.fill('input[type="password"]', 'admax');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/\/admin$/);

    // Find the tap row and view spending report
    const tapRow = page.locator('.tap-item').filter({ hasText: MOCK_SHORT_ID });
    await tapRow.getByRole('button', { name: 'View Spending' }).click();
    await expect(page.locator('table')).toBeVisible();

    // The mocked spending report returns exactly one usage (closed session)
    await expect(page.locator('table tbody tr')).toHaveCount(1);
  });

  // ==========================================================================
  // TEST: Navigation away with open tap → confirmation modal → closes taps
  // ==========================================================================
  test('Navigation away with open tap → confirm dialog appears → closes taps', async ({ page }) => {
    await page.waitForSelector(`.tap-card:has-text("${MOCK_SHORT_ID}")`, { state: 'visible' });
    const tapCard = page.locator('.tap-card').first();

    // Open tap
    await tapCard.getByRole('button', { name: 'Open' }).click();
    await expect(tapCard.locator('.status.open')).toBeVisible();

    // Click "Back to Home" link – should trigger the custom modal
    const backLink = page.locator('a', { hasText: 'Back to Home' });
    await backLink.click();

    // Verify the custom confirmation modal appears
    const dialog = page.locator('.modal-container');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('You have open taps. Close them before leaving?');

    // Confirm closing – this should close the tap and navigate
    await dialog.getByRole('button', { name: 'Close & Leave' }).click();
    await expect(page).toHaveURL(/\/$/);

    // Return to the bar page and verify the tap is now closed
    await page.goto('/public');
    await page.waitForSelector(`.tap-card:has-text("${MOCK_SHORT_ID}")`, { state: 'visible' });
    const reloadedTap = page.locator('.tap-card').first();
    await expect(reloadedTap.locator('.status.closed')).toBeVisible();
  });
});
