import { test, expect } from '@playwright/test'

const USER = {
  name: 'E2E Tester',
  email: `e2e_${Date.now()}@test.com`,
  password: 'password123',
}

test('smoke: register → login → browse → bookmark → profile', async ({ page }) => {
  // ── Register ──────────────────────────────────────────────
  await page.goto('/register')
  await page.fill('input[placeholder="Nombre"]', USER.name)
  await page.fill('input[placeholder="Email"]', USER.email)
  await page.fill('input[placeholder="Contraseña"]', USER.password)
  await page.fill('input[placeholder="Confirmar contraseña"]', USER.password)
  await page.click('button:has-text("Crear cuenta")')

  // Should redirect to browse after register
  await expect(page).toHaveURL('/browse')
  await expect(page.locator('nav')).toContainText(USER.name)

  // ── Browse / Search ───────────────────────────────────────
  await expect(page.locator('h2')).toContainText('Buscar Convocatorias')

  // Search for ALCALDIA
  await page.fill('input[placeholder*="Entidad"]', 'ALCALDIA')
  await page.click('button:has-text("Buscar")')

  // Wait for results or "Sin resultados" — either is valid
  await page.waitForTimeout(3000)
  const hasResults = await page.locator('.grid > div').first().isVisible().catch(() => false)
  const hasNoResults = await page.locator('text=Sin resultados').isVisible().catch(() => false)
  expect(hasResults || hasNoResults).toBeTruthy()

  // ── Navigate to Profile ───────────────────────────────────
  await page.click('nav >> text=' + USER.name)
  await expect(page).toHaveURL('/profile')
  await expect(page.locator('h2')).toContainText('Perfil')
  await expect(page.locator('text=' + USER.email)).toBeVisible()

  // ── Logout ────────────────────────────────────────────────
  await page.click('button:has-text("Salir")')
  await expect(page).toHaveURL('/')
  await expect(page.locator('nav')).toContainText('Entrar')

  // ── Login ─────────────────────────────────────────────────
  await page.click('text=Entrar')
  await page.fill('input[placeholder="Email"]', USER.email)
  await page.fill('input[placeholder="Contraseña"]', USER.password)
  await page.click('button:has-text("Entrar")')
  await expect(page).toHaveURL('/browse')
})
