// Contas de calendário, sem tela. Testes em dados.teste.mjs
const DIA = 86400000;
const t = (dia) => Date.parse(dia + 'T12:00:00Z');
export const soma = (dia, n) => new Date(t(dia) + n * DIA).toISOString().slice(0, 10);
export const semana = (dia) => new Date(t(dia)).getUTCDay();
export const entre = (a, b) => Math.round((t(b) - t(a)) / DIA);
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
export const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
export const nomeMes = (dia) => MESES[+dia.slice(5, 7) - 1];
export const curto = (dia) => `${DIAS[semana(dia)].split('-')[0]}, ${+dia.slice(8)} de ${nomeMes(dia)}`;
export const agoraLocal = () => {
  const p = {}; for (const x of new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date())) p[x.type] = x.value;
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};
// a grade do mês: semanas inteiras, de domingo a sábado, como na folhinha
export function grade(mes) {
  const um = mes + '-01', de = soma(um, -semana(um)), prox = soma(um, 32).slice(0, 7) + '-01';
  const n = Math.ceil((entre(de, prox)) / 7) * 7;
  return { de, ate: soma(de, n), dias: Array.from({ length: n }, (_, i) => soma(de, i)) };
}
export const mesVizinho = (mes, n) => { const [a, m] = mes.split('-').map(Number), x = a * 12 + m - 1 + n; return `${Math.floor(x / 12)}-${String(x % 12 + 1).padStart(2, '0')}`; };

export function pascoa(ano) {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = b >> 2, e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = c >> 2, k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), s = h + l - 7 * m + 114;
  return `${ano}-${String(Math.floor(s / 31)).padStart(2, '0')}-${String(s % 31 + 1).padStart(2, '0')}`;
}
const FIXOS = { '01-01': 'Ano-Novo', '04-21': 'Tiradentes', '05-01': 'Dia do Trabalho', '08-15': 'Assunção de Nossa Senhora (BH)', '09-07': 'Independência', '10-12': 'Nossa Senhora Aparecida', '11-02': 'Finados', '11-15': 'Proclamação da República', '11-20': 'Consciência Negra', '12-08': 'Imaculada Conceição (BH)', '12-25': 'Natal' };
export function feriado(dia) {
  const p = pascoa(+dia.slice(0, 4)), n = entre(p, dia);
  return FIXOS[dia.slice(5)] || { [-2]: 'Sexta-feira Santa', 0: 'Páscoa', 60: 'Corpus Christi (BH)' }[n] || '';
}
export const vermelho = (dia) => semana(dia) === 0 || Boolean(feriado(dia));

// ---- compromissos
export const noDia = (e, dia) => e.diaTodo ? e.ini <= dia && e.fim >= dia : e.ini < dia + 'T24' && (e.fim > dia + 'T00:00' || e.ini === dia + 'T00:00');
export const doDia = (lista, dia) => lista.filter((e) => noDia(e, dia)).sort((a, b) => (b.diaTodo - a.diaTodo) || a.ini.localeCompare(b.ini) || a.titulo.localeCompare(b.titulo, 'pt'));
// na aba Minha entram os meus e os da família em que eu estou
export const meus = (eventos, pid) => eventos.filter((e) => e.agenda === 'minha' || !e.quem.length || e.quem.includes(pid));
export const daFamilia = (eventos) => eventos.filter((e) => e.agenda === 'familia');

// posição de um horário na faixa do dia, de 6h à meia-noite, em %
const DE = 6, ATE = 24;
const horaEm = (x, dia) => x < dia ? 0 : x.slice(0, 10) > dia ? 24 : +x.slice(11, 13) + +x.slice(14, 16) / 60;
export function naFaixa(ini, fim, dia) {
  if (ini.slice(0, 10) > dia || fim <= dia + 'T00:00') return null;
  const a = Math.max(DE, horaEm(ini, dia)), b = Math.min(ATE, horaEm(fim, dia));
  return b <= a ? null : { x: (a - DE) / (ATE - DE) * 100, w: (b - a) / (ATE - DE) * 100 };
}
export const hora = (x) => x.slice(11, 16);
export const semTags = (x) => x.replace(/<br\s*\/?>|<\/p>|<\/li>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
