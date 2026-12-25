// Ouvir um compromisso falado. Quem transforma a fala em texto é o próprio navegador (Web Speech API): sem chave e sem IA paga.
// falado() arruma o texto para o frase.js entender: "às quatro da tarde" vira "às 4 da tarde". Testes em voz.teste.mjs
import { MESES } from './dados.js';
import { plano } from './frase.js';

const Ouvido = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
export const podeOuvir = Boolean(Ouvido);

const UNI = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9 };
const DEZ = { dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19 };
const VINTE = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50 };
const j = (o) => Object.keys(o).join('|'), P = `(?:(?:${j(VINTE)})(?:\\s+e\\s+(?:${j(UNI)})\\b)?|${j(DEZ)}|${j(UNI)})\\b`;
const valor = (t) => t.split(/\s+e\s+/).reduce((s, p) => s + (UNI[p] ?? DEZ[p] ?? VINTE[p]), 0);
// procura sem acento e troca no texto de verdade: os dois têm o mesmo tamanho
function troca(t, re, faz) {
  const s = plano(t); let r = '', i = 0;
  for (const m of s.matchAll(new RegExp(re, 'g'))) { const novo = faz(m, t); if (novo === null) continue; r += t.slice(i, m.index) + novo; i = m.index + m[0].length; }
  return r + t.slice(i);
}
const numero = (t, antes, depois = '') => troca(t, `(?<=${antes})${P}${depois}`, (m) => String(valor(m[0])));

export function falado(bruto) {
  let t = String(bruto).normalize('NFC').replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, ''), familia = false;
  // o que se diz para o app, e não faz parte do compromisso
  t = troca(t, '^(?:(?:ok|oi|entao|ei)\\b,?\\s*)?(?:por\\s+favor,?\\s+)?', () => '');
  t = troca(t, '[\\s,]*\\bpor\\s+favor$', () => '');
  t = troca(t, '[\\s,]*\\b(?:(?:n|d)?a\\s+(?:minha\\s+)?agenda\\s+da\\s+(?:minha\\s+)?familia|(?:em|para|pra|com)\\s+(?:a\\s+)?agenda\\s+da\\s+familia)\\b,?', () => { familia = true; return ''; });
  t = troca(t, '[\\s,]*\\bn?a\\s+(?:minha\\s+)?agenda\\b,?', () => '');
  t = t.trim(); t = troca(t, '^(?:(?:eu\\s+)?(?:quero|preciso|queria)\\s+)?(?:coloca|colocar|coloque|adiciona|adicionar|adicione|anota|anotar|anote|marca|marcar|marque|agenda|agendar|agende|bota|botar|cria|criar|crie|poe|inclui|incluir|(?:me\\s+)?(?:lembra|lembre|lembrar)(?:\\s+(?:de|que|da|do))|eu\\s+tenho|tenho|vou\\s+ter|eu\\s+vou\\s+ter|vai\\s+ter)(?=\\s)(?:\\s+(?:ai|la|para\\s+mim|pra\\s+mim))?(?:\\s*[,:])?\\s*(?:(?:um\\s+compromisso|que\\s+(?:eu\\s+)?tenho|que\\s+vai\\s+ter)[,:]?\\s+)?(?:uma?\\s+)?', () => '');

  // números por extenso, só onde são dia, hora ou contagem de tempo
  const M = MESES.map(plano).join('|'), H = '(?:\\bas|\\bdas|\\bpelas|\\bentre\\s+as|\\bate|\\bate\\s+as|\\bpara\\s+as|\\bpras?)\\s+';
  t = numero(t, '\\bdia\\s+'); t = numero(t, '\\bdia\\s+\\d{1,2}\\s+(?:a|ao|ate|ate\\s+o)\\s+(?:dia\\s+)?');
  t = troca(t, `\\b${P}(?=\\s+de\\s+(?:${M})\\b)`, (m) => String(valor(m[0]))); t = troca(t, `\\b${P}(?=\\s+(?:a|ate|ao)\\s+(?:dia\\s+)?\\d{1,2}\\s+de\\s+(?:${M})\\b)`, (m) => String(valor(m[0])));
  t = troca(t, `\\b${P}(?=\\s+(?:horas?|minutos?|min)\\b)`, (m) => String(valor(m[0])));
  t = numero(t, '\\bdaqui\\s+a\\s+', '(?=\\s+(?:dias?|semanas?)\\b)');
  t = numero(t, H, `(?=\\s*(?:$|,|\\d|(?:e|h|horas?|da|de|do|no|na|a|as|ate|em|com|para|pra|hoje|amanha|depois|todo|toda|domingo|segunda|terca|quarta|quinta|sexta|sabado|dia)\\b))`);
  t = numero(t, `${H}\\d{1,2}(?:\\s+horas?)?\\s+e\\s+`);
  // "16 horas e 30 minutos", "15 para as 8"
  t = troca(t, '\\b(\\d{1,2})\\s*(?:h|horas?)\\s+e\\s+(\\d{1,2})\\s*(?:minutos?|min)\\b', (m) => `${m[1]}:${m[2].padStart(2, '0')}`);
  t = troca(t, '\\b(?:(?:as|aos)\\s+)?(5|10|15|20|25|cinco|dez|quinze|vinte|vinte\\s+e\\s+cinco)\\s+(?:minutos\\s+)?(?:para|pra|pras)\\s+(?:as?\\s+)?(\\d{1,2})(?!\\d|:)(?:\\s+horas?\\b)?', (m) => { const q = +m[1] || valor(m[1]), h = +m[2]; return h < 1 || h > 24 ? null : `às ${h === 1 ? 12 : h - 1}:${60 - q}`; });
  t = t.replace(/\s+/g, ' ').trim();
  return { texto: t && t[0].toUpperCase() + t.slice(1), familia };
}

export const ERROS = {
  'not-allowed': 'O microfone está bloqueado. Libere nas permissões do navegador e toque nele de novo.',
  'service-not-allowed': 'Este navegador não deixou usar a voz. Dá para escrever aqui.',
  'audio-capture': 'Não achei um microfone neste aparelho.',
  'no-speech': 'Não ouvi nada. Toque no microfone e fale de novo.',
  network: 'Para ouvir, precisa de internet. Dá para escrever aqui.',
  'language-not-supported': 'Este navegador não entende português falado. Dá para escrever aqui.',
};
const OUTRO = 'Não consegui ouvir. Tente de novo ou escreva aqui.';

// chega(texto, acabou) a cada pedaço; fim(erro) uma vez só, com '' quando deu certo
export function ouvir({ chega, fim }) {
  const o = new Ouvido(); let ouviu = '', acabou = false, espera;
  const sai = (erro) => { if (acabou) return; acabou = true; clearTimeout(espera); if (ouviu && !erro) chega(ouviu, true); fim(erro); };
  // se o navegador nunca responder, não fica ouvindo para sempre
  const vigia = (ms) => { clearTimeout(espera); espera = setTimeout(() => { sai(ouviu ? '' : OUTRO); try { o.abort(); } catch {} }, ms); };
  o.lang = 'pt-BR'; o.interimResults = true; o.continuous = false; o.maxAlternatives = 1;
  o.onresult = (ev) => {
    if (acabou) return; let t = '';
    // alguns celulares repetem o começo a cada pedaço, em vez de mandar só o que falta
    for (const r of ev.results) { const p = r[0].transcript.trim(); if (!p) continue; t = !t || plano(p).startsWith(plano(t)) ? p : `${t} ${p}`; }
    if (t) { ouviu = t; chega(t, false); } vigia(12000);
  };
  o.onstart = () => vigia(20000);
  o.onerror = (ev) => sai(ev.error === 'aborted' || (ev.error === 'no-speech' && ouviu) ? '' : ERROS[ev.error] || OUTRO);
  o.onend = () => sai(ouviu ? '' : ERROS['no-speech']);
  // a primeira vez espera a pessoa responder se deixa usar o microfone
  vigia(60000); try { o.start(); } catch { setTimeout(() => sai(OUTRO)); }
  return { para: () => { vigia(5000); try { o.stop(); } catch {} }, larga: () => { acabou = true; clearTimeout(espera); try { o.abort(); } catch {} } };
}
