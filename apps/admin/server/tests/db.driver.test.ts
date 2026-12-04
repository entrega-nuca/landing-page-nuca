import assert from 'node:assert/strict';
import test from 'node:test';
import { isNeonDatabaseUrl } from '../config/db.js';

test('isNeonDatabaseUrl identifica Neon (.neon.tech) e mantém pg local para localhost/127.0.0.1', () => {
  assert.equal(isNeonDatabaseUrl('postgresql://postgres:1234@localhost:5432/nucleo_campinas'), false);
  assert.equal(isNeonDatabaseUrl('postgresql://postgres:1234@127.0.0.1:5432/nucleo_campinas'), false);
  assert.equal(
    isNeonDatabaseUrl('postgresql://user:pass@ep-cool-123.us-east-1.aws.neon.tech/neondb?sslmode=require'),
    true,
  );
});
