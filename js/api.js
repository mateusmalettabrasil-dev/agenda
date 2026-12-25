// Conversa com o servidor e guarda o que já foi lido, para abrir na hora e funcionar sem internet.
import { SERVIDOR, DEMO } from './config.js';
const ler = (k, v) => { try { return JSON.parse(localStorage.getItem('agenda.' + k)) ?? v; } catch { return v; } };
const por = (k, v) => { try { localStorage.setItem('agenda.' + k, JSON.stringify(v)); } catch {} };
export const guarda = { ler, por };
export const sorteio = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => x.toString(16).padStart(2, '0')).join('');

export const acesso = () => DEMO || ler('token', '');
export const demo = Boolean(DEMO);
export const tokenDo = (texto) => String(texto || '').match(/(?:#eu=|^\s*)([0-9a-f]{32})\s*$/)?.[1] || '';
export async function entrar(token) {
  if (token !== ler('token', '')) { por('meses', {}); por('quem', null); por('fixos', []); por('contagem', []); por('apagar', []); }
  por('token', token);
  // o aviso no celular é escrito pelo service worker, que não enxerga o localStorage
  try { await (await caches.open('agenda-acesso')).put('token', new Response(token)); } catch {}
}

export const MOTIVOS = {
  'sem-internet': 'Sem internet. Nada foi mudado.', demorou: 'O servidor demorou demais. Confira a agenda antes de tentar de novo.',
  'sem-acesso': 'Este link não vale mais. Peça um novo a quem criou a agenda.', 'google-fora': 'O Google não respondeu. Tente de novo daqui a pouco.',
  'google-desligado': 'A conta Google se desconectou do servidor. É preciso reconectar no n8n.', 'google-recusou': 'O Google recusou essa mudança.', devagar: 'Muitos pedidos seguidos. Espere um minuto e tente de novo.',
  sumiu: 'Este compromisso já tinha sido apagado.', mudou: 'Alguém mudou este compromisso agora há pouco. Confira como ficou antes de mudar.', 'sem-titulo': 'Escreva o que é.', 'sem-nome': 'Escreva o nome.',
  'data-errada': 'Confira as datas.', 'hora-errada': 'Confira os horários.', 'fim-errado': 'O fim da repetição precisa ser depois do começo.', 'so-dono': 'Só quem criou a agenda pode fazer isso.', cheio: 'A agenda já tem o máximo de pessoas.',
};
export const dizer = (r) => MOTIVOS[r?.motivo] || 'Não deu certo. Tente de novo.';

// keepalive: o pedido continua mesmo se o app for fechado no meio
export async function pedir(corpo, keepalive = false) {
  try {
    const r = await fetch(SERVIDOR, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...corpo, token: acesso() }), signal: AbortSignal.timeout(25000), keepalive });
    if (!r.ok) return { ok: false, motivo: 'google-fora' };
    const j = await r.json();
    return typeof j?.ok === 'boolean' ? j : { ok: false, motivo: 'google-fora' };
  } catch (e) { return { ok: false, motivo: e?.name === 'TimeoutError' ? 'demorou' : e instanceof SyntaxError ? 'google-fora' : 'sem-internet' }; }
}
