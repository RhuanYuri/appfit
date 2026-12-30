# Segurança, Privacidade e Conformidade LGPD — PulsoFit

## 1. Autenticação e Sessões
- **Hash de senhas**: `argon2id` (ou `scrypt` nativo Node.js `crypto.scrypt` com salt aleatório de 16 bytes e `N=16384`, timing-safe comparison via `crypto.timingSafeEqual`). Utilizamos `scrypt` nativo do Node.js com parâmetros fortes ou `bcryptjs`/`argon2` — neste projeto adotamos `node:crypto` `scrypt` com salt criptográfico por usuário (zero dependência C++ nativa propensa a falha em build) e comparação em tempo constante.
- **Tokens JWT**:
  - Access Token de curta duração (`15m`), assinado com segredo dedicado (`JWT_ACCESS_SECRET`).
  - Refresh Token opaco/assinado (`30d`), armazenado como hash SHA-256 na tabela `refresh_tokens` com **rotação automática** e detecção de reuso (se um token já revogado for reutilizado, revoga toda a família de sessões do usuário).
- **Recuperação de senha**: Token aleatório de 32 bytes armazenado com hash SHA-256, expiração de 30 minutos e uso único (`password_reset_tokens`). Em desenvolvimento, o link/token é registrado de forma segura apenas no log de dev sem vazar senhas ou dados pessoais em produção.

## 2. Proteção da API e Validação
- **Validação estrita com Zod**: Todos os payloads, query strings e parâmetros de rota são validados antes de chegar à camada de serviço.
- **Headers de segurança**: `@fastify/helmet` com CSP configurada para Web, HSTS em produção e `X-Content-Type-Options: nosniff`.
- **Rate limiting**: `@fastify/rate-limit` global e limites mais rígidos nas rotas sensíveis (`/auth/login`, `/auth/register`, `/auth/forgot-password`).
- **Isolamento multi-tenant por usuário**: Nenhuma consulta retorna registros de outros usuários; todas as queries em tabelas privadas incluem `eq(table.userId, currentUser.id)`.
- **Logs sem PII**: Logger Pino configurado com `redact` para `req.headers.authorization`, `password`, `passwordHash`, `token`, `refreshToken`, `phone`, `weightKg`, `measurements`.

## 3. Privacidade de Dados Corporais e Localização (LGPD)
- **Minimização**: Cadastro inicial solicita apenas nome, e-mail, telefone e senha. Altura e peso são opcionais.
- **Consentimento granular**:
  - `consent_body_metrics`: Habilita o módulo privado de peso/medidas corporais. Pode ser revogado a qualquer momento.
  - `consent_location`: Registra o consentimento para uso pontual de GPS (apenas quando o usuário solicita "perto de mim"). Nunca há rastreamento contínuo em background e nunca há compartilhamento público de localização.
- **Direitos do titular (LGPD Art. 18)**:
  - **Exportação (`GET /api/v1/users/me/export`)**: Gera pacote JSON completo com perfil, preferências, treinos, sessões, séries, medidas, metas, conquistas e academias cadastradas.
  - **Exclusão (`DELETE /api/v1/users/me`)**: Requer confirmação explícita de senha, remove ou anonimiza em transação atômica todos os dados do usuário (`ON DELETE CASCADE` controlado) e revoga refresh tokens.

## 4. Proteções Adicionais para Usuários Adolescentes
- O campo opcional `is_teen_account` (ou verificação etária na configuração de perfil) ativa o **Modo Protegido Juvenil**:
  - Desativa por padrão lembretes periódicos de peso e medidas corporais.
  - Oculta métricas corporais da tela inicial e impede qualquer alerta relacionado a variação de peso.
  - Mantém o foco 100% em regularidade, aprendizado de execução segura, mobilidade e respeito ao descanso.
  - Nunca exibe comparações sociais, rankings ou compartilhamento público de localização.
