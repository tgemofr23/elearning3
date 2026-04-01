import { test, expect } from '@playwright/test'

test.describe('Onboarding page (unauthenticated access)', () => {
  test('onboarding page renders questions', async ({ page }) => {
    // Direct access to onboarding (bypasses auth for UI test)
    await page.goto('/onboarding')

    // If redirected to login, skip this test
    if (page.url().includes('/login')) {
      test.skip(true, 'Auth redirect active - cannot test onboarding UI directly')
      return
    }

    // Should show first question
    await expect(page.getByText(/niveau avec ChatGPT/i)).toBeVisible()

    // Should show 4 options
    const options = page.locator('button').filter({ hasText: /.+/ })
    await expect(options).toHaveCount(5) // 4 options + skip button
  })

  test('onboarding shows progress bar', async ({ page }) => {
    await page.goto('/onboarding')

    if (page.url().includes('/login')) {
      test.skip(true, 'Auth redirect active')
      return
    }

    // Should show question counter
    await expect(page.getByText(/Question 1\/4/)).toBeVisible()
    await expect(page.getByText(/0%/)).toBeVisible()
  })

  test('onboarding shows welcome mascot on first question', async ({ page }) => {
    await page.goto('/onboarding')

    if (page.url().includes('/login')) {
      test.skip(true, 'Auth redirect active')
      return
    }

    await expect(page.getByText(/Bienvenue/)).toBeVisible()
    await expect(page.getByText(/personnaliser ton parcours/i)).toBeVisible()
  })

  test('onboarding has skip option', async ({ page }) => {
    await page.goto('/onboarding')

    if (page.url().includes('/login')) {
      test.skip(true, 'Auth redirect active')
      return
    }

    await expect(page.getByText(/Passer le diagnostic/i)).toBeVisible()
  })
})
