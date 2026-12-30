# Guia de Implantação (Deployment) — PulsoFit

## 1. Requisitos de Produção
- **PostgreSQL 16+** gerenciado (Cloud SQL, RDS, Supabase ou container dedicado com backups automáticos).
- **API (`apps/api`)**: Node.js 22+ LTS em container Docker ou serviço PaaS (Fly.io, Cloud Run, Render).
  - Executar `pnpm --filter @pulsofit/api db:migrate` e `pnpm --filter @pulsofit/api db:seed` no pipeline de release.
  - Configurar variáveis `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `COOKIE_SECRET` (mín. 32 caracteres aleatórios) e `CORS_ORIGINS` restrito aos domínios reais.
- **Web (`apps/web`)**: Build estático (`pnpm --filter @pulsofit/web build`) servido via CDN/HTTPS (obrigatório para Service Worker PWA, Wake Lock e Geolocalização).
- **Mobile (`apps/mobile`)**: Build gerenciado via **EAS Build** (`eas build --platform android|ios`) configurando `EXPO_PUBLIC_API_URL` com HTTPS.

## 2. Checklist de Produção
- [ ] `NODE_ENV=production`
- [ ] TLS/HTTPS habilitado na API e no Web
- [ ] Segredos JWT exclusivos e rotacionáveis
- [ ] Política de backup diário do PostgreSQL verificada
- [ ] Provedor de tiles OSM dedicado/comercial configurado se o tráfego de mapas crescer (respeitando a Tile Usage Policy do OpenStreetMap)
