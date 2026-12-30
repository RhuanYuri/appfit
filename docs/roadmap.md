# Roadmap de Implementação por Sprints — PulsoFit

| Sprint | Foco Principal | Entregáveis |
| :--- | :--- | :--- |
| **Sprint 1** | Infraestrutura, Autenticação e Design System | Monorepo pnpm, Docker Compose PostgreSQL, migrations Drizzle, módulo Auth (JWT + refresh rotation), Design System (`@pulsofit/ui`), tokens light/dark |
| **Sprint 2** | Biblioteca de Exercícios e Treinos | Seed idempotente em PT-BR baseada na taxonomia Free Exercise DB, Combobox pesquisável, criação inline de exercício privado, CRUD de treinos, drag-and-drop, duplicação e arquivamento |
| **Sprint 3** | Execução de Treinos e Temporizadores | Tela ergonômica one-handed, referência do último treino sem imposição de carga, cronômetro (`auto_stop` e `continuous`) e temporizador de descanso por timestamps, som + háptico |
| **Sprint 4** | Calendário e Histórico | Visualizações mensal, semanal e diária, recorrência semanal, múltiplos treinos/dia, dias de descanso, indicadores visuais neutros e histórico imutável |
| **Sprint 5** | Offline e Sincronização | SQLite (`expo-sqlite`) no Mobile, IndexedDB + Service Worker PWA no Web, outbox FIFO, UUIDs no cliente, endpoints `/sync/push` e `/sync/pull` idempotentes |
| **Sprint 6** | Relatórios e Medidas Opcionais | Gráficos interativos de progressão de carga, frequência e tempo com filtros; área privada opcional de peso/medidas com lembrete de 30 dias adiável |
| **Sprint 7** | Gamificação Ética | XP com teto diário, níveis de familiaridade, conquistas saudáveis, consistência adaptada ao descanso, metas flexíveis e modo reduzido/desativado |
| **Sprint 8** | Academias Selfit e Mapas | Seed verificada das 26 unidades Selfit em São Luís/MA, mapa interativo Leaflet/OSM com agrupamento, lista de cards com distância opt-in e cadastro manual/casa |
| **Sprint 9** | Testes, Acessibilidade e Segurança | Testes unitários e de integração, revisão WCAG 2.2 AA, LGPD (exportação/exclusão), proteção juvenil e documentação final |
