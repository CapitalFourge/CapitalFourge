import { test, expect, type Locator, type Page } from '@playwright/test';

import { getDictionary } from '../lib/i18n/messages';
import { formatPrice, formatQty, formatUSD } from '../lib/format';

// Textos de la interfaz en español (playwright.config.ts fija locale es-CO): si cambia un texto, cambia aquí también.
const t = getDictionary('es');
const A = t.auth;

// Precios fijos del mock del data-collector (.github/scripts/data_collector_mock.py).
const SYMBOL = 'AAPL';
const PRICE = 150;
const WALLET = 10000;
const ASSIGNED = 5000;
const BOUGHT = 10;
const SOLD = 4;

const PASSWORD = 'TestPass123!';

/** Datos nuevos por prueba: las pruebas no comparten datos ni dependen del orden. */
const uniqueId = () => `${Date.now()}${Math.floor(Math.random() * 1e6)}`;

function uniqueUser() {
  const id = uniqueId();
  return { username: `e2e_${id}`, email: `e2e_${id}@example.com` };
}

/**
 * Espera a que React hidrate el control. Con el servidor de desarrollo la hidratación puede llegar después de
 * cargar la página: lo escrito antes no llega al estado del formulario y el envío falla con campos vacíos.
 */
async function hydrated(locator: Locator) {
  await expect.poll(() => locator.evaluate((el) => Object.keys(el).some((k) => k.startsWith('__reactProps')))).toBe(true);
}

async function register(page: Page, user: { username: string; email: string }) {
  await page.goto('/register');
  await hydrated(page.getByRole('button', { name: A.registerButton }));
  await page.getByPlaceholder(A.usernamePlaceholder).fill(user.username);
  await page.getByPlaceholder(A.emailPlaceholder).fill(user.email);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: A.registerButton }).click();
  await expect(page.getByText(A.created)).toBeVisible();
  await page.waitForURL('**/login');
}

async function login(page: Page, email: string) {
  await page.goto('/login');
  await hydrated(page.getByRole('button', { name: A.loginButton, exact: true }));
  await page.getByPlaceholder(A.emailPlaceholder).fill(email);
  await page.locator('input[type="password"]').fill(PASSWORD);
  await page.getByRole('button', { name: A.loginButton, exact: true }).click();
  await page.waitForURL('**/dashboard');
  // Un usuario nuevo ve la bienvenida una sola vez (el backend guarda que la cerró).
  await page.getByRole('button', { name: t.welcome.cta }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: t.nav.logout })).toBeVisible();
}

async function signUpAndLogin(page: Page) {
  const user = uniqueUser();
  await register(page, user);
  await login(page, user.email);
  return user;
}

/**
 * Crea un portafolio desde /portfolio, abre su detalle y devuelve su nombre. El nombre lleva un sufijo único:
 * el enlace del detalle sale del nombre y el backend falla si dos usuarios usan el mismo.
 */
async function createPortfolio(page: Page, baseName: string, isPublic = false) {
  const name = `${baseName} ${uniqueId()}`;
  await page.goto('/portfolio');
  await page.getByRole('button', { name: t.create.trigger }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByPlaceholder(t.create.namePlaceholder).fill(name);
  if (isPublic) await dialog.getByLabel(t.create.makePublic).check();
  await dialog.getByRole('button', { name: t.create.create }).click();
  await expect(page.getByText(t.create.created)).toBeVisible();
  await page.getByRole('link', { name: t.portfolios.open(name) }).click();
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
  return name;
}

/** Recarga la billetera desde el panel con dinero de práctica. */
async function topUpWallet(page: Page, amount: number) {
  await page.goto('/dashboard');
  await page.getByRole('button', { name: t.dash.topup }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('spinbutton').fill(String(amount));
  await dialog.getByRole('button', { name: t.cash.confirmTopup }).click();
  await expect(page.getByText(t.cash.toppedUp)).toBeVisible();
}

/** En el detalle del portafolio: pasa efectivo de la billetera al portafolio (sin esto no se puede comprar). */
async function assignToPortfolio(page: Page, amount: number) {
  await page.getByRole('button', { name: t.detail.assign }).click();
  const dialog = page.getByRole('dialog');
  // El saldo de la billetera llega por GraphQL: se espera a verlo antes de confirmar.
  await expect(dialog.getByText(t.cash.globalBalance(formatUSD(WALLET)))).toBeVisible();
  await dialog.getByRole('spinbutton').fill(String(amount));
  await dialog.getByRole('button', { name: t.cash.confirmAssign }).click();
  await expect(page.getByText(t.cash.assigned)).toBeVisible();
}

/** En el detalle del portafolio: compra a mercado al precio del mock. */
async function buyAtMarket(page: Page, quantity: number) {
  await page.getByRole('button', { name: t.detail.trade }).click();
  const dialog = page.getByRole('dialog');
  // Se escribe el símbolo sin elegir sugerencia: el precio de mercado se carga con el símbolo escrito.
  await dialog.getByRole('textbox').fill(SYMBOL);
  await expect(dialog.getByText(t.trade.lastPrice(formatPrice(PRICE)))).toBeVisible();
  await dialog.getByRole('spinbutton').first().fill(String(quantity));
  await dialog.getByRole('button', { name: t.trade.buyNow }).click();
  await expect(page.getByText(t.trade.buyDone)).toBeVisible();
}

/** Portafolio con efectivo asignado y una compra de BOUGHT acciones; deja la página en su detalle. */
async function portfolioWithPosition(page: Page) {
  await signUpAndLogin(page);
  await topUpWallet(page, WALLET);
  await createPortfolio(page, 'Crecimiento E2E');
  await assignToPortfolio(page, ASSIGNED);
  await buyAtMarket(page, BOUGHT);
}

/** Tarjeta de indicador (KPI) dentro de la sección con ese nombre accesible. */
function kpi(page: Page, section: string, label: string) {
  return page.getByRole('region', { name: section }).locator(':scope > div').filter({ hasText: label });
}

function positionRow(page: Page) {
  return page.getByRole('row').filter({ has: page.getByRole('link', { name: SYMBOL, exact: true }) });
}

// Sin red externa: lib/apollo-client.ts fija en el navegador la API de producción para GraphQL, así que se
// desvía al backend local (route.fetch y no route.continue porque cambia de https a http); el resto de
// hosts externos (analítica) se corta.
const PROD_API = 'https://api.capitalfourge.com';
const LOCAL_API = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:10000';

test.beforeEach(async ({ page }) => {
  await page.route(
    (url) => url.hostname !== 'localhost',
    async (route) => {
      const url = route.request().url();
      if (!url.startsWith(PROD_API)) return route.abort();
      try {
        await route.fulfill({ response: await route.fetch({ url: url.replace(PROD_API, LOCAL_API) }) });
      } catch {
        // La página se recargó o cerró con la petición en vuelo (F5): ya nadie espera la respuesta.
      }
    },
  );
});

test.describe('Flujos críticos', () => {
  test('registro, inicio de sesión en el panel y cierre de sesión', async ({ page }) => {
    await signUpAndLogin(page);
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.getByRole('button', { name: t.nav.logout }).click();
    await page.waitForURL((url) => !url.pathname.startsWith('/dashboard'));

    // Sin sesión, el panel devuelve al login.
    await page.goto('/dashboard');
    await page.waitForURL('**/login');
  });

  test('crear un portafolio', async ({ page }) => {
    await signUpAndLogin(page);
    const name = await createPortfolio(page, 'Mi primera estrategia');

    await page.goto('/portfolio');
    await expect(page.getByRole('link', { name: t.portfolios.open(name) })).toBeVisible();
  });

  test('recargar la billetera y pasar dinero al portafolio', async ({ page }) => {
    await signUpAndLogin(page);
    await topUpWallet(page, WALLET);
    await expect(kpi(page, t.dash.kpiAria, t.dash.cashAvailable)).toContainText(formatUSD(WALLET));

    await createPortfolio(page, 'Fondos E2E');
    await assignToPortfolio(page, ASSIGNED);
    await expect(kpi(page, t.detail.kpiAria, t.detail.cashAvailable)).toContainText(formatUSD(ASSIGNED));
  });

  test('comprar un activo a mercado', async ({ page }) => {
    await portfolioWithPosition(page);

    await expect(positionRow(page).getByRole('cell').nth(1)).toHaveText(formatQty(BOUGHT));
    await expect(kpi(page, t.detail.kpiAria, t.detail.cashAvailable)).toContainText(formatUSD(ASSIGNED - BOUGHT * PRICE));
    await expect(kpi(page, t.detail.kpiAria, t.detail.inAssets)).toContainText(formatUSD(BOUGHT * PRICE));
  });

  test('vender parte de la posición', async ({ page }) => {
    await portfolioWithPosition(page);

    await page.getByRole('button', { name: t.detail.trade }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: t.trade.sell, exact: true }).click();
    await dialog
      .getByRole('combobox')
      .filter({ has: page.getByRole('option', { name: t.trade.selectAsset }) })
      .selectOption(SYMBOL);
    await expect(dialog.getByText(t.trade.lastPrice(formatPrice(PRICE)))).toBeVisible();
    await dialog.getByRole('spinbutton').first().fill(String(SOLD));
    await dialog.getByRole('button', { name: t.trade.sellNow }).click();
    await expect(page.getByText(t.trade.sellDone)).toBeVisible();

    await expect(positionRow(page).getByRole('cell').nth(1)).toHaveText(formatQty(BOUGHT - SOLD));
    await expect(kpi(page, t.detail.kpiAria, t.detail.cashAvailable)).toContainText(
      formatUSD(ASSIGNED - (BOUGHT - SOLD) * PRICE),
    );
  });

  test('el panel muestra valores distintos de cero tras operar', async ({ page }) => {
    await portfolioWithPosition(page);

    await page.goto('/dashboard');
    const positions = kpi(page, t.dash.kpiAria, t.dash.positionsValue);
    await expect(positions).toContainText(formatUSD(BOUGHT * PRICE));
    await expect(positions).not.toContainText(formatUSD(0));
    await expect(kpi(page, t.dash.kpiAria, t.dash.netWorth)).toContainText(formatUSD(WALLET));
  });

  test('recargar la página (F5) mantiene la sesión y los datos', async ({ page }) => {
    await portfolioWithPosition(page);
    const url = page.url();

    await page.reload();

    expect(page.url()).toBe(url);
    await expect(page.getByRole('button', { name: t.nav.logout })).toBeVisible();
    await expect(positionRow(page).getByRole('cell').nth(1)).toHaveText(formatQty(BOUGHT));
    await expect(kpi(page, t.detail.kpiAria, t.detail.cashAvailable)).toContainText(formatUSD(ASSIGNED - BOUGHT * PRICE));
  });

  test('el ranking carga y muestra un portafolio público', async ({ page }) => {
    await signUpAndLogin(page);
    const name = await createPortfolio(page, 'Ranking E2E', true);

    await page.goto('/leaderboard');
    await expect(page.getByRole('heading', { level: 1, name: t.ranking.appTitle })).toBeVisible();
    // Aparece en la lista completa (y quizá también en el podio).
    await expect(page.getByRole('link', { name }).filter({ hasText: t.ranking.view })).toBeVisible();
    await expect(page.getByText(t.ranking.loadError)).toHaveCount(0);
  });
});
