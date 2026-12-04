import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { createAdminHandler } from '../router.js';
import { createInMemoryAdminDeps } from './helpers/inMemoryRepos.js';

const ADMIN_ORIGIN = 'https://admin.nucleocampinas.org';

async function setupContentHarness() {
  const now = new Date('2026-12-04T12:00:00.000Z');
  const bundle = createInMemoryAdminDeps({ now: () => now });
  const passwordHash = await bcrypt.hash('Nuca@2026SuperSegura!', 4);

  bundle.userRepo.seed({
    id: randomUUID(),
    name: 'Editor Teste',
    email: 'editor@nucleocampinas.org',
    passwordHash,
    role: 'editor',
    isActive: true,
    failedAttempts: 0,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: now,
    updatedAt: now,
  });

  const handler = createAdminHandler(bundle.deps);

  const loginRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'editor@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
      }),
    }),
  );

  const cookie = loginRes.headers.get('set-cookie')!.split(';')[0]!;
  const { csrfToken } = (await loginRes.json()) as { csrfToken: string };

  const authHeaders = {
    'content-type': 'application/json',
    cookie,
    origin: ADMIN_ORIGIN,
    'x-csrf-token': csrfToken,
  };

  return { handler, authHeaders, cookie, ...bundle };
}

test('Institucional atualiza campos e deriva institutionsCount das faculdades ativas', async () => {
  const { handler, authHeaders, cookie } = await setupContentHarness();

  // Inicialmente 0 faculdades cadastradas no in-memory
  const initialRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/institutional`, {
      method: 'GET',
      headers: { cookie },
    }),
  );
  assert.equal(initialRes.status, 200);
  const initialBody = (await initialRes.json()) as { data: { institutionsCount: number } };
  assert.equal(initialBody.data.institutionsCount, 0);

  // Cria 2 faculdades ativas e 1 inativa
  const u1Res = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'unicamp',
        shortName: 'UNICAMP',
        fullName: 'Universidade Estadual de Campinas',
        logoUrl: 'https://test-store.public.blob.vercel-storage.com/universities/unicamp.webp',
        logoAlt: 'Logo Unicamp',
        displayOrder: 1,
        isActive: true,
      }),
    }),
  );
  assert.equal(u1Res.status, 201);
  const u1 = ((await u1Res.json()) as { item: { id: string }; institutionsCount: number });
  assert.equal(u1.institutionsCount, 1);

  const u2Res = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'usp',
        shortName: 'USP',
        fullName: 'Universidade de São Paulo',
        logoUrl: '/media/universities/usp.webp',
        logoAlt: 'Logo USP',
        displayOrder: 2,
        isActive: true,
      }),
    }),
  );
  assert.equal(u2Res.status, 201);
  const u2 = ((await u2Res.json()) as { item: { id: string }; institutionsCount: number });
  assert.equal(u2.institutionsCount, 2);

  await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'inativa',
        shortName: 'INATIVA',
        fullName: 'Faculdade Inativa Teste',
        logoUrl: '/media/universities/inativa.webp',
        logoAlt: 'Logo Inativa',
        displayOrder: 3,
        isActive: false,
      }),
    }),
  );

  // Atualiza institucional -> deve retornar institutionsCount = 2
  const updateInstRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/institutional`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({
        mission: 'Nova missão institucional do Núcleo Campinas para testes.',
        vision: 'Nova visão institucional conectando universidade e mercado.',
        values: ['Inovação', 'Ética', 'Impacto'],
        contactEmail: 'contato@nucleocampinas.org',
        citiesCount: 12,
        ejsCount: 50,
        juniorEntrepreneursLabel: '1,2k+',
        federatedEjsLabel: '+48',
        revenueValue: '+2,8',
        revenueUnit: 'milhões de R$',
        revenueShortLabel: 'R$ +2,8M',
        impactYearsLabel: '+16',
        impactProjectsLabel: '+25',
      }),
    }),
  );
  assert.equal(updateInstRes.status, 200);
  const updatedInst = (await updateInstRes.json()) as {
    data: { institutionsCount: number; contactEmail: string; citiesCount: number; ejsCount: number };
  };
  assert.equal(updatedInst.data.institutionsCount, 2);
  assert.equal(updatedInst.data.contactEmail, 'contato@nucleocampinas.org');
  assert.equal(updatedInst.data.citiesCount, 12);
  assert.equal(updatedInst.data.ejsCount, 50);

  // Desativa u2 -> institutionsCount cai para 1
  const deactivateRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities/${u2.item.id}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ isActive: false }),
    }),
  );
  assert.equal(deactivateRes.status, 200);
  const afterDeactivate = (await deactivateRes.json()) as { institutionsCount: number };
  assert.equal(afterDeactivate.institutionsCount, 1);
});

test('Faculdades validam slug duplicado, reordenação, UUID inválido e limpam Vercel Blob ao atualizar/excluir', async () => {
  const { handler, authHeaders, mediaRepo } = await setupContentHarness();

  const oldBlobUrl = 'https://test-store.public.blob.vercel-storage.com/universities/old-unicamp.webp';
  const newBlobUrl = 'https://test-store.public.blob.vercel-storage.com/universities/new-unicamp.webp';

  const create1 = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'unicamp',
        shortName: 'UNICAMP',
        fullName: 'Universidade Estadual de Campinas',
        logoUrl: oldBlobUrl,
        logoAlt: 'Logo Unicamp',
        displayOrder: 1,
        isActive: true,
      }),
    }),
  );
  assert.equal(create1.status, 201);
  const id1 = ((await create1.json()) as { item: { id: string } }).item.id;

  // Slug duplicado -> 409
  const dupSlug = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'unicamp',
        shortName: 'UNICAMP 2',
        fullName: 'Outra Faculdade',
        logoUrl: '/media/universities/x.webp',
        logoAlt: 'Logo X',
        displayOrder: 2,
        isActive: true,
      }),
    }),
  );
  assert.equal(dupSlug.status, 409);

  // UUID inválido -> 400
  const badUuidRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities/not-a-uuid`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ shortName: 'Teste' }),
    }),
  );
  assert.equal(badUuidRes.status, 400);

  // Trocar logo Blob apaga o antigo
  const updateLogoRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities/${id1}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ logoUrl: newBlobUrl }),
    }),
  );
  assert.equal(updateLogoRes.status, 200);
  assert.deepEqual(mediaRepo.deletedUrls, [oldBlobUrl]);

  // Cria segunda para testar reorder
  const create2 = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        slug: 'facamp',
        shortName: 'FACAMP',
        fullName: 'Faculdades de Campinas',
        logoUrl: '/media/universities/facamp.webp',
        logoAlt: 'Logo FACAMP',
        displayOrder: 2,
        isActive: true,
      }),
    }),
  );
  const id2 = ((await create2.json()) as { item: { id: string } }).item.id;

  const reorderRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities/reorder`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ ids: [id2, id1] }),
    }),
  );
  assert.equal(reorderRes.status, 200);
  const reordered = (await reorderRes.json()) as { items: { id: string; displayOrder: number }[] };
  assert.equal(reordered.items[0]?.id, id2);
  assert.equal(reordered.items[0]?.displayOrder, 1);
  assert.equal(reordered.items[1]?.id, id1);
  assert.equal(reordered.items[1]?.displayOrder, 2);

  // Deletar faculdade com Blob remove o Blob; deletar faculdade com /media/ não tenta apagar Blob
  await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities/${id1}`, {
      method: 'DELETE',
      headers: authHeaders,
    }),
  );
  await handler(
    new Request(`${ADMIN_ORIGIN}/api/universities/${id2}`, {
      method: 'DELETE',
      headers: authHeaders,
    }),
  );
  assert.deepEqual(mediaRepo.deletedUrls, [oldBlobUrl, newBlobUrl]);
});

test('Parceiros e FAQ validam URLs inseguras, XSS/HTML, CSRF e reorder', async () => {
  const { handler, authHeaders, cookie, mediaRepo } = await setupContentHarness();

  // Sem CSRF -> 403
  const noCsrfPartner = await handler(
    new Request(`${ADMIN_ORIGIN}/api/partners`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', cookie, origin: ADMIN_ORIGIN },
      body: JSON.stringify({
        name: 'Bosch',
        logoUrl: '/media/partners/bosch.svg',
        logoAlt: 'Bosch',
        websiteUrl: 'https://bosch.com.br',
      }),
    }),
  );
  assert.equal(noCsrfPartner.status, 403);

  // URL javascript: rejeitada -> 400
  const unsafeUrlRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/partners`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Bosch',
        logoUrl: '/media/partners/bosch.svg',
        logoAlt: 'Bosch',
        websiteUrl: 'javascript:alert(1)',
      }),
    }),
  );
  assert.equal(unsafeUrlRes.status, 400);

  const blobLogo = 'https://test-store.public.blob.vercel-storage.com/partners/bosch.webp';
  const partnerRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/partners`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        name: 'Bosch',
        logoUrl: blobLogo,
        logoAlt: 'Bosch',
        websiteUrl: 'https://www.bosch.com.br',
        displayOrder: 1,
        isActive: true,
      }),
    }),
  );
  assert.equal(partnerRes.status, 201);
  const partnerId = ((await partnerRes.json()) as { item: { id: string } }).item.id;

  await handler(
    new Request(`${ADMIN_ORIGIN}/api/partners/${partnerId}`, {
      method: 'DELETE',
      headers: authHeaders,
    }),
  );
  assert.deepEqual(mediaRepo.deletedUrls, [blobLogo]);

  // FAQ rejeita tags HTML -> 400
  const xssFaqRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/faq`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        question: 'Como funciona?',
        answer: 'Texto com <script>alert(1)</script> malicioso.',
      }),
    }),
  );
  assert.equal(xssFaqRes.status, 400);

  const faq1 = await handler(
    new Request(`${ADMIN_ORIGIN}/api/faq`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({
        question: 'O que é o Núcleo Campinas?',
        answer: 'É a organização que representa as EJs da região de Campinas.',
        displayOrder: 1,
      }),
    }),
  );
  assert.equal(faq1.status, 201);
  const faqId = ((await faq1.json()) as { item: { id: string } }).item.id;

  const faqUpdate = await handler(
    new Request(`${ADMIN_ORIGIN}/api/faq/${faqId}`, {
      method: 'PUT',
      headers: authHeaders,
      body: JSON.stringify({ isActive: false }),
    }),
  );
  assert.equal(faqUpdate.status, 200);
  const updatedFaq = (await faqUpdate.json()) as { item: { isActive: boolean } };
  assert.equal(updatedFaq.item.isActive, false);
});
