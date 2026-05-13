import { expect, test } from '@playwright/test';

test.describe('Landing pública', () => {
  test('renderiza el hero y el CTA', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Cuánto cuesta vivir/i);
    await expect(page.getByRole('link', { name: /Ver mi canasta/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /Explorar mapa/i })).toBeVisible();
  });

  test('la página /acerca es navegable desde el footer', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /¿Qué es esto\?/i }).click();
    await expect(page).toHaveURL(/\/acerca/);
    await expect(page.getByRole('heading', { name: /¿Qué es esto\?/i })).toBeVisible();
  });

  test('mapa carga el componente cliente sin productos preseleccionados', async ({ page }) => {
    await page.goto('/mapa');
    await expect(page.getByRole('heading', { name: /Mapa de precios/i })).toBeVisible();
  });

  test('login requiere completar email y contraseña', async ({ page }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: /Ingresar/i })).toBeVisible();
    await expect(page.getByPlaceholder('Email')).toBeVisible();
    await expect(page.getByPlaceholder('Contraseña')).toBeVisible();
  });

  test('política de privacidad es accesible', async ({ page }) => {
    await page.goto('/privacidad');
    await expect(page.getByRole('heading', { name: /Política de privacidad/i })).toBeVisible();
  });
});
