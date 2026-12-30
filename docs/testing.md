# Estratégia de Testes — PulsoFit

## 1. Pirâmide de Testes

| Camada | Ferramenta | Escopo |
| :--- | :--- | :--- |
| **Shared (Domínio Puro)** | Vitest | Schemas Zod, conversão de unidades (`kg` ↔ `lb`, `cm` ↔ `in`), cálculo de níveis/XP com teto diário, consistência adaptada ao descanso e cálculo de timers por timestamp. |
| **API (Unitário + Integração)** | Vitest + `fastify.inject()` + PostgreSQL real | Autenticação completa (register, login, refresh rotation, reset password, export LGPD, delete), CRUD de exercícios/treinos/calendário, separação imutável modelo vs. sessão, gamificação ética (limites diários e isolamento de peso/medidas), academias Selfit e sincronização idempotente (`/sync/push` e `/sync/pull`). |
| **Web (Unitário / Componentes)** | Vitest + Testing Library + jsdom | Combobox pesquisável acessível, cronômetro/temporizador baseado em timestamp, fila offline IndexedDB e validações de formulário. |

## 2. Execução dos Testes

```bash
# Subir PostgreSQL para testes de integração da API
docker compose up -d postgres

# Rodar migrations e seeds
pnpm db:migrate
pnpm db:seed

# Executar toda a suíte
pnpm test
```
