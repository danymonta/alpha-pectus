import { test } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet as ping } from '../functions/api/ping.js';
import { onRequestPost as lead } from '../functions/api/lead.js';
import { FIXTURES } from './fixtures.mjs';

const ENV = { SUPABASE_URL: 'https://sb.test', SUPABASE_SERVICE_KEY: 'k', TOKEN_SECRET: 's', RESEND_API_KEY: 'r', MAIL_FROM: 'Dany <d@x.it>', MAIL_DANY: 'dany@x.it' };

test('ping: ok se il database risponde, 503 se è in pausa, 500 senza configurazione', async () => {
  const prima = globalThis.fetch;
  const errori = console.error; console.error = () => {};
  try {
    globalThis.fetch = async () => new Response('[]', { status: 200 });
    assert.equal((await ping({ env: ENV })).status, 200);
    globalThis.fetch = async () => new Response('project paused', { status: 503 });
    assert.equal((await ping({ env: ENV })).status, 503);
    assert.equal((await ping({ env: {} })).status, 500);
  } finally { globalThis.fetch = prima; console.error = errori; }
});

test('lead: se il database non risponde, i contatti arrivano per email a Dany e la persona vede l’errore', async () => {
  const prima = globalThis.fetch;
  const mail = [];
  globalThis.fetch = async (url, init = {}) => {
    if (String(url).includes('api.resend.com')) { mail.push(JSON.parse(init.body)); return new Response('{}', { status: 200 }); }
    return new Response('project paused', { status: 503 });
  };
  const errori = console.error; console.error = () => {};
  const body = {
    sessionId: crypto.randomUUID(), startedAt: new Date(Date.now() - 60000).toISOString(),
    contact: { fullName: 'Luca Rossi', email: 'luca@example.com', whatsapp: '+393331234567' },
    consents: { privacy: true, healthData: true, marketingEmail: true, whatsapp: true }, answers: FIXTURES.F1.answers,
  };
  try {
    const res = await lead({ request: new Request('https://x/api/lead', { method: 'POST', body: JSON.stringify(body) }), env: ENV, waitUntil: () => {} });
    assert.equal(res.status, 500);
    assert.equal(mail.length, 1);
    assert.deepEqual(mail[0].to, ['dany@x.it']);
    assert.ok(mail[0].subject.includes('Lead NON salvato') && mail[0].text.includes('luca@example.com') && mail[0].text.includes('+393331234567'));
  } finally { globalThis.fetch = prima; console.error = errori; }
});
