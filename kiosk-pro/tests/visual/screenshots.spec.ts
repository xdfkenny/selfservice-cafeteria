import { test, expect } from '@playwright/test';

// Visual regression tests require Argos CI or manual screenshot comparison

test.describe('Visual Regression', () => {
  test('idle screen', async ({ page }) => {
    await page.goto('/');
    await page.waitForSelector('[data-testid="idle-screen"]');
    // await argosScreenshot(page, 'idle-screen');
    await expect(page).toHaveScreenshot('idle-screen.png');
  });

  test('catalog screen', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-testid="start-button"]');
    await page.waitForSelector('[data-testid="catalog-screen"]');
    await expect(page).toHaveScreenshot('catalog-screen.png');
  });

  test('cart with items', async ({ page }) => {
    await page.goto('/');
    await page.click('[data-testid="start-button"]');
    await page.click('[data-testid="product-1"]');
    await page.click('[data-testid="add-to-cart"]');
    await page.click('[data-testid="cart-button"]');
    await expect(page).toHaveScreenshot('cart-with-items.png');
  });
});
