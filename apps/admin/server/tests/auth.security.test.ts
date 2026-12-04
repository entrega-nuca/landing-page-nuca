import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import { createAdminHandler } from '../router.js';
import { createInMemoryAdminDeps } from './helpers/inMemoryRepos.js';

const ADMIN_ORIGIN = 'https://admin.nucleocampinas.org';

async function createTestHarness(options?: { maxLoginAttempts?: number; initialNow?: Date }) {
  let currentNow = options?.initialNow ?? new Date('2026-12-04T12:00:00.000Z');
  const { deps, userRepo, sessionRepo, auditRepo } = createInMemoryAdminDeps({
    maxLoginAttempts: options?.maxLoginAttempts,
    now: () => currentNow,
  });

  const passwordHash = await bcrypt.hash('Nuca@2026SuperSegura!', 4);
  const adminId = randomUUID();
  userRepo.seed({
    id: adminId,
    name: 'Admin Teste',
    email: 'admin@nucleocampinas.org',
    passwordHash,
    role: 'super_admin',
    isActive: true,
    failedAttempts: 0,
    lockedUntil: null,
    lastLoginAt: null,
    createdAt: currentNow,
    updatedAt: currentNow,
  });

  const handler = createAdminHandler(deps);

  return {
    handler,
    userRepo,
    sessionRepo,
    auditRepo,
    adminId,
    advanceMinutes: (minutes: number) => {
      currentNow = new Date(currentNow.getTime() + minutes * 60 * 1000);
    },
  };
}

function extractCookiePair(setCookieHeader: string | null): string {
  assert.ok(setCookieHeader, 'Set-Cookie header esperado');
  const firstSegment = setCookieHeader.split(';')[0];
  assert.ok(firstSegment, 'Cookie pair esperado');
  return firstSegment;
}

test('Login em HTTPS seta __Host-nuca_session HttpOnly/Secure/SameSite=Strict e não expõe hash', async () => {
  const { handler, auditRepo } = await createTestHarness();

  const res = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '200.100.50.1',
      },
      body: JSON.stringify({
        email: 'ADMIN@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
      }),
    }),
  );

  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');

  const setCookie = res.headers.get('set-cookie');
  assert.ok(setCookie);
  assert.match(setCookie, /^__Host-nuca_session=/);
  assert.match(setCookie, /HttpOnly/);
  assert.match(setCookie, /Secure/);
  assert.match(setCookie, /SameSite=Strict/);
  assert.match(setCookie, /Path=\//);
  assert.doesNotMatch(setCookie, /Domain=/);

  const body = (await res.json()) as {
    user: Record<string, unknown>;
    csrfToken: string;
    expiresAt: string;
  };
  assert.equal(body.user.email, 'admin@nucleocampinas.org');
  assert.equal('passwordHash' in body.user, false);
  assert.ok(body.csrfToken.length >= 32);

  // Auditoria não deve armazenar segredos
  const serializedLogs = JSON.stringify(auditRepo.logs);
  assert.equal(serializedLogs.includes('Nuca@2026SuperSegura!'), false);
  assert.equal(serializedLogs.includes('passwordHash'), false);
});

test('GET /api/auth/me exige cookie válido e rejeita sem autenticação', async () => {
  const { handler } = await createTestHarness();

  const unauthRes = await handler(new Request(`${ADMIN_ORIGIN}/api/auth/me`, { method: 'GET' }));
  assert.equal(unauthRes.status, 401);

  const loginRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
      }),
    }),
  );
  const cookie = extractCookiePair(loginRes.headers.get('set-cookie'));

  const meRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/me`, {
      method: 'GET',
      headers: { cookie },
    }),
  );
  assert.equal(meRes.status, 200);
});

test('CSRF bloqueia logout sem token ou com Origin externa e revoga sessão quando válido', async () => {
  const { handler } = await createTestHarness();

  const loginRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
      }),
    }),
  );
  const cookie = extractCookiePair(loginRes.headers.get('set-cookie'));
  const { csrfToken } = (await loginRes.json()) as { csrfToken: string };

  const missingTokenRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/logout`, {
      method: 'POST',
      headers: { cookie, origin: ADMIN_ORIGIN },
    }),
  );
  assert.equal(missingTokenRes.status, 403);

  const badOriginRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/logout`, {
      method: 'POST',
      headers: {
        cookie,
        origin: 'https://evil.example.com',
        'x-csrf-token': csrfToken,
      },
    }),
  );
  assert.equal(badOriginRes.status, 403);

  const okLogoutRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/logout`, {
      method: 'POST',
      headers: {
        cookie,
        origin: ADMIN_ORIGIN,
        'x-csrf-token': csrfToken,
      },
    }),
  );
  assert.equal(okLogoutRes.status, 200);
  assert.match(okLogoutRes.headers.get('set-cookie') ?? '', /Max-Age=0/);

  const meAfterLogout = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/me`, {
      method: 'GET',
      headers: { cookie },
    }),
  );
  assert.equal(meAfterLogout.status, 401);
});

test('Rate limit por IP bloqueia na 6ª tentativa do mesmo IP', async () => {
  const { handler } = await createTestHarness({ maxLoginAttempts: 5 });

  for (let i = 1; i <= 5; i += 1) {
    const res = await handler(
      new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': '198.51.100.10',
        },
        body: JSON.stringify({
          email: 'naoexiste@nucleocampinas.org',
          password: 'SenhaErrada123!',
        }),
      }),
    );
    assert.equal(res.status, 401);
    const body = (await res.json()) as { error: { message: string } };
    assert.equal(body.error.message, 'E-mail ou senha inválidos.');
  }

  const sixth = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '198.51.100.10',
      },
      body: JSON.stringify({
        email: 'admin@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
      }),
    }),
  );
  assert.equal(sixth.status, 429);
});

test('Account lockout progressivo bloqueia conta após 5 falhas mesmo com IPs diferentes e libera após 15 min', async () => {
  const { handler, advanceMinutes, auditRepo } = await createTestHarness({ maxLoginAttempts: 50 });

  for (let i = 1; i <= 4; i += 1) {
    const res = await handler(
      new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-forwarded-for': `203.0.113.${i}`,
        },
        body: JSON.stringify({
          email: 'admin@nucleocampinas.org',
          password: 'SenhaErrada123!',
        }),
      }),
    );
    assert.equal(res.status, 401);
  }

  const fifthRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.5',
      },
      body: JSON.stringify({
        email: 'admin@nucleocampinas.org',
        password: 'SenhaErrada123!',
      }),
    }),
  );
  assert.equal(fifthRes.status, 429);
  assert.equal(auditRepo.logs[0]?.action, 'ACCOUNT_LOCKED');

  const blockedCorrectRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.6',
      },
      body: JSON.stringify({
        email: 'admin@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
      }),
    }),
  );
  assert.equal(blockedCorrectRes.status, 429);

  advanceMinutes(16);
  const unlockedRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '203.0.113.7',
      },
      body: JSON.stringify({
        email: 'admin@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
      }),
    }),
  );
  assert.equal(unlockedRes.status, 200);
});

test('PUT /api/auth/password valida força da senha, exige senha atual e rotaciona sessão', async () => {
  const { handler, auditRepo } = await createTestHarness();

  const loginRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@nucleocampinas.org',
        password: 'Nuca@2026SuperSegura!',
      }),
    }),
  );
  const oldCookie = extractCookiePair(loginRes.headers.get('set-cookie'));
  const { csrfToken } = (await loginRes.json()) as { csrfToken: string };

  const weakRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/password`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        cookie: oldCookie,
        origin: ADMIN_ORIGIN,
        'x-csrf-token': csrfToken,
      },
      body: JSON.stringify({
        currentPassword: 'Nuca@2026SuperSegura!',
        newPassword: 'fraca',
      }),
    }),
  );
  assert.equal(weakRes.status, 400);

  const wrongCurrentRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/password`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        cookie: oldCookie,
        origin: ADMIN_ORIGIN,
        'x-csrf-token': csrfToken,
      },
      body: JSON.stringify({
        currentPassword: 'Errada@2026SuperSegura!',
        newPassword: 'Nova@2026SuperSegura!',
      }),
    }),
  );
  assert.equal(wrongCurrentRes.status, 401);

  const okRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/password`, {
      method: 'PUT',
      headers: {
        'content-type': 'application/json',
        cookie: oldCookie,
        origin: ADMIN_ORIGIN,
        'x-csrf-token': csrfToken,
      },
      body: JSON.stringify({
        currentPassword: 'Nuca@2026SuperSegura!',
        newPassword: 'Nova@2026SuperSegura!',
      }),
    }),
  );
  assert.equal(okRes.status, 200);
  const newCookie = extractCookiePair(okRes.headers.get('set-cookie'));
  assert.notEqual(newCookie, oldCookie);

  const oldMe = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/me`, {
      method: 'GET',
      headers: { cookie: oldCookie },
    }),
  );
  assert.equal(oldMe.status, 401);

  const newMe = await handler(
    new Request(`${ADMIN_ORIGIN}/api/auth/me`, {
      method: 'GET',
      headers: { cookie: newCookie },
    }),
  );
  assert.equal(newMe.status, 200);

  assert.equal(JSON.stringify(auditRepo.logs).includes('Nova@2026SuperSegura!'), false);
});
