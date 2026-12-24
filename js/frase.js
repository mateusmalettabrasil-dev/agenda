// Entende um compromisso escrito numa frase: "Vôlei sexta das 18h às 20h". Sem internet e sem IA: são só regras.
// O que não for dia, hora, repetição ou lembrete vira o título. Testes em frase.teste.mjs
import { soma, semana, entre, MESES } from './dados.js';

// mesmo tamanho do original, sem acento e minúsculo: assim dá para recortar o título pela posição
export const plano = (s) => Array.from(s, (c) => { const p = c.normalize('NFD')[0].toLowerCase(); return p.length === c.length ? p : c; }).join('');
const SEM = { domingo: 0, segunda: 1, seg: 1, terca: 2, quarta: 3, qua: 3, quinta: 4, qui: 4, sexta: 5, sex: 5, sabado: 6, sab: 6 };
const NUM = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6 };
const n = (x) => NUM[x] ?? +x, dois = (x) => String(x).padStart(2, '0');
const DIA = '(?:domingo|segunda|terca|quarta|quinta|sexta|sabado|seg|qua|qui|sex|sab)(?:-?\\s?feira)?', MES = `(${MESES.map(plano).join('|')})`;
// "segunda chamada" não é um dia
const ORDEM = '(?!s?\\s+(?:chamada|fase|etapa|parte|opcao|via|vez|guerra|serie|edicao|temporada|rodada|divisao|mao)\\b)';
const HORA = '(\\d{1,2})(?::(\\d{2})|(\\s*h(?:oras?|rs|s)?)(?![a-z])(?:\\s*(\\d{2})(?!\\d))?)?(?:\\s+e\\s+(meia|\\d{2})(?!\\d))?(?:\\s+(?:da|de)\\s+(manha|tarde|noite|madrugada))?';
const diaDe = (t) => SEM[t.replace(/-?\s?feira$/, '').replace(/s$/, '')];
const data = (a, m, d) => { const x = `${a}-${dois(m)}-${dois(d)}`, t = Date.parse(x + 'T12:00:00Z'); return m >= 1 && m <= 12 && !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === x ? x : ''; };

function lerHora([h, m1, un, m2, e, per]) {
  let H = +h; const M = m1 ? +m1 : m2 ? +m2 : e ? (e === 'meia' ? 30 : +e) : 0; if (H === 24) H = 0; if (H > 23 || M > 59) return null;
  if ((per === 'tarde' || per === 'noite') && H < 12) H = per === 'noite' && H < 4 ? H : H + 12;
  return { H, M, vago: !per && H >= 1 && H <= 5 && !/^0/.test(h), un: Boolean(un || m1) };
}
const texto = (min) => { min = ((min % 1440) + 1440) % 1440; return `${dois(Math.floor(min / 60))}:${dois(min % 60)}`; };

// hoje e agora: 'AAAA-MM-DD' e 'HH:MM'. base: o dia aberto na tela, que vale quando a frase não diz o dia
export function entender(frase, { hoje, agora = '00:00', base = hoje }) {
  const t = String(frase).normalize('NFC').replace(/\s+/g, ' ').trim(); let s = plano(t);
  // acha, usa e risca da frase
  const pega = (re, usa) => { const m = new RegExp(re).exec(s); if (!m || usa(m.slice(1), m) === false) return false; s = s.slice(0, m.index) + '\u0001'.repeat(m[0].length) + s.slice(m.index + m[0].length); return true; };
  let dia = '', ate = '', repete = null, lembrete = null, ini = null, fim = null, dura = 0, faixa = null, semanaVem = false, mesVem = false;

  pega('\\b(?:e\\s+)?(?:(?:me\\s+)?(?:lembra|lembre|lembrar|avisa|avise|avisar)|(?:com\\s+)?lembrete(?:\\s+de)?)\\s+(\\d{1,2}|uma?|duas|meia)\\s*(min(?:utos?)?|h(?:oras?)?|dias?)\\s+antes\\b', ([q, u]) => { const v = q === 'meia' ? 30 : n(q) * (u[0] === 'm' ? 1 : u[0] === 'h' ? 60 : 1440); if (![10, 30, 60, 120, 1440].includes(v)) return false; lembrete = v; });
  pega('\\bsem\\s+lembrete\\b', () => { lembrete = -1; });

  // repetição
  const lista = `(${DIA}s?(?:(?:\\s*,\\s*|\\s+e\\s+)(?:as\\s+|aos\\s+)?${DIA}s?)*)\\b`, dias = (x) => [...new Set((x.match(new RegExp(DIA, 'g')) || []).map(diaDe))].sort();
  pega(`\\b(?:tod[oa]s?\\s+(?:os\\s+|as\\s+)?)${lista}`, ([l]) => { repete = { freq: 'semana', dias: dias(l) }; })
    || pega(`\\b(?:as\\s+|aos\\s+|nas\\s+|nos\\s+)?((?:domingos|segundas|tercas|quartas|quintas|sextas|sabados)(?:-?\\s?feiras?)?(?:(?:\\s*,\\s*|\\s+e\\s+)(?:as\\s+|aos\\s+)?${DIA}s?)*)\\b`, ([l]) => { repete = { freq: 'semana', dias: dias(l) }; })
    || pega('\\b(?:todo\\s+(?:santo\\s+)?dia|todos\\s+os\\s+dias|diariamente)\\b(?!\\s+\\d{1,2}(?!\\d|\\s*h|:))', () => { repete = { freq: 'dia', dias: [] }; }) || pega('\\b(?:toda\\s+semana|semanalmente)\\b', () => { repete = { freq: 'semana', dias: [] }; })
    || pega('\\btodo\\s+(?=dia\\s+\\d)', () => { repete = { freq: 'mes', dias: [] }; }) || pega('\\b(?:todo\\s+mes|mensalmente)\\b', () => { repete = { freq: 'mes', dias: [] }; }) || pega('\\b(?:todo\\s+ano|anualmente)\\b', () => { repete = { freq: 'ano', dias: [] }; });

  // datas
  const ano = +hoje.slice(0, 4), mes = +hoje.slice(5, 7), nomeM = (x) => MESES.map(plano).indexOf(x) + 1;
  const comMes = (d, m, a) => { if (a) return data(+a < 100 ? 2000 + +a : +a, m, d); const x = data(ano, m, d); return x && x < hoje ? data(ano + 1, m, d) : x || data(ano + 1, m, d); };
  const soDia = (d, de = hoje) => { let a = +de.slice(0, 4), m = +de.slice(5, 7); for (let i = 0; i < 13; i++) { const x = data(a, m, d); if (x && x >= de) return x; if (++m > 12) { m = 1; a++; } } return ''; };
  if (repete) pega(`\\bate\\s+(?:o\\s+)?(?:dia\\s+)?(\\d{1,2})(?:\\/(\\d{1,2})|\\s+de\\s+${MES})`, ([d, m, nm]) => { const x = comMes(+d, m ? +m : nomeM(nm)); if (!x) return false; repete.ate = x; });
  pega('\\b(?:n[ao]\\s+)?semana\\s+que\\s+vem\\b|\\b(?:na\\s+)?proxima\\s+semana\\b', () => { semanaVem = true; }); pega('\\b(?:d?o\\s+|no\\s+)?(?:mes\\s+que\\s+vem|proximo\\s+mes)\\b', () => { mesVem = true; });
  const varios = (x, y) => { if (!x || !y || y < x || entre(x, y) > 366) return false; dia = x; ate = y; };
  pega(`\\b(?:de\\s+|do\\s+)?(?:dia\\s+)?(\\d{1,2})(?:\\/(\\d{1,2})|\\s+de\\s+${MES})?\\s+(?:a|ate|ao)\\s+(?:o\\s+)?(?:dia\\s+)?(\\d{1,2})(?:\\/(\\d{1,2})|\\s+de\\s+${MES})(?!\\d)`, ([d1, m1, n1, d2, m2, n2]) => { const b = m2 ? +m2 : nomeM(n2), a = m1 ? +m1 : n1 ? nomeM(n1) : b, x = comMes(+d1, a); let y = comMes(+d2, b); if (x && y && y < x) y = data(+x.slice(0, 4) + 1, b, +d2); return varios(x, y); })
    || pega('\\b(?:do\\s+)?dia\\s+(\\d{1,2})\\s+(?:a|ate|ao)\\s+(?:o\\s+)?(?:dia\\s+)?(\\d{1,2})(?!\\d|\\s*h|:)', ([d1, d2]) => { const x = soDia(+d1); return varios(x, x && soDia(+d2, x)); })
    || pega(`\\b(?:no\\s+)?(?:dia\\s+)?(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{4}|\\d{2}))?(?!\\d)`, ([d, m, a]) => { const x = comMes(+d, +m, a); if (!x) return false; dia = x; })
    || pega(`\\b(?:no\\s+)?(?:dia\\s+)?(\\d{1,2}|primeiro)[ºo]?\\s+de\\s+${MES}(?:\\s+de\\s+(\\d{4}))?\\b`, ([d, m, a]) => { const x = comMes(d === 'primeiro' ? 1 : +d, nomeM(m), a); if (!x) return false; dia = x; })
    || pega('\\b(?:no\\s+)?dia\\s+(\\d{1,2}|primeiro)(?!\\d|\\/|\\s*h\\b)', ([d]) => { const x = soDia(d === 'primeiro' ? 1 : +d, mesVem ? soma(hoje.slice(0, 7) + '-01', 32).slice(0, 7) + '-01' : hoje); if (!x) return false; dia = x; })
    || pega('\\bdepois\\s+de\\s+amanha\\b', () => { dia = soma(hoje, 2); }) || pega('\\bamanha\\b', () => { dia = soma(hoje, 1); }) || pega('\\bhoje\\b', () => { dia = hoje; })
    || pega('\\b(?:daqui\\s+a|em)\\s+(\\d{1,3}|uma?|dois|duas|tres|quatro|cinco|seis)\\s+(dias?|semanas?)\\b', ([q, u]) => { dia = soma(hoje, n(q) * (u[0] === 's' ? 7 : 1)); });
  let forte = false, diaSem = null;
  if (!dia && !repete?.dias.length) {
    pega(`\\b(?:de\\s+|da\\s+)?(${DIA})\\s+(?:a|ate)\\s+(${DIA})\\b`, ([a, b]) => { faixa = [diaDe(a), diaDe(b)]; })
      || pega(`\\b(?:n[ao]\\s+|nesta\\s+|neste\\s+|ness[ae]\\s+|est[ae]\\s+|ess[ae]\\s+)?(proxim[ao]\\s+)?(${DIA})${ORDEM}(\\s+que\\s+vem)?\\b`, ([p, d, q]) => { diaSem = diaDe(d); forte = Boolean(p || q); });
  } else pega(`\\b(?:n[ao]\\s+)?${DIA}${ORDEM}\\b`, () => {});   // "sexta, dia 28": a data manda

  // horas
  pega('\\b(?:por|durante)\\s+(?:(\\d{1,2}|uma|duas|tres|quatro|meia)\\s*h(?:oras?|s)?(?![a-z])(?:\\s*(?:e\\s+(meia)|(\\d{2})))?|(\\d{1,3})\\s*min(?:utos?)?\\b)', ([h, meia, m, min]) => { dura = min ? +min : h === 'meia' ? 30 : n(h) * 60 + (meia ? 30 : +(m || 0)); });
  s = s.replace(/\bmeio[- ]dia\b/g, (x) => '12h'.padStart(x.length, '\u0001')).replace(/\bmeia[- ]noite\b/g, (x) => '00h'.padStart(x.length, '\u0001'));
  const mm = (x) => x.H * 60 + x.M;
  pega(`(?:\\b(das?|de|as|entre)\\s+)?\\b${HORA}\\s*(?:as|a|ate(?:\\s+as)?|-|–|e)\\s*${HORA}(?![\\d/])`, (g) => {
    const a = lerHora(g.slice(1, 7)), b = lerHora(g.slice(7, 13)); if (!a || !b || !(g[0] || a.un || b.un)) return false; if (g[0] === 'de' && !a.un && !b.un && b.H <= a.H) return false;
    // "das 2 às 4" é de tarde; "das 10 às 2" termina às 14h; "das 22h às 2h" vira a noite
    const per = g[12]; if (a.vago) { if (!(per === 'manha' || per === 'madrugada')) a.H += 12; } else if (!g[6] && (per === 'tarde' || per === 'noite') && a.H < 12 && a.H + 12 < b.H) a.H += 12;
    if (b.vago && b.H + 12 > a.H) b.H += 12; else if (!per && b.H < 12 && b.H <= a.H && a.H < 12) b.H += 12;
    ini = mm(a); fim = mm(b); return ini !== fim;
  }) || (() => {
    // "às 18", "18h", "18:30"; mas "as 3 provas" não é hora
    const re = new RegExp(`(?:\\b(as|pelas|la\\s+pelas|a\\s+partir\\s+das)\\s+)?\\b${HORA}(?![\\d/])`, 'g'); let m;
    while ((m = re.exec(s))) {
      const h = lerHora(m.slice(2, 8)), resto = s.slice(m.index + m[0].length); if (!h) continue;
      const certo = h.un || m[7] || (m[1] && (/[àÀ]/.test(t[m.index]) || /^\s*(?:$|[\u0001,.]|(?:com|no|na|em|do|da|de|para|pra|e)\b)/.test(resto))); if (!certo) continue;
      if (h.vago) h.H += 12; ini = mm(h); s = s.slice(0, m.index) + '\u0001'.repeat(m[0].length) + resto; return;
    }
  })();
  if (ini !== null && fim === null) fim = ini + (dura || 60);

  // fecha o dia
  const passou = ini !== null && texto(ini) <= agora, proximo = (alvo, pulaHoje) => { const x = (alvo - semana(hoje) + 7) % 7; return soma(hoje, x || (pulaHoje ? 7 : 0)); };
  const segunda = soma(hoje, 7 - (semana(hoje) + 6) % 7);   // a segunda da semana que vem
  const achouDia = Boolean(dia || diaSem !== null || faixa || repete?.dias.length || semanaVem);
  if (diaSem !== null) dia = semanaVem ? soma(segunda, (diaSem + 6) % 7) : proximo(diaSem, forte || passou);
  if (faixa) {
    const [a, b] = faixa, quantos = (b - a + 7) % 7;
    // com hora, "segunda a sexta" repete; sem hora, é um compromisso de vários dias
    if (ini !== null) { repete = { freq: 'semana', dias: Array.from({ length: quantos + 1 }, (_, i) => (a + i) % 7).sort() }; } else { dia = semanaVem ? soma(segunda, (a + 6) % 7) : proximo(a, false); ate = soma(dia, quantos); }
  }
  if (repete?.dias.length && !dia) { dia = passou || semanaVem ? soma(hoje, 1) : hoje; if (semanaVem) dia = segunda; while (!repete.dias.includes(semana(dia))) dia = soma(dia, 1); }
  if (!dia) dia = semanaVem ? soma(hoje, 7) : base;
  if (repete?.freq === 'semana' && !repete.dias.length) repete.dias = [semana(dia)];
  if (repete) repete.ate ||= '';

  // o que sobrou é o título
  let titulo = Array.from({ length: t.length }, (_, i) => s[i] === '\u0001' ? '\u0001' : t[i]).join('').replace(/\u0001+/g, '\u0001').replace(/\s*\u0001\s*/g, '\u0001');
  const sobra = /(?:^|\s)(?:às|as|à|a|ao|o|os|de|do|da|das|dos|no|na|em|dia|e|até|para|pra|com)$/i;
  titulo = titulo.split('\u0001').map((p, i, l) => { p = p.replace(/^[\s,;.–-]+|[\s,;–-]+$/g, ''); if (i < l.length - 1) while (sobra.test(p)) p = p.replace(sobra, '').replace(/[\s,;–-]+$/, ''); if (i) p = p.replace(/^(?:e|às|as)\s+(?=\S)/i, ''); return p; }).filter(Boolean).join(' ');
  titulo = titulo.replace(/^(?:anotar|anota|marcar|marca|agendar|agenda)\s+(?=\S)/i, '').trim(); titulo = titulo && titulo[0].toUpperCase() + titulo.slice(1);
  const diaTodo = ini === null;
  return { titulo, dia, ate: diaTodo ? ate || dia : dia, diaTodo, ini: diaTodo ? '' : texto(ini), fim: diaTodo ? '' : texto(fim), repete, lembrete, achouDia, achouHora: !diaTodo };
}
