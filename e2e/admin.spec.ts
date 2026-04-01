import { test, expect } from '@playwright/test'

test.describe('Admin pages (require auth)', () => {
  test('admin dashboard redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })

  test('admin analytics redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/analytics')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })

  test('admin learners redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/learners')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })

  test('admin content redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/content')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })

  test('admin competencies redirects unauthenticated users', async ({ page }) => {
    await page.goto('/admin/competencies')
    await page.waitForURL(/\/login/)
    expect(page.url()).toContain('/login')
  })
})
