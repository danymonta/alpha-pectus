// Controllo giornaliero del database (Vercel Cron, GET /api/ping). Serve a due cose: Supabase gratuito mette in pausa il progetto dopo
// una settimana senza richieste, e una richiesta al giorno lo tiene attivo; se il database non risponde, il cron risulta fallito in Vercel.
// Non restituisce dati: solo ok sì o no.
import { sb, configured } from '../../src/lib/server/supabase.mjs';

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });

export const onRequestGet = async ({ env }) => {
  if (!configured(env)) return json({ ok: false }, 500);
  try {
    await sb(env, 'GET', 'quiz_leads?select=id&limit=1');
    return json({ ok: true });
  } catch (e) {
    console.error('ping database', e);
    return json({ ok: false }, 503);
  }
};
