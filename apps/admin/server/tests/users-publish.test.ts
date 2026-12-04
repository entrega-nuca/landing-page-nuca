import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { createAdminHandler } from '../router.js';
import { createInMemoryAdminDeps } from './helpers/inMemoryRepos.js';

const ADMIN_ORIGIN = 'https://admin.nucleocampinas.org';

async function loginAs(
  handler: (req: Request) => Promise<Response>,
  email: string,
  password: string,
) {
  const res = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password }),
    }),
  );
  assert.equal(res.status, 200);
  const cookie = res.headers.get('set-cookie')!.split(';')[0]!;
  const { csrfToken } = (await res.json()) as { csrfToken: string };
  return {
    cookie,
    headers: {
      'content-type': 'application/json',
      cookie,
      origin: ADMIN_ORIGIN,
      'x-csrf-token': csrfToken,
    },
  };
}

async function setupRbacAndPublishHarness(options?: { hookOk?: boolean }) {
  let currentNow = new Date('2026-12-04T12:00:00.000Z');
  let hookCalls = 0;

  const bundle = createInMemoryAdminDeps({
    now: () => currentNow,
    fetchFn: async () => {
      hookCalls += 1;
      return new Response(JSON.stringify({ ok: options?.hookOk ?? true }), {
        status: options?.hookOk === false ? 500 : 201,
      });
    },
  });

  const passwordHash = await bcrypt.hash('Nuca@2026SuperSegura!', 4);
  const superAdminId = randomUUID();
  const editorId = randomUUID();

  bundle.userRepo.seed({
    id: superAdminId,
    name: 'Super Admin',
    email: 'super@nucleocampinas.org',
    passwordHash,
    role: 'super_admin',
    isActive: true,
    failedAttempts: 0,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: currentNow,
    updatedAt: currentNow,
  });

  bundle.userRepo.seed({
    id: editorId,
    name: 'Editor Normal',
    email: 'editor@nucleocampinas.org',
    passwordHash,
    role: 'editor',
    isActive: true,
    failedAttempts: 0,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: currentNow,
    updatedAt: currentNow,
  });

  const handler = createAdminHandler(bundle.deps);

  return {
    handler,
    superAdminId,
    editorId,
    getHookCalls: () => hookCalls,
    advanceSeconds: (seconds: number) => {
      currentNow = new Date(currentNow.getTime() + seconds * 1000);
    },
    ...bundle,
  };
}

test('RBAC: editor não acessa /api/users nem /api/audit-logs (403)', async () => {
  const { handler } = await setupRbacAndPublishHarness();
  const editorSession = await loginAs(handler, 'editor@nucleocampinas.org', 'Nuca@2026SuperSegura!');

  const listUsers = await handler(
    new Request(`${ADMIN_ORIGIN}/api/users`, {
      method: 'GET',
      headers: { cookie: editorSession.cookie },
    }),
  );
  assert.equal(listUsers.status, 403);

  const createUser = await handler(
    new Request(`${ADMIN_ORIGIN}/api/users`, {
      method: 'POST',
      headers: editorSession.headers,
      body: JSON.stringify({
        name: 'Outro',
        email: 'outro@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
        role: 'editor',
      }),
    }),
  );
  assert.equal(createUser.status, 403);

  const auditRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/audit-logs`, {
      method: 'GET',
      headers: { cookie: editorSession.cookie },
    }),
  );
  assert.equal(auditRes.status, 403);
});

test('super_admin gerencia usuários, desbloqueia contas, derruba sessão ao desativar e protege último super_admin', async () => {
  const { handler, superAdminId, editorId, userRepo } = await setupRbacAndPublishHarness();
  const superSession = await loginAs(handler, 'super@nucleocampinas.org', 'Nuca@2026SuperSegura!');
  const editorSession = await loginAs(handler, 'editor@nucleocampinas.org', 'Nuca@2026SuperSegura!');

  // Cria novo editor
  const createRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/users`, {
      method: 'POST',
      headers: superSession.headers,
      body: JSON.stringify({
        name: 'Novo Membro',
        email: 'novo@nucleocampinas.org',
        password: 'Nuca@2026NovaSenha!',
        role: 'editor',
      }),
    }),
  );
  assert.equal(createRes.status, 201);
  const created = (await createRes.json()) as { item: Record<string, unknown> };
  assert.equal('passwordHash' in created.item, false);

  // E-mail duplicado -> 409
  const dupRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/users`, {
      method: 'POST',
      headers: superSession.headers,
      body: JSON.stringify({
        name: 'Duplicado',
        email: 'novo@nucleocampinas.org',
        password: 'Nuca@2026NovaSenha!',
        role: 'editor',
      }),
    }),
  );
  assert.equal(dupRes.status, 409);

  // Simula bloqueio no editor e desbloqueia via /unlock
  await userRepo.recordLoginFailure(editorId, {
    failedAttempts: 5,
    lockedUntil: new Date('2026-12-04T12:15:00.000Z'),
    now: new Date('2026-12-04T12:00:00.000Z'),
  });
  const unlockRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/users/${editorId}/unlock`, {
      method: 'POST',
      headers: superSession.headers,
    }),
  );
  assert.equal(unlockRes.status, 200);
  const unlockedBody = (await unlockRes.json()) as {
    item: { failedAttempts: number; lockedUntil: string | null };
  };
  assert.equal(unlockedBody.item.failedAttempts, 0);
  assert.equal(unlockedBody.item.lockedUntil, null);

  // Desativar editor revoga sessão ativa dele imediatamente
  const deactivateRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/users/${editorId}`, {
      method: 'PUT',
      headers: superSession.headers,
      body: JSON.stringify({ isActive: false }),
    }),
  );
  assert.equal(deactivateRes.status, 200);

  const editorMeAfterDisable = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/me`, {
      method: 'GET',
      headers: { cookie: editorSession.cookie },
    }),
  );
  assert.equal(editorMeAfterDisable.status, 401);

  // Impede auto-exclusão e impede desativar último super_admin
  const selfDelete = await handler(
    new Request(`${ADMIN_ORIGIN}/api/users/${superAdminId}`, {
      method: 'DELETE',
      headers: superSession.headers,
    }),
  );
  assert.equal(selfDelete.status, 400);

  const selfDemote = await handler(
    new Request(`${ADMIN_ORIGIN}/api/users/${superAdminId}`, {
      method: 'PUT',
      headers: superSession.headers,
      body: JSON.stringify({ role: 'editor' }),
    }),
  );
  assert.equal(selfDemote.status, 400);

  // Auditoria acessível e filtrável para super_admin
  const auditRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/audit-logs?entity=admin_users&limit=10`, {
      method: 'GET',
      headers: { cookie: superSession.cookie },
    }),
  );
  assert.equal(auditRes.status, 200);
  const auditBody = (await auditRes.json()) as { items: { entity: string }[] };
  assert.ok(auditBody.items.length >= 3);
  assert.ok(auditBody.items.every((item) => item.entity === 'admin_users'));
});

test('Publish detecta mudanças pendentes, aciona Deploy Hook, aplica cooldown de 60s e trata falhas (502)', async () => {
  const { handler, advanceSeconds, getHookCalls } = await setupRbacAndPublishHarness();
  const editorSession = await loginAs(handler, 'editor@nucleocampinas.org', 'Nuca@2026SuperSegura!');

  // Inicialmente sem alterações pendentes
  const initialStatus = await handler(
    new Request(`${ADMIN_ORIGIN}/api/publish/status`, {
      method: 'GET',
      headers: { cookie: editorSession.cookie },
    }),
  );
  assert.equal(initialStatus.status, 200);
  const initialData = (await initialStatus.json()) as {
    hasPendingChanges: boolean;
    pendingChangesCount: number;
  };
  assert.equal(initialData.hasPendingChanges, false);
  assert.equal(initialData.pendingChangesCount, 0);

  // Edita FAQ (gera mutação de conteúdo)
  advanceSeconds(1);
  await handler(
    new Request(`${ADMIN_ORIGIN}/api/faq`, {
      method: 'POST',
      headers: editorSession.headers,
      body: JSON.stringify({
        question: 'Nova pergunta frequente?',
        answer: 'Resposta completa para o teste de publicação.',
      }),
    }),
  );

  const pendingStatus = await handler(
    new Request(`${ADMIN_ORIGIN}/api/publish/status`, {
      method: 'GET',
      headers: { cookie: editorSession.cookie },
    }),
  );
  const pendingData = (await pendingStatus.json()) as {
    hasPendingChanges: boolean;
    pendingChangesCount: number;
  };
  assert.equal(pendingData.hasPendingChanges, true);
  assert.equal(pendingData.pendingChangesCount, 1);

  // Dispara publicação -> 201
  advanceSeconds(1);
  const publishRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/publish`, {
      method: 'POST',
      headers: editorSession.headers,
    }),
  );
  assert.equal(publishRes.status, 201);
  assert.equal(getHookCalls(), 1);
  const pubData = (await publishRes.json()) as { changesCount: number; record: { status: string } };
  assert.equal(pubData.changesCount, 1);
  assert.equal(pubData.record.status, 'TRIGGERED');

  // Logo após publicar: pendências zeradas e cooldown ativo
  const afterPublishStatus = await handler(
    new Request(`${ADMIN_ORIGIN}/api/publish/status`, {
      method: 'GET',
      headers: { cookie: editorSession.cookie },
    }),
  );
  const afterData = (await afterPublishStatus.json()) as {
    hasPendingChanges: boolean;
    cooldownRemainingSeconds: number;
  };
  assert.equal(afterData.hasPendingChanges, false);
  assert.equal(afterData.cooldownRemainingSeconds, 60);

  // Tentar publicar novamente antes de 60s -> 429
  advanceSeconds(20);
  const cooldownBlocked = await handler(
    new Request(`${ADMIN_ORIGIN}/api/publish`, {
      method: 'POST',
      headers: editorSession.headers,
    }),
  );
  assert.equal(cooldownBlocked.status, 429);
  assert.equal(getHookCalls(), 1);

  // Após 60s libera nova publicação -> 201
  advanceSeconds(41);
  const secondPublish = await handler(
    new Request(`${ADMIN_ORIGIN}/api/publish`, {
      method: 'POST',
      headers: editorSession.headers,
    }),
  );
  assert.equal(secondPublish.status, 201);
  assert.equal(getHookCalls(), 2);

  // Falha no Deploy Hook grava FAILED e retorna 502
  const failing = await setupRbacAndPublishHarness({ hookOk: false });
  const failSession = await loginAs(failing.handler, 'editor@nucleocampinas.org', 'Nuca@2026SuperSegura!');
  const failRes = await failing.handler(
    new Request(`${ADMIN_ORIGIN}/api/publish`, {
      method: 'POST',
      headers: failSession.headers,
    }),
  );
  assert.equal(failRes.status, 502);
  assert.equal(failing.publishRepo.records[0]?.status, 'FAILED');
});
