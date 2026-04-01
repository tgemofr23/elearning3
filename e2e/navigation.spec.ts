import { test, expect } from '@playwright/test'

test.describe('Public pages', () => {
  test('landing page loads and shows CTAs', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('link', { name: /Commencer/i })).toBeVisible()
    await expect(page.getByRole('link', { name: /J'ai déjà un compte/i })).toBeVisible()
  })

  test('login page loads', async ({ page }) => {
    await page.goto('/login')
    await expect(page.getByRole('button', { name: /Se connecter/i })).toBeVisible()
    await expect(page.getByLabel(/Adresse email/i)).toBeVisible()
    await expect(page.getByLabel(/Mot de passe/i)).toBeVisible()
  })

  test('register page loads', async ({ page }) => {
    await page.goto('/register')
    await expect(page.getByText(/Créer un compte/i)).toBeVisible()
  })

  test('unknown routes redirect to login (auth middleware)', async ({ page }) => {
    await page.goto('/page-qui-nexiste-pas')
    // Auth middleware catches unknown protected routes and redirects to login
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })
})

test.describe('Auth redirects', () => {
  test('dashboard redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/dashboard')
    // Should redirect to /login
    await page.waitForURL(/\/login/)
    await expect(page.url()).toContain('/login')
  })

  test('admin redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/admin')
    await page.waitForURL(/\/login/)
    await expect(page.url()).toContain('/login')
  })

  test('session redirects to login when not authenticated', async ({ page }) => {
    await page.goto('/session/sprint')
    await page.waitForURL(/\/login/)
    await expect(page.url()).toContain('/login')
  })
})

test.describe('Landing page navigation', () => {
  test('CTA links navigate to correct pages', async ({ page }) => {
    await page.goto('/')

    // Click register CTA
    await page.getByRole('link', { name: /Commencer/i }).click()
    await page.waitForURL(/\/register/)
    expect(page.url()).toContain('/register')

    // Go back and click login
    await page.goto('/')
    await page.getByRole('link', { name: /J'ai déjà un compte/i }).click()
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })
})
