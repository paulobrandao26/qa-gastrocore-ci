import { expect, type Page } from '@playwright/test';

/**
 * PIN do Terminal KDS lido do ambiente (no CI vem do GitHub Secret KDS_PIN).
 * Nenhuma credencial fica escrita no código.
 */
export function pinDoKds(): string {
  const pin = process.env.KDS_PIN;
  if (!pin) {
    throw new Error(
      'Defina a variável KDS_PIN (local: KDS_PIN=xxxx npx playwright test; CI: GitHub Secret KDS_PIN).'
    );
  }
  return pin;
}

/** Abre o GastroCore Lab e entra no Terminal KDS pelo PIN de 4 dígitos. */
export async function entrarNoKds(page: Page, pin = pinDoKds()) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Cozinha PIN', exact: true }).click();
  for (const digito of pin) {
    await page.getByRole('button', { name: digito, exact: true }).first().click();
  }
  await expect(page.getByRole('navigation', { name: 'Estações do KDS' })).toBeVisible({ timeout: 20_000 });
}

/** Troca de estação no menu superior do KDS. */
export async function abrirEstacao(page: Page, nome: string) {
  await page.getByRole('navigation', { name: 'Estações do KDS' }).getByRole('button', { name: nome }).click();
}

/** Percorre os turnos até achar um com tickets na fila. Retorna o turno ou null. */
export async function selecionarTurnoComTickets(page: Page): Promise<string | null> {
  const verPop = page.getByRole('button', { name: /Ver POP/i }).first();
  // Espera de verdade a fila carregar (isVisible não espera).
  const temTicket = (ms: number) =>
    verPop.waitFor({ state: 'visible', timeout: ms }).then(() => true, () => false);

  await expect(page.getByText(/\d+\s*Fila/).first()).toBeVisible();
  if (await temTicket(5_000)) return 'atual';

  for (const turno of ['Desjejum', 'Almoço', 'Coffee Break', 'Jantar', 'Ceia']) {
    const botao = page.getByRole('button', { name: turno, exact: true }).first();
    if (!(await botao.isVisible())) continue;
    // Se a tela ainda estiver se redesenhando, tenta o próximo turno em vez de travar o teste.
    const clicou = await botao.click({ timeout: 10_000 }).then(() => true, () => false);
    if (clicou && (await temTicket(5_000))) return turno;
  }
  return null;
}
