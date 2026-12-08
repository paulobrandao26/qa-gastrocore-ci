import { test, expect } from '@playwright/test';
import { abrirEstacao, entrarNoKds, selecionarTurnoComTickets } from './support/kds';

/**
 * Cenários E2E do Terminal KDS (Chão de Fábrica) do GastroCore Lab.
 * Todos são SOMENTE LEITURA: nenhum cenário grava pesagem, temperatura ou muda status,
 * para a esteira poder rodar a cada push sem sujar o ambiente compartilhado.
 */
test.describe('GastroCore Lab • Terminal KDS', () => {
  test.beforeEach(async ({ page }) => {
    await entrarNoKds(page);
  });

  test('Fila de produção exibe contadores e tickets do turno', async ({ page }) => {
    await abrirEstacao(page, 'Fila KDS');

    await expect(page.getByText(/\d+\s*Fila/).first()).toBeVisible();
    await expect(page.getByText(/\d+\s*Fogo/).first()).toBeVisible();
    await expect(page.getByText(/\d+\s*Prontos/).first()).toBeVisible();

    const turno = await selecionarTurnoComTickets(page);
    expect(turno, 'Nenhum turno tem tickets na Fila KDS.').not.toBeNull();
    await expect(page.getByRole('button', { name: /Ver POP/i }).first()).toBeVisible();
  });

  test('POP Drawer abre sem nenhum valor em R$', async ({ page }) => {
    await abrirEstacao(page, 'Fila KDS');
    expect(await selecionarTurnoComTickets(page), 'Sem tickets para abrir o POP.').not.toBeNull();

    await page.getByRole('button', { name: /Ver POP/i }).first().click();

    const titulo = page.getByText(/POP Operacional — /).first();
    const fechar = page.getByRole('button', { name: 'Fechar POP' });
    await expect(titulo).toBeVisible();
    await expect(fechar).toBeVisible();

    const drawer = page.locator('div', { has: fechar }).filter({ has: titulo }).last();
    const texto = await drawer.innerText();
    expect(texto).toMatch(/modo de preparo padrão/i);
    expect(texto).not.toMatch(/R\$/);

    await fechar.click();
    await expect(fechar).toBeHidden();
  });

  test('Balança em Modo Cubas (GN) calcula o peso total (3 × 3 kg = 9 kg)', async ({ page }) => {
    await abrirEstacao(page, 'Balança Desperdício');
    await page.getByRole('button', { name: /Modo Cubas \(GN\)/ }).click();

    const quantidade = page
      .locator('div', { has: page.getByText('Quantidade de Cubas (GN)', { exact: true }) })
      .last();
    await quantidade.getByRole('button', { name: '3', exact: true }).click();
    await page.getByRole('button', { name: '3 kg', exact: true }).click();

    await expect(page.getByText('3 cuba(s) × 3,0 kg/cuba')).toBeVisible();
    await expect(page.getByText(/^9,0$/)).toBeVisible();
    // Não clica em "Registrar Pesagem": cenário somente leitura.
  });

  test('Temperatura RDC 216: 60 °C é conforme e 59,5 °C é desvio crítico', async ({ page }) => {
    await abrirEstacao(page, 'Temperatura RDC');
    await page.getByRole('button', { name: /Balcão Térmico \/ Banho-Maria/ }).click();

    const leitura = page.getByLabel('Temperatura em graus Celsius');
    await expect(leitura).toHaveValue('68');

    // 68 → 60 °C: ainda conforme (limite RDC 216 para quente é >= 60 °C)
    for (let i = 0; i < 8; i++) await page.getByRole('button', { name: '-1,0°' }).click();
    await expect(leitura).toHaveValue('60');
    await expect(page.getByText('CONFORME RDC 216', { exact: true }).first()).toBeVisible();

    // 60 → 59,5 °C: desvio crítico
    await page.getByRole('button', { name: 'Diminuir meio grau' }).click();
    await expect(leitura).toHaveValue('59.5');
    await expect(page.getByText('DESVIO CRÍTICO — FORA DA FAIXA')).toBeVisible();
    // Não clica em "Gravar Registro Sanitário": cenário somente leitura.
  });
});
