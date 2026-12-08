# QA GastroCore CI — Testes E2E automatizados com Playwright + GitHub Actions

[![QA E2E (Playwright)](https://github.com/paulobrandao26/qa-gastrocore-ci/actions/workflows/qa-e2e.yml/badge.svg)](https://github.com/paulobrandao26/qa-gastrocore-ci/actions/workflows/qa-e2e.yml)
![Playwright](https://img.shields.io/badge/Playwright-1.64-2EAD33?logo=playwright&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![GitHub Actions](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)

Projeto de **automação de testes (QA)** que verifica, de forma automática e contínua, se as principais telas de um sistema de gestão de cozinhas industriais continuam funcionando.

A cada alteração no código, o **GitHub Actions** abre o sistema em três navegadores (Chrome, Firefox e Safari), executa os cenários como um usuário real faria e publica um relatório com o resultado. Se algo quebrar, a esteira fica vermelha e guarda prints e rastros da falha para investigação.

## Contexto

O sistema testado é o **GastroCore ERP** (ambiente de homologação público: <https://lab.gastrocore.cesic.com.br>), usado no Projeto Integrador do curso de **Teste de Software da Aponti Academy**.

O foco aqui é o **Terminal KDS** (Kitchen Display System): a tela usada pela equipe da cozinha para acompanhar a fila de produção, pesar desperdícios e registrar temperaturas exigidas pela norma sanitária **ANVISA RDC 216**.

Este repositório é separado do projeto oficial de propósito: a esteira roda sozinha sem interferir no ambiente principal da equipe.

## O que é testado

| # | Cenário | Regra de negócio validada |
|---|---|---|
| 1 | **Fila de produção** | O operador entra pelo PIN de 4 dígitos e vê os contadores Fila / Fogo / Prontos e os pedidos do turno |
| 2 | **POP sem valores em R$** | O procedimento de preparo abre para a cozinha **sem mostrar nenhum valor financeiro** (a equipe operacional não deve ver custos) |
| 3 | **Balança em Modo Cubas (GN)** | O peso do desperdício é calculado pela quantidade de cubas: 3 cubas × 3 kg = **9,0 kg** |
| 4 | **Temperatura RDC 216** | No Balcão Térmico, **60 °C é conforme** e **59,5 °C é desvio crítico** (limite sanitário para alimento quente) |

Cada cenário roda nos **3 navegadores**: 12 execuções por rodada.

Todos os cenários são **somente leitura**: verificam as telas e os cálculos sem gravar dados, então a esteira pode rodar quantas vezes for preciso sem sujar o ambiente compartilhado.

## Como a esteira funciona

```text
push / pull request / botão manual / todo dia 03:00
                    │
                    ▼
     GitHub Actions (ubuntu-latest)
                    │
     ┌──────────────┼──────────────┐
     ▼              ▼              ▼
  Chromium       Firefox        WebKit       ← matrix, fail-fast: false
     │              │              │
     └──── npx playwright test ────┘
                    │
                    ▼
  Job Summary (tabela de resultados) + Relatório HTML nos Artifacts (7 dias)
```

### Estratégia da esteira

Os testes rodam a cada **push** e **pull request** na `main`, toda noite às 03:00 (horário de Brasília) e pelo botão manual **Run workflow**, onde dá para escolher o navegador.
A execução em **matrix** com `fail-fast: false` garante que a falha em um navegador não esconda o resultado dos outros.
O job tem `timeout-minutes` e `concurrency`, que cancela execuções antigas do mesmo branch e evita fila e desperdício de minutos.
No CI há `retries: 2` contra instabilidade e `forbidOnly` para nunca rodar só parte dos testes por engano.
Em falha ficam **screenshot** e **trace** como evidência, e o relatório HTML sempre vai para os **Artifacts** (`if: always()`).

## Boas práticas aplicadas

- **Seletores acessíveis** (`getByRole`, `getByLabel`, `getByText`): os testes encontram os elementos como um usuário ou um leitor de tela, e não por classes CSS que mudam com o layout.
- **Credenciais fora do código:** o PIN de acesso vem de um **GitHub Secret** (`KDS_PIN`), e o endereço do sistema vem de variável de ambiente (`BASE_URL`).
- **Código reaproveitável:** login e navegação ficam em `tests/support/kds.ts`, e os cenários ficam curtos e legíveis.
- **Testes independentes:** cada cenário faz o próprio login e não depende da ordem de execução.
- **Testes sem efeito colateral:** nenhum cenário altera dados do ambiente compartilhado.
- **Evidências automáticas:** screenshot na falha, trace na nova tentativa, relatório HTML e resumo na página da execução.

## Tecnologias

- **Playwright Test** (TypeScript): automação E2E multi-navegador
- **GitHub Actions**: integração contínua, matrix, artifacts, job summary e agendamento (cron)
- **Node.js** (LTS)

## Como rodar no seu computador

Pré-requisitos: Node.js 18+ e o PIN do Terminal KDS do ambiente de homologação.

```bash
git clone https://github.com/paulobrandao26/qa-gastrocore-ci.git
cd qa-gastrocore-ci
npm ci
npx playwright install

KDS_PIN=<pin> npm test              # os 3 navegadores
KDS_PIN=<pin> npm run test:headed   # vendo o Chrome executar
npm run report                      # abre o relatório HTML
```

Variáveis de ambiente:

| Variável | Para que serve | Padrão |
|---|---|---|
| `BASE_URL` | Endereço do sistema testado | `https://lab.gastrocore.cesic.com.br` |
| `KDS_PIN` | PIN de 4 dígitos do Terminal KDS (no CI: GitHub Secret) | sem padrão |
| `SLOWMO` | Câmera lenta em ms, para acompanhar a execução | `0` |

## Estrutura

```text
.github/workflows/qa-e2e.yml   # esteira de CI (gatilhos, matrix, summary, artifacts)
playwright.config.ts           # baseURL, retries, evidências e projetos por navegador
tests/kds.spec.ts              # cenários E2E do Terminal KDS
tests/support/kds.ts           # login por PIN e navegação entre as estações
```

## Autor

**Paulo Henrique de Barros Brandão**, estudante de Análise e Desenvolvimento de Sistemas e de Teste de Software (Aponti Academy).

[LinkedIn](https://www.linkedin.com/in/paulo-brandao-b7386a179) · [GitHub](https://github.com/paulobrandao26) · [Portfólio](https://paulobrandao26.github.io/portifolio-FrontEnd/)
