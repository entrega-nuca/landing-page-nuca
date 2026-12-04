import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';
import bcrypt from 'bcryptjs';
import sharp from 'sharp';
import { createAdminHandler } from '../router.js';
import { createInMemoryAdminDeps } from './helpers/inMemoryRepos.js';

const ADMIN_ORIGIN = 'https://admin.nucleocampinas.org';

async function setupAuthenticatedMediaTest() {
  const now = new Date('2026-12-04T12:00:00.000Z');
  const { deps, userRepo, mediaRepo } = createInMemoryAdminDeps({ now: () => now });
  const passwordHash = await bcrypt.hash('Nuca@2026SuperSegura!', 4);

  userRepo.seed({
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

  const handler = createAdminHandler(deps);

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

  return { handler, mediaRepo, cookie, csrfToken };
}

test('Upload exige autenticação e CSRF token', async () => {
  const { handler, cookie } = await setupAuthenticatedMediaTest();

  const form = new FormData();
  form.append('folder', 'universities');
  form.append('file', new File([Buffer.from('fake')], 'logo.png', { type: 'image/png' }));

  const unauthRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/media/upload`, {
      method: 'POST',
      body: form,
    }),
  );
  assert.equal(unauthRes.status, 401);

  const noCsrfRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/media/upload`, {
      method: 'POST',
      headers: { cookie, origin: ADMIN_ORIGIN },
      body: form,
    }),
  );
  assert.equal(noCsrfRes.status, 403);
});

test('Upload bloqueia SVG disfarçado de PNG (magic bytes) e texto/HTML com 415', async () => {
  const { handler, cookie, csrfToken } = await setupAuthenticatedMediaTest();

  const svgBytes = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const formSvg = new FormData();
  formSvg.append('folder', 'partners');
  formSvg.append('file', new File([svgBytes], 'evil.png', { type: 'image/png' }));

  const svgRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/media/upload`, {
      method: 'POST',
      headers: { cookie, origin: ADMIN_ORIGIN, 'x-csrf-token': csrfToken },
      body: formSvg,
    }),
  );
  assert.equal(svgRes.status, 415);

  const htmlForm = new FormData();
  htmlForm.append('folder', 'partners');
  htmlForm.append('file', new File([Buffer.from('<html>hi</html>')], 'index.html', { type: 'text/html' }));

  const htmlRes = await handler(
    new Request(`${ADMIN_ORIGIN}/api/media/upload`, {
      method: 'POST',
      headers: { cookie, origin: ADMIN_ORIGIN, 'x-csrf-token': csrfToken },
      body: htmlForm,
    }),
  );
  assert.equal(htmlRes.status, 415);
});

test('Upload acima de 2 MB é rejeitado com 413', async () => {
  const { handler, cookie, csrfToken } = await setupAuthenticatedMediaTest();

  const oversized = Buffer.alloc(2 * 1024 * 1024 + 10, 0x00);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(oversized, 0);

  const form = new FormData();
  form.append('folder', 'universities');
  form.append('file', new File([oversized], 'huge.png', { type: 'image/png' }));

  const res = await handler(
    new Request(`${ADMIN_ORIGIN}/api/media/upload`, {
      method: 'POST',
      headers: { cookie, origin: ADMIN_ORIGIN, 'x-csrf-token': csrfToken },
      body: form,
    }),
  );
  assert.equal(res.status, 413);
});

test('Upload de PNG válido converte para WebP e armazena no Blob', async () => {
  const { handler, mediaRepo, cookie, csrfToken } = await setupAuthenticatedMediaTest();

  const pngBuffer = await sharp({
    create: {
      width: 64,
      height: 64,
      channels: 4,
      background: { r: 2, g: 60, b: 101, alpha: 1 },
    },
  })
    .png()
    .toBuffer();

  const form = new FormData();
  form.append('folder', 'universities');
  form.append('file', new File([new Uint8Array(pngBuffer)], 'Logo Unicamp!.png', { type: 'image/png' }));

  const res = await handler(
    new Request(`${ADMIN_ORIGIN}/api/media/upload`, {
      method: 'POST',
      headers: { cookie, origin: ADMIN_ORIGIN, 'x-csrf-token': csrfToken },
      body: form,
    }),
  );

  assert.equal(res.status, 201);
  const body = (await res.json()) as {
    url: string;
    pathname: string;
    sizeBytes: number;
    contentType: string;
  };
  assert.equal(body.contentType, 'image/webp');
  assert.equal(body.pathname, 'universities/logo-unicamp.webp');
  assert.ok(body.sizeBytes > 0);

  const saved = mediaRepo.files.get(body.url);
  assert.ok(saved);
  assert.equal(saved.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(saved.subarray(8, 12).toString('ascii'), 'WEBP');
});
