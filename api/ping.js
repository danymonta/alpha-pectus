// Indirizzo /api/ping su Vercel. La logica sta in functions/api/ping.js (la stessa che usa Cloudflare Pages).
import * as m from '../functions/api/ping.js';
import { metodo } from './_adatta.js';

export const GET = metodo(m.onRequestGet);
