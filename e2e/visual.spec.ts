import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const sizes = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 390, height: 844 },
};

for (const [name, viewport] of Object.entries(sizes)) {
  test(`visual ${name}`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text());
    });
    page.on('pageerror', (e) => errors.push(e.message));

    await page.setViewportSize(viewport);
    await page.goto('/');
    await expect(page.getByTestId('workspace')).toBeVisible();
    await page.evaluate(() => document.fonts.ready.then(() => true));

    await page.screenshot({ path: `screenshots/${name}.png`, fullPage: true });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(
      violations.filter((v) => v.impact === 'serious' || v.impact === 'critical'),
    ).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('core dispatch loop, confirmation, persistence, inspector, and error path', async ({
  page,
}) => {
  await page.setViewportSize(sizes.desktop);
  await page.goto('/');

  // 1. Run default P1 Insulin Cold-Chain dispatch -> needs_review & reserves 6 units
  await page.getByTestId('run-dispatch-btn').click();
  await expect(page.getByTestId('workflow-status')).toHaveText(/needs review/i);
  await expect(page.getByTestId('stock-RES-MED-01')).toHaveText('6 / 6 / 12');
  await expect(page.getByTestId('review-banner')).toBeVisible();
  await page.screenshot({ path: 'screenshots/after-dispatch.png', fullPage: true });

  // 2. Confirm dispatch -> dispatched, reserved units cleared
  await page.getByTestId('confirm-dispatch-btn').click();
  await expect(page.getByTestId('workflow-status')).toHaveText(/dispatched/i);
  await expect(page.getByTestId('stock-RES-MED-01')).toHaveText('6 / 0 / 12');

  // 3. Reload to verify localStorage persistence
  await page.reload();
  await expect(page.getByTestId('stock-RES-MED-01')).toHaveText('6 / 0 / 12');
  await expect(page.getByTestId('workflow-status')).toHaveText(/dispatched/i);

  // 4. Inspect WWAW Spec tab and validate /agent-manifest.json
  await page.getByTestId('tab-wwaw').click();
  await expect(page.getByTestId('wwaw-report-summary')).toContainText('COMPLIANT');
  await page.screenshot({ path: 'screenshots/inspector.png', fullPage: true });

  // 5. Trigger failure path with underspecified input
  await page.getByLabel('Incoming Aid Request').fill('hi');
  await page.getByTestId('run-dispatch-btn').click();
  await expect(page.getByTestId('workflow-status')).toHaveText(/failed/i);
  await expect(page.getByTestId('dispatch-error-banner')).toBeVisible();
});
