# Design System — PulsoFit

Inspirado nas **Apple Human Interface Guidelines (HIG)**, adaptado com boas práticas do **Material Design 3** (Android), **Nielsen's 10 Usability Heuristics**, **WCAG 2.2 AA** e **Modern Web Guidance**.

## 1. Identidade Visual e Paleta de Cores

> **Nota de transparência**: A solicitação mencionou preferência pelo uso do modelo Claude Code ao pensar na identidade visual, caso disponível. Como este ambiente executa exclusivamente modelos Gemini, todo o Design System foi projetado diretamente seguindo rigorosamente as diretrizes de contraste WCAG 2.2 AA, Apple HIG e a paleta base solicitada.

### Tokens Semânticos — Modo Claro (Light)

| Token | Hex | Uso | Contraste |
| :--- | :--- | :--- | :--- |
| `--color-primary` | `#7C3AED` | Botões primários, destaques ativos | `>= 4.6:1` com texto `#FFFFFF` (WCAG AA normal e large) |
| `--color-primary-dark` | `#5B21B6` | Hover/Pressed de ação primária, badges de destaque | `>= 7.8:1` com `#FFFFFF` |
| `--color-primary-light` | `#EDE9FE` | Superfície suave de destaque, chips selecionados | Texto `#5B21B6` tem `>= 6.9:1` |
| `--color-bg` | `#F8F7FC` | Fundo geral da aplicação | — |
| `--color-surface` | `#FFFFFF` | Cards, modais, inputs | — |
| `--color-surface-alt` | `#F3F1FA` | Cards secundários, cabeçalhos de tabela | — |
| `--color-text` | `#18181B` | Texto principal | `> 16:1` sobre `#FFFFFF` / `#F8F7FC` |
| `--color-text-muted` | `#52525B` *(ajustado de `#71717A` para garantir >= 4.5:1 sobre `#F8F7FC` e `#EDE9FE`)* | Texto secundário, subtítulos | `>= 6.5:1` sobre `#FFFFFF` |
| `--color-border` | `#D4D4D8` / `#A1A1AA` (controles) | Bordas de inputs e divisores | Controles >= `3:1` (WCAG 1.4.11) |
| `--color-success` | `#15803D` | Treino concluído, validação positiva | `>= 5.1:1` com `#FFFFFF` |
| `--color-warning` | `#B45309` | Treino parcial, avisos leves | `>= 5.0:1` com `#FFFFFF` |
| `--color-danger` | `#DC2626` | Erros de validação, exclusão de conta | `>= 4.8:1` com `#FFFFFF` |

### Tokens Semânticos — Modo Escuro (Dark)

| Token | Hex | Uso |
| :--- | :--- | :--- |
| `--color-primary` | `#8B5CF6` | Roxo vibrante legível em fundo escuro (texto `#09090B` ou `#FFFFFF` conforme componente; botões usam `#6D28D9` + `#FFFFFF` para >= 5.7:1) |
| `--color-primary-light` | `#2E1065` | Superfície suave roxa em dark mode |
| `--color-bg` | `#0F0E13` | Fundo principal escuro suave |
| `--color-surface` | `#18171F` | Cards e modais |
| `--color-surface-alt` | `#22202B` | Superfícies elevadas |
| `--color-text` | `#F4F4F5` | Texto principal |
| `--color-text-muted` | `#A1A1AA` | Texto secundário (`>= 6.4:1` sobre `#18171F`) |

## 2. Tipografia, Espaçamento e Forma

- **Tipografia**: `Inter`, `-apple-system`, `SF Pro Display`, `Roboto`, `sans-serif`. Números em cronômetros e cargas usam `font-variant-numeric: tabular-nums` para evitar saltos visuais durante a contagem.
- **Escala tipográfica**: `12 / 14 / 16 (base) / 18 / 20 / 24 / 30 / 40px` (display para timers).
- **Raios de borda (Border Radius)**: `12px` (inputs), `16px` (cards médios), `20px` (cards principais e modais), `9999px` (chips e botões pill).
- **Alvos de toque**: Mínimo `44x44px` (Apple HIG) / `48x48px` (WCAG / Material) em todos os botões interativos, e `>= 56px` de altura para botões no **Modo de Execução do Treino**.

## 3. Acessibilidade e Boas Práticas Aplicadas

- **Nativos primeiro**: Modais web usam `<dialog>` nativo (`showModal()`), permitindo fechamento por `Esc`, foco gerenciado e `overscroll-behavior: contain`.
- **Modo Claro/Escuro nativo**: `<meta name="color-scheme" content="light dark">` + `:root { color-scheme: light dark; }` + suporte a preferência explícita do usuário (`light`, `dark`, `system`).
- **Estados sem depender só de cor**: Todos os status de calendário e erros de formulário combinam cor + ícone/rótulo textual.
- **Validação pós-interação**: Erros em formulários exibidos após `blur`/submit, conectados via `aria-describedby` e `aria-invalid`, sem gritar com o usuário enquanto digita.
- **Redução de movimento**: Respeita `prefers-reduced-motion: reduce` (CSS) e preferência interna do app (`reduced_motion`).
