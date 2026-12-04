import assert from 'node:assert/strict';
import test from 'node:test';
import { createContactHandler, type SendContactEmailParams } from '../contactHandler.js';

function createTestHarness(options?: {
  maxPerIp?: number;
  contactEmail?: string;
  sendOk?: boolean;
}) {
  const counts = new Map<string, number>();
  const sentEmails: SendContactEmailParams[] = [];

  const handler = createContactHandler({
    fromEmail: 'Site NuCa <contato@nucleocampinas.org>',
    rateLimiter: {
      limit: async (ip: string) => {
        const next = (counts.get(ip) ?? 0) + 1;
        counts.set(ip, next);
        return { allowed: next <= (options?.maxPerIp ?? 3) };
      },
    },
    emailLookup: {
      getContactEmail: async () => options?.contactEmail ?? 'contato-dinamico@nucleocampinas.org',
    },
    emailSender: {
      send: async (params) => {
        sentEmails.push(params);
        if (options?.sendOk === false) {
          return { ok: false, errorMessage: 'Resend down' };
        }
        return { ok: true };
      },
    },
  });

  return { handler, sentEmails };
}

test('POST /api/contact envia para o e-mail lido do banco com HTML escapado e replyTo correto', async () => {
  const { handler, sentEmails } = createTestHarness({
    contactEmail: 'nova-diretoria@nucleocampinas.org',
  });

  const res = await handler(
    new Request('https://nucleocampinas.org/api/contact', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-forwarded-for': '177.10.20.30',
      },
      body: JSON.stringify({
        name: 'Carlos <script>alert(1)</script>',
        email: 'carlos@empresa.com.br',
        phone: '(19) 99999-8888',
        subject: 'Solicitação de projeto',
        message: 'Gostaria de um orçamento para sistema interno.\nObrigado!',
        website: '',
      }),
    }),
  );

  assert.equal(res.status, 200);
  assert.equal(sentEmails.length, 1);

  const sent = sentEmails[0]!;
  assert.equal(sent.to, 'nova-diretoria@nucleocampinas.org');
  assert.equal(sent.replyTo, 'carlos@empresa.com.br');
  assert.equal(sent.subject, '[Site NuCa] Solicitação de projeto');
  assert.equal(sent.html.includes('<script>'), false);
  assert.equal(sent.html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);
  assert.equal(sent.html.includes('mailto:carlos%40empresa.com.br'), true);
});

test('POST /api/contact rejeita honeypot preenchido e payload inválido sem enviar e-mail', async () => {
  const { handler, sentEmails } = createTestHarness();

  const botRes = await handler(
    new Request('https://nucleocampinas.org/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Bot Spam',
        email: 'bot@spam.com',
        phone: '19999999999',
        subject: 'Oferta',
        message: 'Mensagem longa o suficiente para passar na regra de tamanho.',
        website: 'https://spam-link.example',
      }),
    }),
  );
  assert.equal(botRes.status, 400);

  const invalidRes = await handler(
    new Request('https://nucleocampinas.org/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'A',
        email: 'nao-e-email',
        phone: '123',
        subject: 'Oi',
        message: 'Curta',
      }),
    }),
  );
  assert.equal(invalidRes.status, 400);
  assert.equal(sentEmails.length, 0);
});

test('POST /api/contact aplica rate limit por IP (429), trata falha do Resend (502) e rejeita GET (405)', async () => {
  const { handler, sentEmails } = createTestHarness({ maxPerIp: 3 });

  const getRes = await handler(new Request('https://nucleocampinas.org/api/contact', { method: 'GET' }));
  assert.equal(getRes.status, 405);

  const validPayload = JSON.stringify({
    name: 'Maria Silva',
    email: 'maria@exemplo.com',
    phone: '19999998888',
    subject: 'Dúvida sobre EJ',
    message: 'Mensagem válida para testar limite de envio por IP.',
    website: '',
  });

  for (let i = 1; i <= 3; i += 1) {
    const okRes = await handler(
      new Request('https://nucleocampinas.org/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '200.1.2.3' },
        body: validPayload,
      }),
    );
    assert.equal(okRes.status, 200);
  }

  const blockedRes = await handler(
    new Request('https://nucleocampinas.org/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '200.1.2.3' },
      body: validPayload,
    }),
  );
  assert.equal(blockedRes.status, 429);
  assert.equal(sentEmails.length, 3);

  const failing = createTestHarness({ sendOk: false });
  const failRes = await failing.handler(
    new Request('https://nucleocampinas.org/api/contact', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: validPayload,
    }),
  );
  assert.equal(failRes.status, 502);
});
