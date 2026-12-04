# Plano de Arquitetura e Execução — Painel Administrativo Núcleo Campinas

Este documento consolida as decisões técnicas, a modelagem dos objetos do sistema, os requisitos de segurança, a arquitetura MVC e o plano de execução para implantar o painel administrativo completo do **Núcleo Campinas (NuCa)** sem comprometer o SEO do site institucional.

---

## 1. Decisões Arquiteturais Consolidadas

| Tema | Decisão | Justificativa |
| :--- | :--- | :--- |
| **Framework Frontend** | **Manter React 19 + Vite** (sem migrar para Next.js) | O site atual já possui pré-renderização estática completa (`scripts/prerender.mjs`), entregando 100% do SEO sem necessidade de migração. |
| **Backend & Padrão** | **Node.js + TypeScript** em **Vercel Functions**, padrão **MVC** | Hospedagem 100% na Vercel, separação limpa em `Models`, `Repositories`, `Services`, `Controllers` e `Views`. |
| **Hospedagem & Domínios** | **Monorepo** com **2 projetos na Vercel**: `nucleocampinas.org` (`apps/web`) e `admin.nucleocampinas.org` (`apps/admin`) | Isola 100% o bundle público do painel (zero impacto em LCP/SEO), simplifica cookies `HttpOnly` com `SameSite=Strict` na mesma origem e permite deploys independentes. |
| **Banco de Dados** | **Neon Postgres** (`@neondatabase/serverless` + **Drizzle ORM**) | 100% gratuito (free tier), integração nativa via Vercel Marketplace (`DATABASE_URL` automático), substituto oficial do descontinuado `@vercel/postgres`. |
| **Rate Limit / Cache** | **Upstash Redis** (`@upstash/redis` + `@upstash/ratelimit`) | 100% gratuito (free tier), integração nativa via Vercel Marketplace; indispensável para bloqueio distribuído de força bruta em ambiente serverless. |
| **Armazenamento de Logos** | **Vercel Blob** (`@vercel/blob`) | Nativo da Vercel (incluso no plano gratuito) para armazenar logos convertidos e otimizados em WebP. |
| **Envio de E-mails** | **Migrar de EmailJS para Resend** | Permite trocar o e-mail de destino diretamente pelo painel (lido do Neon Postgres), elimina chaves expostas no navegador, protege o formulário com rate limit no servidor, oferece 3.000 e-mails/mês grátis (vs. 200 do EmailJS) e habilita futuros e-mails de segurança/recuperação de senha. |
| **Escopo V1 vs. Fase 2** | **Cadastro de Empresas Juniores (`/empresas-juniores`) fica para a Fase 2** | A V1 foca no painel institucional, faculdades parceiras, parceiros, SAC/FAQ, formulário via Resend, segurança e publicação. A modelagem de `universities.slug` já deixa o terreno pronto para a Fase 2. |

---

## 2. Escopo Funcional da V1

### O que será gerenciado no Painel (`admin.nucleocampinas.org`)
1. **Informações Institucionais (registro único):**
   * Missão, Visão e lista de Valores;
   * E-mail de contato (atualiza automaticamente o rodapé, o JSON-LD `Organization` e o destinatário do formulário de contato via Resend);
   * Indicadores numéricos: quantidade de cidades, quantidade de EJs, rótulo de empresários juniores (`1k+`), EJs federadas (`+45`), faturamento (`+2,2` / `milhões de R$` / `R$ +2,2M`), anos de impacto (`+15`) e projetos de impacto (`+20`);
   * **Regra automática:** a **quantidade de instituições de ensino (IES)** é calculada automaticamente a partir da contagem de **Faculdades Parceiras ativas** (`COUNT(*)`), nunca editada manualmente de forma desconectada.
2. **Faculdades Parceiras:** cadastro, edição, ordenação, ativação/desativação e upload de logo (otimizado para WebP).
3. **Parceiros:** cadastro, edição, ordenação, ativação/desativação, link opcional e upload de logo (otimizado para WebP).
4. **SAC / Perguntas Frequentes (FAQ):** cadastro, edição, ordenação e ativação/desativação (alimenta a seção visual da Home e o dado estruturado `FAQPage` do Google).
5. **Usuários Administradores e Auditoria:** gerenciamento de contas (restrito a `super_admin`), alteração de senha e visualização de logs de auditoria e histórico de publicações.
6. **Publicação no Site:** botão **"Publicar Alterações"** com indicador de mudanças pendentes e *cooldown* de proteção, acionando o rebuild estático do site público via *Vercel Deploy Hook*.

### Fora do escopo da V1 (Fase 2)
* CRUD do diretório completo de Empresas Juniores (`/empresas-juniores`);
* Fluxo de recuperação de senha por e-mail via Resend (pode ser acoplado posteriormente aproveitando a integração já existente).

---

## 3. Fluxo de Dados e Preservação de 100% do SEO

O site público **nunca** fará `fetch` no navegador para carregar textos institucionais, faculdades, parceiros ou FAQ. Todo conteúdo continua sendo pré-renderizado em HTML estático durante o build na Vercel:

```mermaid
flowchart TD
    A["Diretoria acessa admin.nucleocampinas.org"] --> B["Backend MVC (Vercel Functions)"]
    B --> C["Neon Postgres + Vercel Blob"]
    A --> D["Clica em 'Publicar Alterações'"]
    D --> E["POST no Vercel Deploy Hook (com cooldown)"]
    E --> F["Build do Projeto Público (apps/web)"]
    F --> G["scripts/fetch-content.mjs lê snapshot do Neon Postgres"]
    G --> H["vite build + scripts/prerender.mjs"]
    H --> I["HTML estático + Meta Tags + JSON-LD dinâmico + sitemap.xml"]
    I --> J["CDN Vercel (nucleocampinas.org)"]
```

### Garantias de SEO no projeto público (`apps/web`)
1. **Fonte única de verdade:** mover o JSON-LD `Organization` atualmente fixo em `index.html` para `renderHead()` em `src/seo/routes.ts`, garantindo que e-mail, contagem de EJs, cidades e IES (derivada das faculdades ativas) fiquem sincronizados em todas as páginas, meta descriptions e dados estruturados.
2. **`lastmod` automático no `sitemap.xml`:** preenchido a partir da data real da última alteração publicada no banco.
3. **Zero JS do admin no site público:** projetos separados na Vercel garantem 0 KB extra em `nucleocampinas.org`.
4. **Subdomínio invisível para buscadores:** `admin.nucleocampinas.org` responde sempre com header `X-Robots-Tag: noindex, nofollow` e `public/robots.txt` com `Disallow: /`.
5. **Proteção de Core Web Vitals (LCP/CLS):** toda imagem enviada no painel é convertida para WebP otimizado (`sharp`), com limite de peso e campo `alt` obrigatório.

---

## 4. Configuração de Subdomínio (`admin.nucleocampinas.org`) e DNS (Resend)

### 4.1. Subdomínio do Painel na Vercel
1. Na Vercel, criar um **2º projeto** conectado ao mesmo repositório GitHub, definindo **Root Directory** = `apps/admin`.
2. Em **Settings → Domains → Add**, adicionar `admin.nucleocampinas.org`.
3. A Vercel informará exatamente o registro DNS esperado para esse projeto (em geral um **CNAME** com nome `admin` apontando para o destino fornecido pela Vercel, mais um eventual TXT de verificação).
4. No provedor de DNS de `nucleocampinas.org` (Registro.br, Cloudflare, Vercel DNS, etc.), criar **apenas** o registro para `admin` usando exatamente o valor fornecido pela Vercel — **sem alterar** registros raiz (`@`), `www`, `MX` ou `TXT` existentes.
5. Após a propagação, validar o domínio na Vercel (o certificado HTTPS/SSL é emitido automaticamente).

### 4.2. Verificação de Domínio no Resend (feita na mesma janela de DNS)
1. Criar conta gratuita no Resend e adicionar o domínio `nucleocampinas.org` (ou subdomínio de envio dedicado, ex.: `mail.nucleocampinas.org`, que isola ainda mais a reputação de e-mail).
2. Adicionar no DNS os registros **SPF** e **DKIM** exibidos pelo Resend.
3. Gerar a `RESEND_API_KEY` e configurar como variável de ambiente no projeto backend da Vercel.
4. O formulário de contato em `nucleocampinas.org` passará a enviar para o endpoint de contato da nossa API (`POST https://admin.nucleocampinas.org/api/contact` ou `/api/contact` no próprio projeto público via Vercel Function), usando `from: "Site NuCa <contato@nucleocampinas.org>"`, `to: institutionalConfig.contactEmail` e `replyTo: visitante.email`.

> **Nota sobre o endpoint `/api/contact`:** colocar a Vercel Function `/api/contact` diretamente em `apps/web/api/contact.ts` (compartilhando o serviço/template de `packages/shared`) evita até mesmo CORS entre `nucleocampinas.org` e `admin.nucleocampinas.org` no formulário público!

---

## 5. Arquitetura de Segurança

1. **Criptografia de senhas (`bcrypt`):**
   * Hash com `bcrypt` (`SALT_ROUNDS = 12`).
   * Senha forte obrigatória: mínimo 12 caracteres, contendo letra maiúscula, minúscula, número e símbolo.
   * **Anti-enumeração de usuários:** mensagens de erro genéricas (`"Credenciais inválidas"`) e execução de `bcrypt.compare` contra um hash *dummy* caso o e-mail não exista (evita descoberta de contas por tempo de resposta).
2. **Sessões Stateful + Cookies `HttpOnly`:**
   * Token opaco aleatório de 32 bytes (`crypto.randomBytes(32).toString('hex')`).
   * O banco armazena **apenas o hash SHA-256** do token (`token_hash`).
   * Cookie nomeado `__Host-nuca_session` com atributos obrigatórios:
     * `HttpOnly` (inacessível via JavaScript / protege contra XSS)
     * `Secure` (somente HTTPS)
     * `SameSite=Strict` (mitiga CSRF)
     * `Path=/` e sem atributo `Domain` (trava o cookie exclusivamente em `admin.nucleocampinas.org`)
     * Expiração de 8 horas (`Max-Age=28800`), com revogação imediata no logout, desativação de conta ou troca de senha.
3. **Bloqueio de Múltiplas Tentativas (Brute-Force em Duas Camadas):**
   * **Camada 1 — Upstash Redis (por IP):** `Ratelimit.slidingWindow(5, '15 m')` em `/api/auth/login` e `Ratelimit.slidingWindow(3, '15 m')` em `/api/contact`. Bloqueia ataques antes de atingir o `bcrypt` ou o Postgres.
   * **Camada 2 — Neon Postgres (por conta):** `failed_attempts` e `locked_until` em `admin_users`:
     * 5 falhas consecutivas → bloqueio de **15 minutos**;
     * 10 falhas consecutivas → bloqueio de **60 minutos**;
     * 15 falhas consecutivas → conta bloqueada até desbloqueio manual por `super_admin`.
     * Login bem-sucedido zera `failed_attempts` e limpa `locked_until`.
4. **Proteção contra CSRF, SQLi, XSS e Uploads Maliciosos:**
   * **CSRF:** além de `SameSite=Strict`, validação estrita de `Origin` + header `X-CSRF-Token` validado contra `admin_sessions.csrf_token` em toda requisição mutável (`POST`, `PUT`, `PATCH`, `DELETE`).
   * **SQL Injection:** 100% queries parametrizadas via Drizzle ORM.
   * **Validação de entrada:** schemas `Zod` rigorosos em todos os Controllers (whitelist de propriedades, limites de tamanho para proteger layout/SEO e validação de URLs aceitando apenas `https://`).
   * **XSS em e-mails e textos:** escape completo de caracteres HTML antes de renderizar o template do Resend; textos de FAQ e institucional armazenados como texto simples (sem HTML arbitrário).
   * **Upload seguro de logos:** leitura de *magic bytes* do buffer (não confiar em `Content-Type` ou extensão), permissão apenas para **PNG, JPEG e WebP** (SVG bloqueado no upload público/admin para eliminar risco de scripts embutidos), limite de **2 MB** e reencodificação/conversão para **WebP** via `sharp` antes do envio ao Vercel Blob.
5. **Headers HTTP de Segurança (`apps/admin/vercel.json`):**
   * `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
   * `Content-Security-Policy` restritiva (`default-src 'self'`, `img-src 'self' https://*.public.blob.vercel-storage.com data:`, `frame-ancestors 'none'`)
   * `X-Frame-Options: DENY`
   * `X-Content-Type-Options: nosniff`
   * `Referrer-Policy: no-referrer`
   * `X-Robots-Tag: noindex, nofollow`
6. **Governança e Auditoria:**
   * Não há endpoint de auto-cadastro. O primeiro `super_admin` é criado por script CLI (`seed.ts`); novos usuários só podem ser criados/desativados por `super_admin`.
   * Toda ação administrativa e tentativa de login é registrada em `audit_logs`.

---

## 6. Modelagem dos Objetos do Sistema

```mermaid
erDiagram
    ADMIN_USERS ||--o{ ADMIN_SESSIONS : "possui"
    ADMIN_USERS ||--o{ AUDIT_LOGS : "registra"
    ADMIN_USERS ||--o{ PUBLISH_HISTORY : "dispara"
    ADMIN_USERS ||--o{ INSTITUTIONAL_CONFIG : "atualiza"

    ADMIN_USERS {
        uuid id PK
        varchar name
        varchar email UK
        varchar password_hash
        enum role
        boolean is_active
        int failed_attempts
        timestamptz locked_until
        timestamptz last_login_at
        timestamptz created_at
        timestamptz updated_at
    }

    ADMIN_SESSIONS {
        uuid id PK
        uuid user_id FK
        varchar token_hash UK
        varchar csrf_token
        varchar ip_address
        varchar user_agent
        timestamptz expires_at
        timestamptz revoked_at
        timestamptz created_at
    }

    INSTITUTIONAL_CONFIG {
        smallint id PK
        text mission
        text vision
        jsonb values
        varchar contact_email
        int cities_count
        int ejs_count
        varchar junior_entrepreneurs_label
        varchar federated_ejs_label
        varchar revenue_value
        varchar revenue_unit
        varchar revenue_short_label
        varchar impact_years_label
        varchar impact_projects_label
        uuid updated_by FK
        timestamptz updated_at
    }

    UNIVERSITIES {
        uuid id PK
        varchar slug UK
        varchar short_name
        varchar full_name
        text logo_url
        varchar logo_alt
        int display_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    PARTNERS {
        uuid id PK
        varchar name
        text logo_url
        varchar logo_alt
        text website_url
        int display_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    FAQ_ITEMS {
        uuid id PK
        varchar question
        text answer
        int display_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    AUDIT_LOGS {
        uuid id PK
        uuid user_id FK
        varchar action
        varchar entity
        varchar entity_id
        jsonb before_data
        jsonb after_data
        varchar ip_address
        timestamptz created_at
    }

    PUBLISH_HISTORY {
        uuid id PK
        uuid triggered_by FK
        varchar status
        int changes_count
        timestamptz created_at
    }
```

### Detalhamento dos Objetos e Regras de Negócio

1. **`InstitutionalConfig` (Singleton `id = 1`)**
   * `mission`: texto da Missão (`AboutSection` e `Footer`).
   * `vision`: texto da Visão (`AboutSection`).
   * `values`: array de strings (ex.: `["Postura Empreendedora", "Compromisso com Resultado", "Educação", "Juventude"]`, mín. 1 e máx. 8 itens).
   * `contactEmail`: e-mail principal exibido no `Footer`, injetado no JSON-LD `Organization.email` e usado como destinatário no Resend.
   * `citiesCount` (inteiro positivo): quantidade de cidades (mapa, rodapé, meta descriptions, páginas SEO).
   * `ejsCount` (inteiro positivo): quantidade de EJs (mapa, rodapé, meta descriptions, páginas SEO).
   * `juniorEntrepreneursLabel` (string curta, ex.: `"1k+"`): pin `EMPRESÁRIOS JR` no mapa.
   * `federatedEjsLabel` (string curta, ex.: `"+45"`): cards de impacto em `AboutSection` e `PartnersSection`.
   * `revenueValue` (`"+2,2"`), `revenueUnit` (`"milhões de R$"`), `revenueShortLabel` (`"R$ +2,2M"`): exibidos em `AboutSection` e `PartnersSection`.
   * `impactYearsLabel` (`"+15"`): card "Anos de Impacto" em `PartnersSection`.
   * `impactProjectsLabel` (`"+20"`): card "Projetos de impacto" em `AboutSection`.
   * **Campo derivado (calculado no Service/View):** `institutionsCount: number` = total de registros em `universities` com `is_active = true`.

2. **`University` (Faculdades Parceiras)**
   * Campos: `id`, `slug` (gerado/normalizado a partir de `shortName`, único), `shortName`, `fullName`, `logoUrl`, `logoAlt`, `displayOrder`, `isActive`, `createdAt`, `updatedAt`.
   * Ao criar, editar, ativar/desativar ou excluir uma faculdade, `institutionsCount` é recalculado automaticamente.
   * Ao substituir ou excluir o logo, o blob anterior é removido do Vercel Blob (evitando arquivos órfãos).

3. **`Partner` (Empresas Parceiras)**
   * Campos: `id`, `name`, `logoUrl`, `logoAlt`, `websiteUrl?`, `displayOrder`, `isActive`, `createdAt`, `updatedAt`.
   * Substitui o dicionário estático em `PartnersSection.tsx`.

4. **`FaqItem` (SAC / Perguntas Frequentes)**
   * Campos: `id`, `question` (máx. 255 chars), `answer` (texto simples, máx. 2.000 chars), `displayOrder`, `isActive`, `createdAt`, `updatedAt`.
   * Alimenta tanto `FaqSection.tsx` quanto o Schema.org `FAQPage` em `src/seo/routes.ts`.

5. **`AdminUser` e `AdminSession`**
   * Papéis (`role`):
     * `super_admin`: acesso total (conteúdo + publicação + gestão de usuários + desbloqueio de contas + auditoria).
     * `editor`: gerencia conteúdo (institucional, faculdades, parceiros, FAQ) e dispara publicação; não gerencia outros usuários.

6. **`AuditLog` e `PublishHistory`**
   * `AuditLog` armazena snapshot `beforeData` / `afterData` (sempre removendo campos sensíveis como `passwordHash` e `tokenHash`).
   * `PublishHistory` registra cada disparo do Deploy Hook e aplica *cooldown* de 60 segundos entre publicações.

7. **`ContactMessagePayload` (DTO de Contato — Resend)**
   * Campos validados via Zod: `name` (2–120 chars), `email` (e-mail válido), `phone` (8–20 chars), `subject` (3–150 chars), `message` (10–3000 chars), mais campo *honeypot* invisível (`website`, que deve vir vazio para barrar bots simples).

---

## 7. Arquitetura MVC e Estrutura de Pastas

### Separação de Responsabilidades (Backend MVC)
* **`models/`**: schemas Drizzle (SQL), tipos de domínio e validadores `Zod`.
* **`repositories/`**: única camada que executa SQL no Neon Postgres, comandos no Upstash Redis ou operações no Vercel Blob.
* **`services/`**: regras de negócio puras (cálculo de `institutionsCount`, fluxo de login/bcrypt/lockout, conversão de imagem via `sharp`, disparo do Deploy Hook, envio de e-mail via Resend, gravação de `AuditLog`).
* **`controllers/`**: camada HTTP fina — extrai dados do `Request`, valida via `Model/Zod`, chama `Service`/`Repository` e delega a formatação à `View`.
* **`views/`**:
  * **Backend (`server/views/`):** *Presenters/Serializers* que formatam DTOs JSON seguros (removendo hashes/campos internos), montam o `SiteContentSnapshot` e renderizam o HTML sanitizado do e-mail de contato (`contactEmail.view.ts`, baseado no `template_email.html`).
  * **Frontend (`apps/admin/src/`):** interface React + Tailwind do painel administrativo.

### Estrutura de Diretórios (Monorepo)
```text
nucleo-campinas/
├── package.json                          # npm workspaces (apps/*, packages/*)
├── docs/
│   └── PLANO_PAINEL_ADMIN.md             # Este documento
├── packages/
│   └── shared/                           # Tipos e contratos compartilhados (SiteContentSnapshot, ContactSchema)
│       └── src/
│           ├── types/siteContent.ts
│           └── email/contactTemplate.ts  # View HTML sanitizada do template_email.html
└── apps/
    ├── web/                              # Projeto Vercel 1: nucleocampinas.org
    │   ├── api/
    │   │   └── contact.ts                # Vercel Function: Zod + Upstash Rate Limit + Neon (contactEmail) + Resend
    │   ├── scripts/
    │   │   ├── fetch-content.mjs         # Pré-build: lê Neon Postgres → src/data/generated/siteContent.json
    │   │   └── prerender.mjs             # Gera HTML estático + JSON-LD dinâmico + sitemap.xml
    │   ├── src/
    │   └── vercel.json
    └── admin/                            # Projeto Vercel 2: admin.nucleocampinas.org
        ├── api/
        │   └── [...route].ts             # Entrypoint único das Vercel Functions (roteador Node/TS)
        ├── server/
        │   ├── config/                   # env.ts, db.ts, redis.ts, blob.ts
        │   ├── middlewares/              # auth.middleware.ts, csrf.middleware.ts, rateLimit.middleware.ts, role.middleware.ts
        │   ├── models/                   # schema.ts + validadores Zod por entidade
        │   ├── repositories/             # institutional, university, partner, faq, user, session, audit, publish
        │   ├── services/                 # auth, institutional, media, publish
        │   ├── controllers/              # auth, institutional, university, partner, faq, user, audit, publish
        │   ├── views/                    # json.view.ts, user.view.ts, institutional.view.ts
        │   └── scripts/
        │       └── seed.ts               # Migra dados atuais do site + cria super_admin inicial
        ├── src/                          # Frontend React + Vite + Tailwind (View do Painel)
        │   ├── pages/                    # Login, Dashboard, Institutional, Universities, Partners, Faq, Users, AuditLogs
        │   ├── components/
        │   └── lib/api.ts                # Cliente HTTP enviando cookie + X-CSRF-Token
        └── vercel.json                   # Headers de segurança + X-Robots-Tag: noindex + SPA rewrites
```

### Mapa de Endpoints da API

| Grupo | Endpoints | Acesso |
| :--- | :--- | :--- |
| **Autenticação** | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `PUT /api/auth/password` | Login público (com rate limit); demais autenticados |
| **Institucional** | `GET /api/institutional`, `PUT /api/institutional` | `editor` / `super_admin` |
| **Faculdades** | `GET /api/universities`, `POST /api/universities`, `PUT /api/universities/:id`, `DELETE /api/universities/:id`, `PATCH /api/universities/reorder` | `editor` / `super_admin` |
| **Parceiros** | `GET /api/partners`, `POST /api/partners`, `PUT /api/partners/:id`, `DELETE /api/partners/:id`, `PATCH /api/partners/reorder` | `editor` / `super_admin` |
| **SAC / FAQ** | `GET /api/faq`, `POST /api/faq`, `PUT /api/faq/:id`, `DELETE /api/faq/:id`, `PATCH /api/faq/reorder` | `editor` / `super_admin` |
| **Upload Mídia** | `POST /api/media/upload` (PNG/JPG/WebP → WebP no Vercel Blob) | `editor` / `super_admin` |
| **Publicação** | `GET /api/publish/status`, `POST /api/publish` | `editor` / `super_admin` |
| **Usuários** | `GET /api/users`, `POST /api/users`, `PUT /api/users/:id`, `POST /api/users/:id/unlock`, `DELETE /api/users/:id` | Apenas `super_admin` |
| **Auditoria** | `GET /api/audit-logs` | Apenas `super_admin` |
| **Contato (Site Público)** | `POST /api/contact` (em `apps/web/api/contact.ts`) | Público com rate limit (Upstash) + honeypot + Zod |

---

## 8. Plano de Execução em Fases

### Fase 1 — Estrutura Monorepo, Banco e Seed Inicial
* [ ] Converter o repositório atual em workspaces npm (`apps/web`, `apps/admin`, `packages/shared`), garantindo que `apps/web` continue compilando e pré-renderizando sem regressões.
* [ ] Provisionar **Neon Postgres**, **Upstash Redis** e **Vercel Blob** via Vercel Marketplace.
* [ ] Criar `packages/shared` com o contrato `SiteContentSnapshot` e o template sanitizado de e-mail (`contactTemplate.ts`, corrigindo o link `"Responder Agora"` para `mailto:`).
* [ ] Criar schemas Drizzle (`apps/admin/server/models/schema.ts`), aplicar migrações no Neon e rodar `seed.ts` importando as 11 universidades atuais, os 8 parceiros atuais, os 6 itens de FAQ, os dados institucionais e o primeiro `super_admin`.
* **Critério de conclusão:** tabelas criadas no Neon, dados atuais semeados e `npm run build` de `apps/web` passando.

### Fase 2 — Backend MVC: Segurança, Autenticação e Mídia
* [ ] Implementar `repositories/` (usuários, sessões, auditoria) e `views/` (DTOs sem exposição de hashes).
* [ ] Implementar `AuthService`, `AuthController` e middlewares (`auth`, `csrf`, `rateLimit`, `role`).
* [ ] Implementar `MediaService` com validação de *magic bytes*, conversão para WebP (`sharp`) e armazenamento/remoção no Vercel Blob.
* **Critério de conclusão:** testes automatizados/integrados validando login com `bcrypt`, cookie `__Host-nuca_session`, bloqueio após 5 erros (Redis + lockout no banco), rejeição de CSRF sem token e bloqueio de upload inválido (ex.: `.svg` ou arquivo renomeado).

### Fase 3 — Backend MVC: CRUDs de Conteúdo e Publicação
* [ ] Implementar Models, Repositories, Services e Controllers de:
  * Informações Institucionais (retornando `institutionsCount` derivado automaticamente de `universities` ativas);
  * Faculdades Parceiras (CRUD + ordenação + limpeza de logo no Blob);
  * Parceiros (CRUD + ordenação + limpeza de logo no Blob);
  * SAC / FAQ (CRUD + ordenação);
  * Usuários e Logs de Auditoria (`super_admin`).
* [ ] Implementar `PublishService` / `PublishController` (status de alterações pendentes + acionamento do Vercel Deploy Hook com *cooldown*).
* **Critério de conclusão:** todos os endpoints testados ponta a ponta com gravação correta em `audit_logs`.

### Fase 4 — Frontend do Painel Administrativo (`apps/admin`)
* [ ] Criar layout base responsivo com identidade visual do NuCa (sidebar, barra superior com status de publicação e botão **"Publicar no Site"**).
* [ ] Implementar telas:
  * **Login** (feedback de erro genérico e aviso de bloqueio temporário);
  * **Dashboard** (cards de resumo com contagem automática de IES, último deploy e alterações pendentes);
  * **Institucional** (Missão, Visão, editor de tags de Valores, E-mail de contato e todos os indicadores numéricos com prévia);
  * **Faculdades Parceiras** (tabela/cards, modal de criação/edição com upload de logo + `alt`, toggle ativo/inativo e reordenação);
  * **Parceiros** (mesmo padrão com upload de logo + `alt` + URL opcional);
  * **SAC / FAQ** (CRUD com contador de caracteres recomendado para SEO e reordenação);
  * **Usuários & Auditoria** (visível apenas para `super_admin`, com botão de desbloquear conta).
* **Critério de conclusão:** fluxo completo funcionando no navegador local contra Neon/Redis/Blob de desenvolvimento.

### Fase 5 — Integração com o Site Público (`apps/web`), SEO Dinâmico e Resend
* [ ] Criar `apps/web/scripts/fetch-content.mjs` para gerar `src/data/generated/siteContent.json` a partir do Neon Postgres antes do build (com fallback seguro para desenvolvimento offline).
* [ ] Refatorar `AboutSection`, `PartnersSection`, `UniversitiesSection`, `FaqSection`, `Footer` e as páginas SEO (`EmpresasJunioresPage`, `OQueEEmpresaJuniorPage`, `ContrateEmpresaJuniorPage`) para consumirem 100% do snapshot gerado.
* [ ] Mover o JSON-LD `Organization` de `index.html` para `renderHead()` em `src/seo/routes.ts` e alimentar o `lastmod` do `sitemap.xml` dinamicamente.
* [ ] Implementar `apps/web/api/contact.ts` com **Resend + Zod + Upstash Redis + leitura do `contactEmail` no Neon Postgres**, refatorar `ContactSection.tsx` para chamar `/api/contact` e remover a dependência `@emailjs/browser`.
* **Critério de conclusão:** `npm run build` em `apps/web` gera HTML pré-renderizado, JSON-LD e `sitemap.xml` refletindo 100% os dados do Neon Postgres; formulário envia e-mail real via Resend para o endereço salvo no painel.

### Fase 6 — Deploy na Vercel, Subdomínio e Auditoria Final
* [ ] Configurar os 2 projetos na Vercel (`apps/web` e `apps/admin`), variáveis de ambiente e Deploy Hook.
* [ ] Configurar DNS: CNAME de `admin.nucleocampinas.org` + registros SPF/DKIM do Resend.
* [ ] Executar checklist final de verificação:
  * **Segurança:** headers HTTP no `admin.nucleocampinas.org`, flags do cookie `HttpOnly/Secure/SameSite=Strict`, teste de bloqueio de brute-force, teste de acesso não autenticado, teste de CSRF;
  * **SEO:** inspeção do HTML pré-renderizado sem JS, validação de Rich Results (`Organization`, `FAQPage`, `BreadcrumbList`, `Article`), conferência do `sitemap.xml`, confirmação de `X-Robots-Tag: noindex, nofollow` em `admin.nucleocampinas.org` e auditoria Lighthouse (Performance/SEO/Acessibilidade).

---

## 9. Variáveis de Ambiente Previstas

### Projeto `apps/admin` (`admin.nucleocampinas.org`)
* `DATABASE_URL` *(provisionada automaticamente pelo Neon na Vercel)*
* `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` *(provisionadas pelo Upstash na Vercel)*
* `BLOB_READ_WRITE_TOKEN` *(provisionada pelo Vercel Blob)*
* `VERCEL_DEPLOY_HOOK_URL` *(URL do Deploy Hook gerado no projeto `apps/web`)*
* `ADMIN_ORIGIN` (`https://admin.nucleocampinas.org`)
* `SEED_ADMIN_EMAIL` e `SEED_ADMIN_PASSWORD` *(apenas uso local no `seed.ts`, nunca commitadas)*

### Projeto `apps/web` (`nucleocampinas.org`)
* `DATABASE_URL` *(conexão compartilhada com o mesmo Neon Postgres para leitura no build e no `/api/contact`)*
* `UPSTASH_REDIS_REST_URL` e `UPSTASH_REDIS_REST_TOKEN` *(rate limit no `/api/contact`)*
* `RESEND_API_KEY` *(chave da API do Resend)*
* `RESEND_FROM_EMAIL` *(ex.: `Site NuCa <contato@nucleocampinas.org>`)*
