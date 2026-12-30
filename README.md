# PulsoFit — Plataforma de Gerenciamento de Treinos e Acompanhamento Esportivo

Plataforma completa em monorepo para planejamento, execução, acompanhamento e evolução sustentável de treinos, composta por:

- **`apps/api`**: API REST em Node.js, TypeScript, Fastify, Drizzle ORM, PostgreSQL 17, Zod e OpenAPI/Swagger.
- **`apps/web`**: Aplicação Web PWA (offline-capable via IndexedDB + Service Worker) em React, TypeScript, Vite, Tailwind CSS, TanStack Query, React Hook Form, Zod e Leaflet/OpenStreetMap.
- **`apps/mobile`**: Aplicativo Mobile em React Native, Expo, Expo Router, TypeScript, TanStack Query, Expo SQLite (offline-first), `expo-haptics`, `expo-notifications` e `react-native-maps`.
- **`packages/shared`**: Schemas Zod, tipos, constantes de domínio, regras de gamificação ética, cálculo de temporizadores por timestamp e utilitários compartilhados.
- **`packages/ui`**: Design Tokens (Apple HIG + WCAG 2.2 AA, modo claro e escuro).
- **`packages/config`**: Configurações compartilhadas de TypeScript.
- **`docs/`**: Documentação completa de arquitetura, regras de negócio, DER, dicionário de dados, fontes de exercícios e academias Selfit (São Luís/MA), segurança LGPD, offline/sync e roadmap.

---

## Pré-requisitos

- **Node.js** `>= 22`
- **pnpm** `>= 10`
- **Docker** e **Docker Compose**

---

## Instalação e Configuração

1. **Instale as dependências do monorepo:**

```bash
pnpm install
```

2. **Configure as variáveis de ambiente:**

```bash
cp .env.example .env
```

> O `docker-compose.yml` expõe o PostgreSQL na porta `5433` por padrão (`POSTGRES_PORT=5433`) para evitar conflito com eventuais instâncias locais na porta `5432`.

3. **Suba o banco PostgreSQL:**

```bash
pnpm db:up
```

4. **Compile os pacotes compartilhados, execute as migrations e rode as seeds idempotentes:**

```bash
pnpm --filter @pulsofit/ui build
pnpm --filter @pulsofit/shared build
pnpm db:migrate
pnpm db:seed
```

As seeds populam automaticamente:
- **18 grupos musculares** e **50 exercícios em português brasileiro** (cobrindo as 14 categorias exigidas, com taxonomia inspirada no Free Exercise DB — *The Unlicense*);
- **26 unidades verificadas da rede Selfit Academias em São Luís (MA)** com endereços, bairros, horários e coordenadas geográficas;
- **Catálogo de conquistas éticas**.

---

## Execução dos Projetos

Em terminais separados (ou via filtro `pnpm`):

### 1. API REST (`http://localhost:3333`)
```bash
pnpm dev:api
```
- Healthcheck: `http://localhost:3333/health`
- Documentação Swagger/OpenAPI: `http://localhost:3333/docs`

### 2. Aplicação Web (`http://localhost:5173`)
```bash
pnpm dev:web
```

### 3. Aplicativo Mobile (Expo)
```bash
pnpm dev:mobile
```
> Para testar em dispositivo físico conectado na mesma rede, ajuste `EXPO_PUBLIC_API_URL` no `.env` com o IP local da sua máquina (ex.: `http://192.168.1.10:3333/api/v1`).

---

## Testes e Verificação

```bash
# Typecheck completo de todos os pacotes e apps
pnpm typecheck

# Build completo
pnpm build

# Suíte de testes unitários e de integração (requer PostgreSQL ativo via pnpm db:up)
pnpm test
```

---

## Documentação Adicional (`docs/`)

- [architecture.md](docs/architecture.md)
- [business-rules.md](docs/business-rules.md)
- [database.md](docs/database.md)
- [data-dictionary.md](docs/data-dictionary.md)
- [api.md](docs/api.md)
- [design-system.md](docs/design-system.md)
- [gamification.md](docs/gamification.md)
- [gamification-research.md](docs/gamification-research.md)
- [exercise-data-sources.md](docs/exercise-data-sources.md)
- [gym-data-sources.md](docs/gym-data-sources.md)
- [offline-sync.md](docs/offline-sync.md)
- [security.md](docs/security.md)
- [testing.md](docs/testing.md)
- [deployment.md](docs/deployment.md)
- [roadmap.md](docs/roadmap.md)
# appfit
