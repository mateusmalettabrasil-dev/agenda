// Lembretes: inscreve este celular no aviso que o n8n manda
import { VAPID_PUBLICA } from './config.js';
import { pedir, guarda, demo } from './api.js';
if ('serviceWorker' in navigator && !demo) navigator.serviceWorker.register('sw.js').catch(() => {});
export const podeAvisar = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const avisando = () => guarda.ler('avisos', false) && podeAvisar() && Notification.permission === 'granted';
const chave = () => Uint8Array.from(atob(VAPID_PUBLICA.replace(/-/g, '+').replace(/_/g, '/') + '='), (c) => c.charCodeAt(0));
const inscrever = async () => { const reg = await navigator.serviceWorker.ready; return await reg.pushManager.getSubscription() || reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chave() }); };

export async function ligar() {
  if (demo) return 'No exemplo os lembretes não ligam.';
  if (!podeAvisar()) return /iPhone|iPad/.test(navigator.userAgent) ? 'No iPhone, primeiro adicione a Agenda à Tela de Início e abra por lá.' : 'Este navegador não recebe lembretes.';
  if (await Notification.requestPermission() !== 'granted') return 'Permita as notificações para receber lembretes.';
  try {
    const s = await inscrever(), r = await pedir({ acao: 'push', endpoint: s.endpoint, ligar: true });
    if (!r.ok) return 'Não deu para ligar agora. Tente de novo.';
    guarda.por('avisos', true); guarda.por('avisosEm', s.endpoint); return '';
  } catch { return 'Não deu para ligar agora. Tente de novo.'; }
}
export async function desligar() {
  guarda.por('avisos', false);
  try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { await pedir({ acao: 'push', endpoint: s.endpoint, ligar: false }); await s.unsubscribe(); } } catch {}
}
// a inscrição pode vencer sozinha: ao abrir o app, confere e refaz
export async function conferir() {
  if (demo || !avisando()) return;
  try { const s = await inscrever(); if (s.endpoint !== guarda.ler('avisosEm', '') && (await pedir({ acao: 'push', endpoint: s.endpoint, ligar: true })).ok) guarda.por('avisosEm', s.endpoint); } catch {}
}
