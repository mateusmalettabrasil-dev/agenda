import { icone } from './icones.js';
import * as d from './dados.js';
import { pedir, dizer, guarda, acesso, entrar, tokenDo, sorteio, demo } from './api.js';
import * as push from './push.js';
import { htmlCeu, irCeu, andar, empurrar, pousar, modoEscuro } from './ceu.js';
import { foto, mover, abas, folhaEntra, aparece, nega, puxar, soltar, anima, fotoFixos, moverFixos } from './movimento.js';
import { entender, plano } from './frase.js';
import { podeOuvir, ouvir, falado } from './voz.js';
import { assunto } from './assunto.js';
import { desenho } from './desenhos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app'), folha = $('#folha');
const x = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const maiuscula = (s) => s[0].toUpperCase() + s.slice(1);
const largo = matchMedia('(min-width: 900px)'), calmo = matchMedia('(prefers-reduced-motion: reduce)');

let hoje = d.agoraLocal().slice(0, 10);
const E = { aba: guarda.ler('aba', 'minha'), vista: 'dia', dia: hoje, mes: hoje.slice(0, 7), meses: guarda.ler('meses', {}), quem: guarda.ler('quem', null), erro: '', lendo: new Set(), fixos: guarda.ler('fixos', []), contagem: guarda.ler('contagem', []) };
const pessoa = (pid) => E.quem?.pessoas.find((p) => p.pid === pid);
const eu = () => E.quem?.eu;

// ---------- leitura
let recadoT, recadoFaz = null;
// acao: [nome do botão, o que faz]; o aviso fica 7 s na tela para dar tempo
function recado(t, certo, acao) { const r = $('#recado'); recadoFaz = acao?.[1] || null; r.classList.toggle('acao', Boolean(acao)); r.innerHTML = (certo ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="M5 12.5l5 5L19.5 7"/></svg>' : '') + `<span>${x(t)}</span>${acao ? `<button type="button">${acao[0]}</button>` : ''}`; r.classList.add('ve'); encolher(); clearTimeout(recadoT); recadoT = setTimeout(calar, acao ? 7000 : 4200); }
function calar() { recadoFaz = null; $('#recado').classList.remove('ve'); encolher(); }
$('#recado').addEventListener('click', (ev) => { const faz = recadoFaz; if (!faz || !ev.target.closest('button')) return; clearTimeout(recadoT); calar(); faz(); });
async function buscar(mes, forcar) {
  const tem = E.meses[mes];
  if (E.lendo.has(mes) || (!forcar && tem && Date.now() - tem.t < 60000)) return;
  E.lendo.add(mes); const g = d.grade(mes), r = await pedir({ acao: 'ver', de: g.de, ate: g.ate });
  E.lendo.delete(mes);
  if (r.ok) {
    E.erro = ''; E.quem = { eu: r.eu, pessoas: r.pessoas, temFamilia: r.temFamilia, nomeDono: r.nomeDono };
    E.meses[mes] = { t: Date.now(), eventos: r.eventos, ocupado: r.ocupado, faltou: r.faltou };
    if (r.contagem && !r.contagemFaltou) { E.contagem = r.contagem; guarda.por('contagem', r.contagem); }
    // no celular ficam os 4 meses lidos por último
    guardarMeses(); guarda.por('quem', E.quem);
  } else if (r.motivo === 'sem-acesso') { return porta('Este link não vale mais. Peça um novo a quem criou a agenda.'); }
  else E.erro = r.motivo;
  desenhar();
}
const guardarMeses = () => guarda.por('meses', Object.fromEntries(Object.entries(E.meses).sort((a, b) => b[1].t - a[1].t).slice(0, 4)));
const reler = async () => { for (const m of Object.keys(E.meses)) E.meses[m].t = 0; await buscar(E.mes, true); conferirFixos(); };
const mesCru = (dia) => E.meses[dia.slice(0, 7)] || (dia >= d.grade(E.mes).de && dia < d.grade(E.mes).ate ? E.meses[E.mes] : undefined);
// o que está sendo apagado já não aparece
const mesDe = (dia) => { const m = mesCru(dia); return m && sumindo.length ? { ...m, eventos: m.eventos.filter((e) => !some(e)) } : m; };
const daAba = (m) => !m ? [] : E.aba === 'familia' ? d.daFamilia(m.eventos) : d.meus(m.eventos, eu()?.pid);

// ---------- telas
const tons = (c) => `--c:var(--${c}-c);--m:var(--${c}-m);--f:var(--${c}-f)${c === 'familia' ? ';--v:var(--familia-v);--w:var(--familia-w)' : ''}`;
const diaPerto = (dia) => ({ [-1]: 'Ontem', 0: 'Hoje', 1: 'Amanhã' })[d.entre(hoje, dia)] || maiuscula(d.DIAS[d.semana(dia)].split('-')[0]);
const mesAberto = () => largo.matches || E.vista === 'mes';

const nomeDe = (e, html = x(e.titulo)) => (e.importante ? `<svg class="astro-nome" viewBox="0 0 256 256" role="img" aria-label="Importante:">${icone('importante').replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>` : '') + html;
const desenhoDe = (e) => desenho(assunto(e.titulo, e.agenda === 'familia' ? 'house-line' : 'calendar-dots'));

// a casca fica parada na tela; só o miolo de cada parte é refeito. Assim o céu pode mudar aos poucos.
function casca() {
  app.innerHTML = `<div class="casca"><div class="alto">${htmlCeu}<div class="dentro"><header class="topo" id="topo"><nav class="abas" aria-label="Qual agenda"><button data-faz="aba" data-v="minha">Minha</button><button data-faz="aba" data-v="familia">Família</button><div class="abas-on" aria-hidden="true"><span>Minha</span><span>Família</span></div></nav>${demo ? '<span class="exemplo">Exemplo</span>' : ''}<button class="redondo" data-faz="buscar" aria-label="Buscar compromisso">${icone('busca')}</button><button class="redondo" data-faz="ajustes" aria-label="Pessoas e ajustes">${icone('pessoas')}</button></header><div id="titulo"></div><div id="conta"></div></div></div><main class="dentro corpo"><section class="fixados" id="b-fix" aria-label="Fixados neste aparelho"></section><section class="calendario" id="cal" aria-label="Calendário"></section><section class="dia" id="b-dia" aria-label="Compromissos"></section></main></div>
  <div class="fixos">${podeOuvir ? `<button class="dizer" data-faz="falar" aria-label="Falar um compromisso">${icone('microfone')}</button>` : ''}<button class="dizer" data-faz="dizer" aria-label="Anotar com uma frase">${icone('conversa')}</button><button class="anotar" data-faz="anotar" aria-label="Anotar">${icone('mais')}<span>Anotar</span></button></div>`;
}
// só refaz a parte que mudou: o que está se mexendo continua até o fim
const por = (el, html) => { if (el.feito === html) return; el.innerHTML = html; el.feito = html; };
let tinha = false;
// modo: { tipo: 'dia' | 'aba' | 'vista', n: para que lado o tempo anda }
function desenhar({ tipo, n = 0 } = {}) {
  if (!acesso()) return porta();
  const m = mesDe(E.dia), abriu = !$('#b-dia'); if (abriu) { casca(); ceuEm = ''; }
  tipo ||= abriu ? 'surge' : m && !tinha ? 'chega' : 'muda'; tinha = Boolean(m);
  document.documentElement.style.setProperty('--forte', `var(--${eu()?.cor || 'azul'}-f)`);
  const foco = app.contains(document.activeElement) && document.activeElement.dataset.faz ? { ...document.activeElement.dataset } : null, festa = d.feriado(E.dia), antes = foto(tipo), fixAntes = fotoFixos();
  por($('#b-fix'), telaFixos());
  por($('#titulo'), `<h1>${diaPerto(E.dia)}</h1><p>${+E.dia.slice(8)} de ${d.nomeMes(E.dia)}${festa ? `, ${festa}` : ''}</p><p class="frase">${frase(m)}</p>`);
  mostrarConta(abriu, tipo);
  por($('#cal'), mesAberto() ? telaMes() : telaSemana());
  por($('#b-dia'), telaDia());
  abas($('.abas'), E.aba); moverFixos(abriu ? null : fixAntes, tipo); mover(antes, tipo, n); ceu(); if (tipo === 'dia') andar($('.alto'), n, calmo.matches); mostrarAlvo(); setTimeout(encolher, 950);
  if (foco && !app.contains(document.activeElement)) $$(`[data-faz="${foco.faz}"]`, app).find((b) => b.dataset.v === foco.v)?.focus({ preventScroll: true });
}
// o céu mostra sempre a hora de agora; trocar de dia não mexe nele (pedido do Mateus)
let ceuEm = '';
function ceu() {
  const a = d.agoraLocal(); if (a === ceuEm) return; ceuEm = a;
  irCeu($('.alto'), minutos(a.slice(11)) / 60, a.slice(0, 10), calmo.matches, (cor) => { $('meta[name=theme-color]').content = cor; });
}
// uma frase com o que importa agora
function frase(m) {
  if (!m || (E.aba === 'familia' && !E.quem?.temFamilia)) return '';
  const l = d.doDia(daAba(m), E.dia), agora = d.agoraLocal(), com = l.filter((e) => !e.diaTodo);
  if (E.dia === hoje) {
    const ja = com.find((e) => e.ini <= agora && e.fim > agora), vem = com.find((e) => e.ini > agora);
    if (vem) return `${ja ? 'Depois' : 'A seguir'}: ${x(vem.titulo)}, às\u00a0${d.hora(vem.ini)}`;
    if (ja) return `${x(ja.titulo)} até ${d.hora(ja.fim)}, e mais nada`;
    if (com.length) return 'Tudo feito por hoje';
  }
  if (!l.length) return ''; if (E.dia < hoje) return l.length === 1 ? 'Foi 1 compromisso' : `Foram ${l.length} compromissos`;
  return `${l.length === 1 ? '1 compromisso' : `${l.length} compromissos`}${com.length ? `, o primeiro às ${com[0].ini.slice(0, 10) < E.dia ? '00:00' : d.hora(com[0].ini)}` : ''}`;
}

function celula(dia, fora, nome = '') {
  const m = mesDe(dia), l = d.doDia(daAba(m), dia), corE = (e) => e.agenda === 'familia' ? 'familia' : eu()?.cor || 'azul', pontos = [...new Set(l.map(corE))], vip = new Set(l.filter((e) => e.importante).map(corE));
  return `<button data-faz="ir" data-v="${dia}" class="${fora ? 'fora' : ''} ${d.vermelho(dia) ? 'festa' : ''} ${dia === hoje ? 'hoje' : ''}" ${dia === E.dia ? 'aria-current="true"' : ''} aria-label="${d.curto(dia)}${d.feriado(dia) ? ', ' + d.feriado(dia) : ''}, ${l.length === 1 ? '1 compromisso' : l.length + ' compromissos'}${vip.size ? ', tem importante' : ''}">${dia === E.dia ? '<i class="marca"></i>' : ''}${nome ? `<small>${nome}</small>` : ''}<b>${+dia.slice(8)}</b><span class="pontos">${pontos.map((c) => `<i ${vip.has(c) ? 'class="vip" ' : ''}style="${tons(c)}"></i>`).join('')}</span></button>`;
}
const NOMES = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
const topoCal = (mes, aberto) => `<div class="mes-topo">${largo.matches ? `<span class="nome-mes">${maiuscula(d.nomeMes(mes + '-01'))} <i>${mes.slice(0, 4)}</i></span>` : `<button class="nome-mes" data-faz="vista" aria-expanded="${aberto}" aria-label="${maiuscula(d.nomeMes(mes + '-01'))}, ${aberto ? 'fechar o mês' : 'ver o mês'}">${maiuscula(d.nomeMes(mes + '-01'))} <i>${mes.slice(0, 4)}</i>${icone('abre')}</button>`}
  ${E.dia !== hoje || mes !== hoje.slice(0, 7) ? '<button class="texto" data-faz="hoje">Hoje</button>' : ''}${aberto ? `<button class="redondo" data-faz="mes" data-v="-1" aria-label="Mês anterior">${icone('antes')}</button><button class="redondo" data-faz="mes" data-v="1" aria-label="Próximo mês">${icone('depois')}</button>` : ''}</div>`;
const telaSemana = () => { const de = d.soma(E.dia, -d.semana(E.dia)); return `${topoCal(E.dia.slice(0, 7), false)}<div class="sete pilulas">${NOMES.map((n, i) => celula(d.soma(de, i), false, n)).join('')}</div>`; };
const telaMes = () => `${topoCal(E.mes, true)}<div class="sete">${NOMES.map((n) => `<span aria-hidden="true">${n}</span>`).join('')}${d.grade(E.mes).dias.map((dia) => celula(dia, dia.slice(0, 7) !== E.mes)).join('')}</div>`;

const telaDia = () => { const m = mesDe(E.dia); return avisoTopo(m) + (E.aba === 'familia' && E.quem?.temFamilia ? faixas(E.dia, m) : '') + listaDia(E.dia, m); };
function avisoTopo(m) {
  if (E.erro) return `<div class="aviso"><p>${E.erro === 'sem-internet' ? 'Sem internet.' : x(dizer({ motivo: E.erro }))}${m ? ` Mostrando o que foi lido ${quandoLeu(m.t)}.` : ''}</p><button data-faz="reler">Tentar de novo</button></div>`;
  const f = (m?.faltou || []).map((p) => p === 'familia' ? 'da família' : 'de ' + (pessoa(p)?.nome || 'alguém'));
  return (f.length && E.aba === 'familia') || m?.faltou?.includes('familia') ? `<div class="aviso"><p>Não deu para ler a agenda ${x(f.join(' e '))}.</p><button data-faz="reler">Tentar de novo</button></div>` : '';
}
const quandoLeu = (t) => { if (!t) return 'antes'; const dif = d.entre(new Date(t - 10800000).toISOString().slice(0, 10), hoje); return `${dif === 0 ? 'hoje' : dif === 1 ? 'ontem' : `há ${dif} dias`} às ${new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })}`; };

function faixas(dia, m) {
  const fam = m ? d.doDia(d.daFamilia(m.eventos), dia).filter((e) => !e.diaTodo) : [], meus = m ? m.eventos.filter((e) => e.agenda === 'minha' && !e.diaTodo) : [];
  const i = (o, c) => { const p = d.naFaixa(o.ini, o.fim, dia); return p ? `<i class="${c}" style="left:${p.x.toFixed(2)}%;width:${p.w.toFixed(2)}%"></i>` : ''; };
  const agh = minutos(d.agoraLocal().slice(11)) / 60, ag = dia === hoje && agh > 6 ? (agh - 6) / 18 * 100 : null;
  return `<div class="faixas">${E.quem.pessoas.map((p) => {
    const oc = p.pid === eu().pid ? meus : (m?.ocupado || []).filter((o) => o.pid === p.pid), f = fam.filter((e) => !e.quem.length || e.quem.includes(p.pid));
    const fala = [...oc.filter((o) => d.naFaixa(o.ini, o.fim, dia)).map((o) => `ocupado de ${d.hora(o.ini)} a ${d.hora(o.fim)}`), ...f.map((e) => `${e.titulo} de ${d.hora(e.ini)} a ${d.hora(e.fim)}`)].join(', ') || 'livre';
    return `<span class="nome" style="${tons(p.cor)}"><i aria-hidden="true">${x(Array.from(p.nome)[0])}</i>${x(p.nome)}</span><div class="trilho" role="img" aria-label="${x(p.nome + ': ' + fala)}" style="${tons(p.cor)}"><span class="barras">${oc.map((o) => i(o, '')).join('')}${f.map((e) => i(e, 'fam')).join('')}</span>${ag === null ? '' : `<b style="left:${ag.toFixed(1)}%"></b>`}</div>`;
  }).join('')}<div class="horas" aria-hidden="true">${[9, 12, 15, 18, 21].map((h) => `<span style="left:${((h - 6) / 18 * 100).toFixed(1)}%">${h}h</span>`).join('')}</div></div>`;
}
const gente = (e) => e.agenda !== 'familia' || !E.quem || E.quem.pessoas.length < 2 || !e.quem.length ? '' : `<span class="gente" aria-label="${x(e.quem.map((q) => pessoa(q)?.nome).filter(Boolean).join(', '))}">${E.quem.pessoas.filter((p) => e.quem.includes(p.pid)).slice(0, 5).map((p) => `<i style="${tons(p.cor)}" aria-hidden="true">${x(Array.from(p.nome)[0])}</i>`).join('')}</span>`;

const emHoras = (min) => min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ' ' + min % 60 : ''}`;
const minDe = (t, dia) => d.entre(dia, t.slice(0, 10)) * 1440 + minutos(t.slice(11, 16));
function listaDia(dia, m) {
  if (E.aba === 'familia' && E.quem && !E.quem.temFamilia) return `<div class="vazio"><b>A agenda da família ainda não existe</b><p>${eu().dono ? 'Ela será criada como uma agenda nova, chamada “Família”, na sua conta Google.' : `Peça para ${x(E.quem.nomeDono)} criar.`}</p>${eu().dono ? '<button class="cheio" data-faz="criar-familia">Criar agenda da família</button>' : ''}</div>`;
  if (!m) return `<div class="vazio ${E.erro ? '' : 'lendo'}"><p>${E.erro ? 'Este mês ainda não foi lido neste aparelho.' : 'Buscando os compromissos…'}</p>${E.erro ? '' : '<div class="espera" aria-hidden="true"><i></i><i></i><i></i></div>'}</div>`;
  const l = d.doDia(daAba(m), dia), minha = E.aba === 'minha', agora = d.agoraLocal(), ag = dia === hoje ? minutos(agora.slice(11)) : -1;
  if (!l.length) return `<div class="vazio livre"><span class="simbolo" aria-hidden="true">${desenho(minha ? 'umbrella-simple' : 'house-line')}</span><b>${minha ? 'Dia livre' : 'Nada da família neste dia'}</b></div>`;
  let fim = null, r = '';
  const respiro = (txt, alt, on, horas = 0) => `<li class="respiro ${on ? 'agora' : ''}" style="min-height:${alt}px"><em aria-hidden="true">${'<i></i>'.repeat(Math.min(6, horas))}</em><span>${txt}</span></li>`;
  for (const e of l) {
    if (!e.diaTodo) {
      // o espaço cresce com o tempo livre até o próximo compromisso
      const a = Math.max(0, minDe(e.ini, dia)), de = fim ?? (ag >= 0 && ag < a ? 0 : a), vao = a - de, aqui = ag >= de && ag < a;
      if (aqui && minha) r += respiro(`Livre até ${d.hora(e.ini)}`, 50, true, 1);
      else if (fim !== null && minha && vao >= 60) r += respiro(`${emHoras(vao)} livre${vao >= 120 ? 's' : ''}`, Math.min(84, 34 + vao / 60 * 9), false, Math.floor(vao / 60));
      else if (r) r += respiro('', vao > 0 ? 14 : 8);
      fim = Math.max(fim ?? 0, minDe(e.fim, dia));
    } else if (r) r += respiro('', 6);
    const passou = !e.diaTodo && e.fim <= agora, ja = !e.diaTodo && e.ini <= agora && e.fim > agora, ontem = !e.diaTodo && e.ini.slice(0, 10) < dia, dura = e.diaTodo ? 0 : minDe(e.fim, dia) - minDe(e.ini, dia);
    const quando = e.diaTodo ? 'O dia todo' : `${ja ? 'Agora, até' : 'Até'} ${d.hora(e.fim)}`;
    const feito = ja ? Math.round((minDe(agora, dia) - minDe(e.ini, dia)) / Math.max(1, dura) * 100) / 100 : 0;
    r += `<li class="${passou ? 'passou' : ja ? 'ja' : ''}${e.importante ? ' vip' : ''}"><time>${e.diaTodo ? '' : ontem ? '00:00' : d.hora(e.ini)}</time><button class="bloco" data-faz="abrir" data-v="${x(e.id)}" style="${tons(e.agenda === 'familia' ? 'familia' : eu().cor)};--feito:${feito};min-height:${Math.round(72 + Math.min(44, Math.max(0, dura - 60) / 60 * 12))}px"><span class="simbolo">${desenhoDe(e)}</span><span class="fala"><strong>${nomeDe(e)}</strong><small>${quando}</small>${e.local ? `<small>${x(e.local)}</small>` : ''}</span>${gente(e)}</button></li>`;
  }
  if (ag >= 0 && minha && fim !== null && ag >= fim) r += respiro('Livre daqui para a frente', 50, true, 1);
  return `<ul class="lista">${r}</ul>`;
}

function porta(erro = '') {
  app.innerHTML = `<div class="porta"><h1>Abra pelo seu link</h1><p>Cada pessoa tem um link próprio. Se você acabou de instalar o app, cole o seu aqui uma vez.</p><form id="entrada"><label>Seu link<input name="link" autocomplete="off" autocapitalize="off" spellcheck="false" required></label><p class="erro" role="alert">${x(erro)}</p><button class="cheio">Entrar</button></form></div>`;
  $('#entrada').onsubmit = async (ev) => { ev.preventDefault(); const t = tokenDo(ev.target.link.value); if (!t) { $('.erro').textContent = 'Este link não parece completo. Copie ele inteiro.'; return; } await trocarPessoa(t); };
}
async function trocarPessoa(t) { await Promise.all(sumindo.filter((p) => !p.foi).map((p) => apagarJa(p))); await entrar(t); E.meses = {}; E.quem = E.tudo = null; E.fixos = guarda.ler('fixos', []); E.contagem = guarda.ler('contagem', []); sumindo = []; desenhar(); buscar(E.mes, true); }

// ---------- mudar de dia
function irPara(dia) {
  const n = d.entre(E.dia, dia); if (!n) return;
  E.dia = dia; E.mes = dia.slice(0, 7); desenhar({ tipo: 'dia', n }); buscar(E.mes);
  if (scrollY > 160) scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' });
}
function outroMes(n) { E.mes = d.mesVizinho(E.mes, n); E.dia = E.mes === hoje.slice(0, 7) ? hoje : E.mes + '-01'; desenhar({ tipo: 'dia', n: n * 30 }); buscar(E.mes); }

// o dia acompanha o dedo; soltando depois de um pedaço, ou num gesto rápido, ele troca
let toque = null, arrastou = 0;
app.addEventListener('pointerdown', (ev) => { const cal = Boolean(ev.target.closest('.calendario')); toque = ev.pointerType !== 'mouse' && ev.isPrimary && ev.target.closest('.casca') ? { x: ev.clientX, y: ev.clientY, t: ev.timeStamp, cal, el: cal ? $('.sete') : $('#b-dia'), vai: false } : null; });
app.addEventListener('pointermove', (ev) => {
  if (!toque || !ev.isPrimary) return; const dx = ev.clientX - toque.x, dy = ev.clientY - toque.y;
  if (!toque.vai) { if (Math.abs(dx) < 10 || Math.abs(dy) > Math.abs(dx) * .7) return; toque.vai = true; }
  puxar(toque.el, dx); if (!calmo.matches) empurrar($('.alto'), dx);
});
const largar = (ev, foi) => {
  if (!toque) return; const { x: x0, t, cal, el, vai } = toque, dx = ev.clientX - x0; toque = null; if (!vai) return;
  arrastou = Date.now(); if (!calmo.matches) pousar($('.alto'), dx);
  const troca = foi && (Math.abs(dx) > 70 || (Math.abs(dx) > 24 && Math.abs(dx) / Math.max(1, ev.timeStamp - t) > .3)), n = dx < 0 ? 1 : -1;
  if (!troca) { soltar(el, true); return; }
  if (cal && mesAberto()) outroMes(n); else irPara(d.soma(E.dia, cal ? n * 7 : n));   // na tira da semana, pula uma semana
  soltar(el, false);
};
app.addEventListener('pointerup', (ev) => largar(ev, true)); app.addEventListener('pointercancel', (ev) => largar({ clientX: toque?.x ?? 0, timeStamp: ev.timeStamp }, false));
document.addEventListener('keydown', (ev) => { if (folha.open || !acesso() || /INPUT|TEXTAREA|SELECT/.test(ev.target.tagName) || ev.altKey || ev.ctrlKey || ev.metaKey) return; if (ev.key === 'ArrowRight') irPara(d.soma(E.dia, 1)); if (ev.key === 'ArrowLeft') irPara(d.soma(E.dia, -1)); });

app.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-faz]'); if (!b || Date.now() - arrastou < 350) return; const v = b.dataset.v;
  switch (b.dataset.faz) {
    case 'aba': if (E.aba === v) break; E.aba = v; guarda.por('aba', v); desenhar({ tipo: 'aba', n: v === 'familia' ? 1 : -1 }); break;
    case 'vista': E.vista = E.vista === 'mes' ? 'dia' : 'mes'; if (E.mes !== E.dia.slice(0, 7)) E.mes = E.dia.slice(0, 7); desenhar({ tipo: 'vista' }); break;
    case 'mes': outroMes(+v); break;
    case 'ir': irPara(v); break;
    case 'hoje': if (E.dia !== hoje) irPara(hoje); else { E.mes = hoje.slice(0, 7); desenhar(); } break;
    case 'reler': $('#b-dia').feito = null; b.disabled = true; b.textContent = 'Lendo…'; await buscar(E.mes, true); break;
    case 'anotar': formulario(); break;
    case 'dizer': dizerFrase(); break; case 'falar': dizerFrase(true); break;
    case 'buscar': buscador(); break;
    case 'abrir': detalhe(mesDe(E.dia)?.eventos.find((e) => e.id === v)); break;
    case 'fixo': detalhe(fixados().find((e) => e.id === v)); break;
    case 'soltar': soltarFixo(fixados().find((e) => e.id === v)); break;
    case 'mais-fixos': E.todosFixos = !E.todosFixos; desenhar(); break;
    case 'contagem': { const l = contando(); if (l.length === 1) detalhe(l[0]); else if (l.length) folhaConta(l); break; }
    case 'ajustes': ajustes(); break;
    case 'criar-familia': { $('#b-dia').feito = null; b.disabled = true; b.textContent = 'Criando…'; const r = await pedir({ acao: 'familia' }); if (!r.ok) recado(dizer(r)); await reler(); break; }
  }
});
largo.addEventListener('change', () => { if (!folha.open) desenhar(); });
const acertaAbas = () => { if ($('.abas')) abas($('.abas'), E.aba); }; document.fonts?.ready.then(acertaAbas); addEventListener('resize', acertaAbas);

// ---------- folha de baixo
let limpa;
function abrirFolha(titulo, corpo) {
  const era = folha.open ? folha.offsetHeight : 0; clearTimeout(limpa);
  folha.innerHTML = `<div class="f-topo"><h2 id="folha-titulo">${x(titulo)}</h2><button class="redondo" data-fecha aria-label="Fechar">${icone('x')}</button></div><div class="f-corpo">${corpo}</div>`;
  if (!folha.open) folha.showModal(); folha.scrollTop = 0; folhaEntra(folha, era);
}
folha.addEventListener('click', (ev) => { if (ev.target === folha || ev.target.closest('[data-fecha]')) folha.close(); });
// o conteúdo desce junto com a folha e só depois é apagado; se outra já abriu, não pode apagar a nova
folha.addEventListener('close', () => { clearTimeout(limpa); limpa = setTimeout(() => { if (!folha.open) folha.innerHTML = ''; }, 650); });
async function mandar(b, texto, corpo, pronto) {
  const era = b.innerHTML; b.disabled = true; b.textContent = texto; const err = $('.erro', folha); if (err) err.textContent = '';
  const r = await pedir(corpo);
  if (r.ok) { E.tudo = null; conferiu = 0; folha.close(); recado(pronto, true); await reler(); return true; }
  b.disabled = false; b.innerHTML = era; nega(b); if (err) { err.textContent = dizer(r); err.scrollIntoView({ block: 'nearest' }); } else recado(dizer(r));
  if (['mudou', 'sumiu'].includes(r.motivo)) reler();
  return false;
}
const LEMB = [[0, 'Na hora'], [10, '10 minutos antes'], [30, '30 minutos antes'], [60, '1 hora antes'], [120, '2 horas antes'], [1440, '1 dia antes'], [-1, 'Sem lembrete']];
const nomeLemb = (n) => LEMB.find((l) => l[0] === n)?.[1] || '30 minutos antes';

function detalhe(e) {
  if (!e) return;
  const quando = e.diaTodo ? (e.ini === e.fim ? `${maiuscula(d.curto(e.ini))}, o dia todo` : `De ${d.curto(e.ini)} a ${d.curto(e.fim)}`) : `${maiuscula(d.curto(e.ini.slice(0, 10)))}, das ${d.hora(e.ini)} às ${d.hora(e.fim)}${e.fim.slice(0, 10) > e.ini.slice(0, 10) ? ' do dia seguinte' : ''}`;
  const quem = e.agenda === 'familia' ? (e.quem.length ? e.quem.map((q) => pessoa(q)?.nome).filter(Boolean).join(', ') : 'Todos') : '', nota = d.semTags(e.nota);
  const preso = fixado(e), botao = (a, on, i, n) => `<button type="button" data-a="${a}" aria-pressed="${on}">${icone(i)}${n}</button>`;
  abrirFolha(e.titulo, `<div class="resumo" style="${tons(e.agenda === 'familia' ? 'familia' : eu().cor)}"><span class="simbolo">${desenhoDe(e)}</span><p>${quando}</p></div><div class="marcas" style="${tons(e.agenda === 'familia' ? 'familia' : eu().cor)}">${acabou(e) && !e.serie ? '' : botao('fixar', preso, preso ? 'pinado' : 'pino', preso ? 'Fixado' : 'Fixar')}${e.travado ? '' : botao('importante', Boolean(e.importante), e.importante ? 'importante' : 'estrela', 'Importante')}${e.travado || !(e.contagem || podeContar(e)) ? '' : botao('contagem', Boolean(e.contagem), e.contagem ? 'contando' : 'contagem', e.contagem ? 'Contando os dias' : 'Contar os dias')}</div>${quem ? `<div class="info">${icone('pessoas')}<span>${x(quem)}</span></div>` : ''}
    ${e.local ? `<div class="info">${icone('lugar')}<a href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(e.local)}" target="_blank" rel="noopener noreferrer">${x(e.local)}</a></div>` : ''}
    ${e.serie ? `<div class="info">${icone('repete')}<span>Repete</span></div>` : ''}${e.diaTodo ? '' : `<div class="info">${icone('sino')}<span>${e.lembrete === null ? `${nomeLemb(eu().lembrete)}` : nomeLemb(e.lembrete)}</span></div>`}
    ${nota ? `<div class="info">${icone('nota')}<span>${x(nota)}</span></div>` : ''}<p class="erro" role="alert"></p>
    ${e.ini.slice(0, 10) !== E.dia && !d.noDia(e, E.dia) ? `<button class="simples" data-a="dia">${icone('dia')}Ver no dia</button>` : ''}${e.travado ? '<p class="dica">Este veio de um convite ou de outro app. Para mudar, use o Google Calendar.</p>' : `<button class="cheio" data-a="mudar">${icone('lapis')}Mudar</button><div class="acoes">
      ${E.quem.temFamilia ? `<button class="simples" data-a="mover">${icone('mandar')}${e.agenda === 'minha' ? 'Passar para a família' : 'Passar para a minha'}</button>` : ''}<button class="simples perigo" data-a="apagar">${icone('lixo')}Apagar</button></div>`}`);
  const corpo = { agenda: e.agenda, id: e.id, serie: e.serie, etag: e.etag };
  $('.f-corpo', folha).onclick = (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'mudar') formulario(e);
    if (b.dataset.a === 'dia') { folha.close(); alvo = e.id; irPara(e.ini.slice(0, 10)); }
    if (b.dataset.a === 'fixar') { folha.close(); if (preso) soltarFixo(e); else fixar(e); }
    if (b.dataset.a === 'importante') {
      const on = !e.importante, ev2 = { titulo: e.titulo, dia: e.ini.slice(0, 10), diaTodo: e.diaTodo, ate: e.fim.slice(0, 10), ini: e.diaTodo ? '' : d.hora(e.ini), fim: e.diaTodo ? '' : d.hora(e.fim), importante: on };
      const vai = (alcance) => (bt) => mandar(bt, 'Um momento…', { acao: 'mudar', ...corpo, alcance, mudou: ['importante'], evento: ev2 }, on ? (e.agenda === 'familia' ? 'Importante para todos' : 'Marcado como importante') : 'Voltou ao normal');
      if (!e.serie) vai('este')(b); else perguntar(on ? 'Marcar quais?' : 'Desmarcar quais?', `Este compromisso repete.${e.agenda === 'familia' ? ' Todos da família vão ver.' : ''}`, [['Só este dia', vai('este'), ''], ['Todos, até os que já passaram', vai('todos'), '']]);
    }
    // conta só o dia escolhido, mesmo no que repete: "faltam 12 dias" precisa de uma data só
    if (b.dataset.a === 'contagem') {
      const on = !e.contagem; mandar(b, 'Um momento…', { acao: 'mudar', ...corpo, alcance: 'este', mudou: ['contagem'], evento: { titulo: e.titulo, dia: e.ini.slice(0, 10), diaTodo: e.diaTodo, ate: e.fim.slice(0, 10), ini: e.diaTodo ? '' : d.hora(e.ini), fim: e.diaTodo ? '' : d.hora(e.fim), contagem: on } },
        on ? (e.agenda === 'familia' ? 'Contando os dias para todos' : 'Contando os dias') : 'Parou de contar').then((foi) => { if (foi && on) scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' }); });
    }
    if (b.dataset.a === 'mover') {
      const ir = (bt) => mandar(bt, 'Passando…', { acao: 'mover', ...corpo }, e.agenda === 'minha' ? 'Agora é da família' : 'Agora é só seu');
      if (!e.serie && e.agenda === 'minha') ir(b); else perguntar(e.agenda === 'minha' ? 'Passar todos para a família?' : 'Passar para a sua agenda?', e.agenda === 'minha' ? 'Este compromisso repete, e todos os dias dele vão junto.' : 'Ele sai da agenda da família, e os outros deixam de ver o que é.', [['Passar', ir, '']]);
    }
    if (b.dataset.a === 'apagar') {
      const ap = (alcance) => () => apagar({ acao: 'apagar', ...corpo, alcance, desde: e.orig || e.ini.slice(0, 10) }, e.titulo);
      perguntar(`Apagar “${e.titulo}”?`, e.agenda === 'familia' ? 'Some da agenda de todos.' : 'Some também do Google Calendar.', e.serie ? [['Só este dia', ap('este'), 'perigo'], ['Este e os próximos', ap('seguintes'), 'perigo'], ['Todos, até os que já passaram', ap('todos'), 'perigo']] : [['Apagar', ap('este'), 'perigo']]);
    }
  };
}
function perguntar(titulo, texto, opcoes) {
  abrirFolha(titulo, `<p>${x(texto)}</p><p class="erro" role="alert"></p>${opcoes.map(([n, , c], i) => `<button class="cheio ${c}" data-o="${i}">${n}</button>`).join('')}<button class="simples" data-fecha>Deixar como está</button>`);
  $('.f-corpo', folha).onclick = (ev) => { const b = ev.target.closest('[data-o]'); if (b) opcoes[+b.dataset.o][1](b); };
}

// ---------- anotar e mudar
function formulario(e, pre) {
  if (!E.quem) return recado('Espere a agenda carregar para anotar.');
  const agora = d.agoraLocal(), h = E.dia === hoje ? Math.min(22, +agora.slice(11, 13) + 1) : 14, dois = (n) => String(n).padStart(2, '0');
  const v = e ? { titulo: e.titulo, agenda: e.agenda, diaTodo: e.diaTodo, dia: e.ini.slice(0, 10), ate: e.diaTodo ? e.fim : e.ini.slice(0, 10), ini: e.diaTodo ? '14:00' : d.hora(e.ini), fim: e.diaTodo ? '15:00' : d.hora(e.fim), local: e.local, nota: d.semTags(e.nota), quem: [...e.quem], lembrete: e.lembrete, importante: Boolean(e.importante) }
    : { titulo: '', agenda: E.aba === 'familia' && E.quem.temFamilia ? 'familia' : 'minha', diaTodo: false, dia: E.dia, ate: E.dia, ini: `${dois(h)}:00`, fim: `${dois(h + 1)}:00`, local: '', nota: '', quem: [], lembrete: null, importante: false, ...pre };
  let dias = [d.semana(v.dia)], idNovo = sorteio(16);
  const chip = (ds, on, txt, st = '') => `<button type="button" ${ds} aria-pressed="${on}" style="${st}">${txt}</button>`;
  abrirFolha(e ? 'Mudar compromisso' : 'Anotar', `<form id="f" style="display:contents" novalidate>
    <label>O que é<input class="nome-ev" name="titulo" maxlength="120" value="${x(v.titulo)}" autocomplete="off" enterkeyhint="done"></label>
    ${!e && E.quem.temFamilia ? `<div class="campo">Em qual agenda<div class="chips" id="ag">${chip('data-ag="minha"', v.agenda === 'minha', 'Minha', tons(eu().cor))}${chip('data-ag="familia"', v.agenda === 'familia', 'Família', tons('familia'))}</div></div>` : ''}
    <div class="campo" id="q">Quem vai<div class="chips">${chip('data-q="todos"', !v.quem.length, 'Todos')}${E.quem.pessoas.map((p) => chip(`data-q="${p.pid}"`, v.quem.includes(p.pid), x(p.nome), tons(p.cor))).join('')}</div></div>
    <label class="liga">Dia todo<input type="checkbox" name="diaTodo" ${v.diaTodo ? 'checked' : ''}></label>
    <div class="dupla"><label id="l-dia">Dia<input type="date" name="dia" value="${v.dia}" required></label><label id="l-ate">Até<input type="date" name="ate" value="${v.ate}"></label></div>
    <div class="dupla" id="hs"><label>Começa<input type="time" name="ini" value="${v.ini}"></label><label>Termina<input type="time" name="fim" value="${v.fim}"></label></div><p class="dica" id="vira" hidden>Termina no dia seguinte.</p>
    <label class="liga"><span class="rotulo">${icone('estrela')}Importante</span><input type="checkbox" name="importante" ${v.importante ? 'checked' : ''}></label>
    <button type="button" class="simples" id="mais" aria-expanded="${Boolean(e)}">Repetir, lembrete, lugar e nota</button><div id="extra" style="display:contents" ${e ? '' : 'hidden'}>
    <label>Repete<select name="repete">${e?.serie ? '<option value="igual">Continua como está</option>' : '<option value="">Não repete</option>'}<option value="dia">Todo dia</option><option value="semana">Toda semana</option><option value="mes">Todo mês</option><option value="ano">Todo ano</option></select></label>
    <div id="rep" class="campo" hidden><div class="chips semana" id="ds">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((n, i) => `<button type="button" data-d="${i}" aria-label="${d.DIAS[i]}" aria-pressed="false">${n}</button>`).join('')}</div><label>Até quando (se tiver fim)<input type="date" name="repAte"></label></div>
    <label id="lb">Lembrete<select name="lembrete"><option value="">O de sempre (${nomeLemb(eu().lembrete).toLowerCase()})</option>${LEMB.map(([n, t]) => `<option value="${n}" ${v.lembrete === n ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label>Onde<input name="local" maxlength="200" value="${x(v.local)}" autocomplete="off"></label><label>Nota<textarea name="nota" maxlength="4000">${x(v.nota)}</textarea></label></div>
    <p class="erro" role="alert"></p><button class="cheio" id="salva">${e ? 'Salvar' : 'Anotar'}</button></form>`);
  let pronta = false;
  const f = $('#f'), tem = (id, on) => { const el = $(id, f), estava = !el.hidden; el.hidden = !on; el.style.display = on ? '' : 'none'; if (pronta && on && !estava) aparece(el); };
  const arruma = () => {
    const dt = f.diaTodo.checked, r = f.repete.value;
    tem('#q', v.agenda === 'familia' && E.quem.pessoas.length > 1); tem('#l-ate', dt); tem('#hs', !dt); tem('#lb', !dt); tem('#rep', Boolean(r && r !== 'igual')); tem('#ds', r === 'semana'); tem('#vira', !dt && f.ini.value && f.fim.value && f.fim.value <= f.ini.value);
    $$('[data-d]', f).forEach((b) => b.setAttribute('aria-pressed', dias.includes(+b.dataset.d)));
    $$('[data-q]', f).forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === 'todos' ? !v.quem.length : v.quem.includes(b.dataset.q))); $$('[data-ag]', f).forEach((b) => b.setAttribute('aria-pressed', b.dataset.ag === v.agenda));
  };
  if (pre?.repete) { f.repete.value = pre.repete.freq; f.repAte.value = pre.repete.ate; if (pre.repete.dias.length) dias = [...pre.repete.dias]; } if (pre?.repete || pre?.lembrete != null) { $('#mais', f).setAttribute('aria-expanded', 'true'); $('#extra', f).hidden = false; }
  arruma(); pronta = true; if (!e && !pre) f.titulo.focus({ preventScroll: true });
  $('#mais', f).onclick = (ev) => { ev.target.setAttribute('aria-expanded', 'true'); $('#extra', f).hidden = false; aparece($('#extra', f)); f.repete.focus(); };
  let durou = minutos(v.fim) - minutos(v.ini);
  f.addEventListener('change', (ev) => {
    // mudou o começo: o fim acompanha, com a mesma duração
    if (ev.target === f.ini && f.ini.value) { const m = (minutos(f.ini.value) + durou + 2880) % 1440; f.fim.value = `${dois(Math.floor(m / 60))}:${dois(m % 60)}`; }
    if (ev.target === f.fim) durou = minutos(f.fim.value) - minutos(f.ini.value);
    if (ev.target === f.dia && f.dia.value) { if (f.ate.value < f.dia.value) f.ate.value = f.dia.value; if (dias.length === 1) dias = [d.semana(f.dia.value)]; }
    arruma();
  });
  f.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-q],[data-ag],[data-d]'); if (!b) return; const { q, ag, d: dd } = b.dataset;
    if (ag) v.agenda = ag;
    if (q === 'todos') v.quem = []; else if (q) v.quem = v.quem.includes(q) ? v.quem.filter((p) => p !== q) : [...v.quem, q];
    if (dd) { dias = dias.includes(+dd) ? dias.filter((n) => n !== +dd) : [...dias, +dd]; if (!dias.length) dias = [d.semana(f.dia.value || E.dia)]; }
    arruma();
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault(); const er = $('.erro', f), falta = (t, c) => { er.textContent = t; c.focus(); nega(c.closest('label')); };
    if (!f.titulo.value.trim()) return falta('Escreva o que é.', f.titulo); if (!f.dia.value) return falta('Escolha o dia.', f.dia);
    if (!f.diaTodo.checked && !f.ini.value) return falta('Escolha a hora em que começa.', f.ini); if (!f.diaTodo.checked && !f.fim.value) return falta('Escolha a hora em que termina.', f.fim);
    if (f.diaTodo.checked && f.ate.value < f.dia.value) return falta('O último dia precisa ser depois do primeiro.', f.ate);
    const r = f.repete.value, n = { titulo: f.titulo.value, dia: f.dia.value, diaTodo: f.diaTodo.checked, ate: f.ate.value || f.dia.value, ini: f.ini.value, fim: f.fim.value, local: f.local.value, nota: f.nota.value, quem: v.agenda === 'familia' ? v.quem : [], lembrete: f.lembrete.value === '' ? null : +f.lembrete.value, importante: f.importante.checked, repete: r && r !== 'igual' ? { freq: r, dias, ate: f.repAte.value } : null };
    const foi = () => { E.dia = n.dia; E.mes = n.dia.slice(0, 7); };
    if (!e) { if (await mandar($('#salva'), 'Anotando…', { acao: 'criar', id: idNovo, agenda: v.agenda, evento: n }, v.agenda === 'familia' ? 'Anotado para a família' : 'Anotado')) { if (n.dia !== E.dia) irPara(n.dia); } return; }
    const era = [...e.quem].sort().join(), mudou = [];
    if (n.titulo.trim() !== v.titulo) mudou.push('titulo'); if (n.local.trim() !== v.local) mudou.push('local'); if (n.nota.trim() !== v.nota.trim()) mudou.push('nota');
    if (n.diaTodo !== v.diaTodo || n.dia !== v.dia || (n.diaTodo ? n.ate !== v.ate : n.ini !== v.ini || n.fim !== v.fim)) mudou.push('hora');
    if (e.agenda === 'familia' && [...n.quem].sort().join() !== era) mudou.push('quem'); if (n.lembrete !== v.lembrete) mudou.push('lembrete'); if (n.importante !== v.importante) mudou.push('importante'); if (n.repete) mudou.push('repete');
    if (!mudou.length) return folha.close();
    const vai = (alcance) => (b) => mandar(b, 'Salvando…', { acao: 'mudar', agenda: e.agenda, id: e.id, serie: e.serie, etag: e.etag, alcance, mudou, evento: n }, 'Salvo').then((ok) => { if (ok && alcance === 'este' && n.dia !== E.dia) irPara(n.dia); });
    if (!e.serie) return vai('este')($('#salva'));
    // o dia só muda num compromisso de cada vez; para trocar o dia da semana de todos, use Repete
    const mudouDia = n.dia !== v.dia, ops = [];
    if (!n.repete) ops.push(['Só este dia', vai('este'), '']); if (!mudouDia) ops.push(['Todos, até os que já passaram', vai('todos'), '']);
    if (!ops.length) { er.textContent = 'Mude o dia ou a repetição, um de cada vez.'; return; }
    perguntar('Mudar quais?', 'Este compromisso repete.', ops);
  };
}
const minutos = (h) => +h.slice(0, 2) * 60 + +h.slice(3, 5);

// ---------- pessoas e ajustes
const CORES = ['azul', 'verde', 'roxo', 'telha', 'rosa', 'petroleo', 'grafite'], NOME_COR = { petroleo: 'petróleo' };
const campoCor = (sel) => `<div class="campo">Cor<div class="chips cores">${CORES.map((c) => `<button type="button" data-cor="${c}" aria-label="${NOME_COR[c] || c}" aria-pressed="${c === sel}" style="${tons(c)}">${icone('certo')}</button>`).join('')}</div></div>`;
const ligaCor = (raiz) => raiz.addEventListener('click', (ev) => { const b = ev.target.closest('[data-cor]'); if (b) $$('[data-cor]', raiz).forEach((y) => y.setAttribute('aria-pressed', y === b)); });
const corDe = (raiz) => $('[data-cor][aria-pressed=true]', raiz).dataset.cor;
const linkDe = (t) => `${location.origin}${location.pathname}#eu=${t}`;
async function mandarLink(p) {
  const url = linkDe(p.token);
  try { if (navigator.share && !largo.matches) { await navigator.share({ title: 'Agenda', text: `${p.nome}, este é o seu link da agenda da família. É só seu, não passe para ninguém.`, url }); return; } await navigator.clipboard.writeText(url); recado(`Link de ${p.nome} copiado`); }
  catch (e) { if (e?.name !== 'AbortError') perguntar('Copie o link', url, []); }
}
function ajustes() {
  if (!E.quem) return recado('Espere a agenda carregar.');
  const m = eu();
  abrirFolha('Pessoas e ajustes', `<div class="campo">Aparência<div class="chips modos">${[['claro', 'Claro'], ['escuro', 'Escuro']].map(([k, n]) => `<button type="button" data-tema="${k}" aria-pressed="${tema() === k}">${icone(k)}${n}</button>`).join('')}</div></div><form id="mim" style="display:contents"><label>Seu nome<input name="nome" maxlength="16" value="${x(m.nome)}" autocomplete="off"></label>${campoCor(m.cor)}
    <label>Lembrete de sempre<select name="lembrete">${LEMB.map(([n, t]) => `<option value="${n}" ${n === m.lembrete ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <label class="liga">Receber lembretes neste aparelho<input type="checkbox" id="av" ${push.avisando() ? 'checked' : ''}></label><p class="erro" role="alert"></p><button class="cheio">Salvar</button></form>
    <h2>Quem usa</h2><div>${E.quem.pessoas.map((p) => { const t = m.dono ? 'button' : 'div'; return `<${t} class="pessoa" ${m.dono ? `type="button" data-p="${p.pid}"` : ''} style="${tons(p.cor)}"><i aria-hidden="true">${x(Array.from(p.nome)[0])}</i><b>${x(p.nome)}${p.pid === m.pid ? ' (você)' : ''}</b>${m.dono ? icone('depois') : ''}</${t}>`; }).join('')}</div>
    ${m.dono ? '<button class="cheio" id="nova">Adicionar pessoa</button>' : ''}<p class="dica">${m.dono ? 'A agenda de cada pessoa fica guardada na sua conta Google. No app os outros só aparecem como ocupados, mas abrindo o seu Google Calendar dá para ver tudo. Avise quem for usar.' : `Sua agenda fica guardada na conta Google de ${x(E.quem.nomeDono)}. No app os outros só veem quando você está ocupado, mas ${x(E.quem.nomeDono)} consegue ver tudo pelo Google Calendar.`}</p>`);
  const f = $('#mim'); ligaCor(f);
  f.onsubmit = (ev) => { ev.preventDefault(); mandar($('.cheio', f), 'Salvando…', { acao: 'editar', pid: m.pid, nome: f.nome.value, cor: corDe(f), lembrete: +f.lembrete.value }, 'Salvo'); };
  $('#av').onchange = async (ev) => { const c = ev.target; c.disabled = true; if (c.checked) { const er = await push.ligar(); if (er) { c.checked = false; $('.erro', f).textContent = er; } else { $('.erro', f).textContent = ''; recado('Lembretes ligados neste aparelho'); } } else await push.desligar(); c.disabled = false; };
  $('.f-corpo', folha).onclick = (ev) => { const t = ev.target.closest('[data-tema]'); if (t) return trocarTema(t.dataset.tema, ev); const b = ev.target.closest('[data-p],#nova'); if (b) b.id === 'nova' ? novaPessoa() : opcoesDe(pessoa(b.dataset.p)); };
}
function opcoesDe(p) {
  abrirFolha(p.nome, `<p>O link é pessoal: quem abrir entra como ${x(p.nome)}.</p><button class="cheio" data-l>${icone('link')}Mandar link</button>${p.dono ? '' : '<div class="acoes"><button class="simples" data-t>Trocar link</button><button class="simples perigo" data-r>Tirar da agenda</button></div>'}`);
  $('.f-corpo', folha).onclick = (ev) => {
    if (ev.target.closest('[data-l]')) mandarLink(p);
    if (ev.target.closest('[data-t]')) perguntar(`Trocar o link de ${p.nome}?`, 'O link antigo para de funcionar na hora. Depois você manda o novo.', [['Trocar', (b) => mandar(b, 'Trocando…', { acao: 'novo-link', pid: p.pid, tokenNovo: sorteio(16) }, 'Link trocado'), '']]);
    if (ev.target.closest('[data-r]')) perguntar(`Tirar ${p.nome}?`, 'O link para de funcionar. Os compromissos continuam guardados no seu Google Calendar.', [['Tirar', (b) => mandar(b, 'Tirando…', { acao: 'tirar', pid: p.pid }, `${p.nome} saiu da agenda`), 'perigo']]);
  };
}
function novaPessoa() {
  const usadas = E.quem.pessoas.map((p) => p.cor), pid = sorteio(4), token = sorteio(16);
  abrirFolha('Adicionar pessoa', `<form id="np" style="display:contents"><label>Nome<input name="nome" maxlength="16" autocomplete="off"></label>${campoCor(CORES.find((c) => !usadas.includes(c)) || 'azul')}<p class="dica">Será criada uma agenda para essa pessoa na sua conta Google.</p><p class="erro" role="alert"></p><button class="cheio">Adicionar</button></form>`);
  const f = $('#np'); ligaCor(f); f.nome.focus();
  f.onsubmit = async (ev) => { ev.preventDefault(); const nome = f.nome.value.trim(); if (!nome) { $('.erro', f).textContent = 'Escreva o nome.'; f.nome.focus(); nega(f.nome.closest('label')); return; } if (await mandar($('.cheio', f), 'Adicionando…', { acao: 'pessoa', pid, tokenNovo: token, nome, cor: corDe(f) }, `${nome} entrou na agenda`)) { perguntar(`Mandar o link para ${nome}?`, 'O link é pessoal: quem abrir entra como essa pessoa.', [['Mandar link', () => mandarLink({ nome, token }), '']]); } };
}

// ---------- claro e escuro
const tema = () => guarda.ler('tema', 'claro') === 'escuro' ? 'escuro' : 'claro';
function porTema() { const r = document.documentElement; if (tema() === 'escuro') r.dataset.tema = 'escuro'; else delete r.dataset.tema; const cor = modoEscuro(tema() === 'escuro', $('.alto')); if (cor) $('meta[name=theme-color]').content = cor; }
function trocarTema(qual, ev) {
  if (qual === tema()) return; guarda.por('tema', qual);
  const muda = () => { porTema(); $$('.modos [data-tema]', folha).forEach((b) => b.setAttribute('aria-pressed', b.dataset.tema === qual)); };
  if (!document.startViewTransition || calmo.matches) return muda();
  const r = ev.target.closest('button').getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top + r.height / 2, raio = Math.hypot(Math.max(x0, innerWidth - x0), Math.max(y0, innerHeight - y0));
  document.startViewTransition(muda).ready.then(() => document.documentElement.animate({ clipPath: [`circle(0 at ${x0}px ${y0}px)`, `circle(${raio}px at ${x0}px ${y0}px)`] }, { duration: 1100, easing: 'cubic-bezier(.65, 0, .35, 1)', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}

// ---------- anotar com uma frase
const IDEIAS = ['Vôlei sexta das 18h às 20h', 'Prova de física dia 12 às 7h30', 'Ensaio toda terça 19h30'];
const listaDias = (l) => { const n = l.map((i) => d.DIAS[i].split('-')[0]); return n.length > 1 ? `${n.slice(0, -1).join(', ')} e ${n.at(-1)}` : n[0]; };
const quandoDe = (r) => r.diaTodo ? (r.ate > r.dia ? `De ${d.curto(r.dia)} a ${d.curto(r.ate)}` : `${maiuscula(d.curto(r.dia))}, o dia todo`) : `${maiuscula(d.curto(r.dia))}, das ${r.ini} às ${r.fim}`;
const repeteDe = (r) => !r ? '' : `Repete ${{ dia: 'todo dia', semana: `toda semana: ${listaDias(r.dias)}`, mes: 'todo mês', ano: 'todo ano' }[r.freq]}${r.ate ? `, até ${+r.ate.slice(8)} de ${d.nomeMes(r.ate)}` : ''}`;
function dizerFrase(falando = false) {
  if (!E.quem) return recado('Espere a agenda carregar para anotar.');
  let agenda = E.aba === 'familia' && E.quem.temFamilia ? 'familia' : 'minha', idNovo = sorteio(16), antes = '', importante = false;
  abrirFolha('Anotar com uma frase', `<form id="fr" style="display:contents" novalidate><label><span class="so-leitor">Escreva o compromisso</span><textarea class="nome-ev cresce" name="frase" rows="1" maxlength="200" placeholder="O quê, o dia e a hora" autocomplete="off" enterkeyhint="done"></textarea>${podeOuvir ? `<button type="button" class="ouvir" data-ouvir aria-pressed="false" aria-label="Falar">${icone('microfone')}</button>` : ''}</label>
    <div class="previa" aria-live="polite"></div><div class="chips" id="ag">${E.quem.temFamilia ? [['minha', 'Minha', eu().cor], ['familia', 'Família', 'familia']].map(([k, n, c]) => `<button type="button" data-ag="${k}" aria-pressed="${agenda === k}" style="${tons(c)}">${n}</button>`).join('') : ''}<button type="button" class="estrela" data-imp aria-pressed="false" style="${tons(agenda === 'familia' ? 'familia' : eu().cor)}">${icone('estrela')}Importante</button></div>
    <p class="erro" role="alert"></p><button class="cheio" id="salva">Anotar</button><button type="button" class="simples" id="ajusta">${icone('lapis')}Ajustar os detalhes</button></form>`);
  const f = $('#fr'), pre = $('.previa', f), ler = () => { const a = d.agoraLocal(); return entender(f.frase.value, { hoje, agora: a.slice(11), base: E.dia }); };
  const evento = (r) => ({ titulo: r.titulo, dia: r.dia, ate: r.ate, diaTodo: r.diaTodo, ini: r.ini, fim: r.fim, local: '', nota: '', quem: [], lembrete: r.lembrete, repete: r.repete, importante });
  const ver = () => {
    const vazio = !f.frase.value.trim(), r = ler(), html = vazio ? `<div class="ideias">${IDEIAS.map((t) => `<button type="button" data-ideia="${t}">${t}</button>`).join('')}</div>`
      : `<div class="bloco ${importante ? 'vip' : ''}" style="${tons(agenda === 'familia' ? 'familia' : eu().cor)}"><span class="simbolo">${desenhoDe({ titulo: r.titulo, agenda })}</span><span class="fala"><strong>${nomeDe({ importante }, x(r.titulo || 'Falta dizer o que é'))}</strong><small>${quandoDe(r)}</small>${r.repete ? `<small>${repeteDe(r.repete)}</small>` : ''}${r.lembrete === null ? '' : `<small>Lembrete: ${nomeLemb(r.lembrete).toLowerCase()}</small>`}</span></div>`;
    if (html === antes) return; const novo = antes.includes('ideias') !== vazio || !antes; antes = html;
    const era = $('.simbolo', pre)?.innerHTML, quando = $('small', pre)?.textContent; pre.innerHTML = html; $('#salva', f).hidden = $('#ajusta', f).hidden = vazio;
    // só se mexe o que mudou de verdade enquanto você escreve
    if (novo) { if (!vazio) anima($('.bloco', pre), [{ transform: 'translateY(14px) scale(.97)', opacity: 0 }, { transform: 'none', opacity: 1 }], 620); return; }
    if ($('.simbolo', pre) && $('.simbolo', pre).innerHTML !== era) anima($('.simbolo svg', pre), [{ transform: 'scale(.5) rotate(-30deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 620);
    if ($('small', pre) && $('small', pre).textContent !== quando) anima($('small', pre), [{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 480);
  };
  // a fala entra no mesmo campo: dá para conferir e corrigir antes de anotar
  let escuta = null; const mic = $('[data-ouvir]', f), dica = f.frase.placeholder;
  const calar = () => { escuta = null; mic.setAttribute('aria-pressed', 'false'); mic.setAttribute('aria-label', 'Falar'); f.frase.placeholder = dica; };
  const largar = () => { if (escuta) { escuta.larga(); calar(); } };
  const escutar = () => {
    if (escuta) return escuta.para();
    const tinha = f.frase.value; let veio = false; f.frase.blur(); f.frase.value = ''; f.frase.placeholder = 'Estou ouvindo…'; $('.erro', f).textContent = ''; ver();
    mic.setAttribute('aria-pressed', 'true'); mic.setAttribute('aria-label', 'Parar de ouvir');
    escuta = ouvir({
      chega(t, acabou) { const r = falado(t); if (!r.texto) return; veio = true; f.frase.value = r.texto.slice(0, 200); if (acabou && r.familia) $('[data-ag=familia]', f)?.click(); ver(); },
      fim(erro) { calar(); if (!veio) { f.frase.value = tinha; ver(); } $('.erro', f).textContent = erro; },
    });
  };
  if (mic) { mic.onclick = (ev) => { ev.preventDefault(); escutar(); }; folha.addEventListener('close', largar, { once: true }); }
  ver(); if (falando && mic) escutar(); else f.frase.focus({ preventScroll: true }); f.frase.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.isComposing) { ev.preventDefault(); f.requestSubmit(); } }); f.frase.addEventListener('input', () => { largar(); $('.erro', f).textContent = ''; ver(); });
  f.addEventListener('click', (ev) => {
    const i = ev.target.closest('[data-ideia]'), a = ev.target.closest('[data-ag]'); if (i) { largar(); f.frase.value = i.dataset.ideia; ver(); f.frase.focus(); }
    if (a) { agenda = a.dataset.ag; $$('[data-ag]', f).forEach((b) => b.setAttribute('aria-pressed', b === a)); $('[data-imp]', f).style.cssText = tons(agenda === 'familia' ? 'familia' : eu().cor); ver(); }
    const im = ev.target.closest('[data-imp]'); if (im) { importante = !importante; im.setAttribute('aria-pressed', importante); im.innerHTML = `${icone(importante ? 'importante' : 'estrela')}Importante`; anima($('svg', im), [{ transform: 'scale(.4) rotate(-72deg)' }, { transform: 'none' }], 700); ver(); }
    if (ev.target.closest('#ajusta')) { largar(); const r = ler(); formulario(null, { ...evento(r), agenda, ini: r.ini || '14:00', fim: r.fim || '15:00' }); }
  });
  f.onsubmit = async (ev) => {
    ev.preventDefault(); largar(); const r = ler(); if ($('#salva', f).disabled) return; if (!r.titulo) { $('.erro', f).textContent = 'Escreva também o que é.'; f.frase.focus(); nega(f.frase.closest('label')); return; }
    if (await mandar($('#salva', f), 'Anotando…', { acao: 'criar', id: idNovo, agenda, evento: evento(r) }, agenda === 'familia' ? 'Anotado para a família' : 'Anotado') && r.dia !== E.dia) irPara(r.dia);
  };
}

// ---------- apagar com volta: some da tela na hora, mas só vai para o servidor depois de 7 s
let sumindo = guarda.ler('apagar', []).map((corpo) => ({ corpo, titulo: '' }));
const some = (e) => sumindo.some(({ corpo: c }) => c.agenda === e.agenda && (c.alcance === 'este' ? c.id === e.id : c.serie === e.serie && (c.alcance === 'todos' || (e.orig || e.ini.slice(0, 10)) >= c.desde)));
// fica anotado no aparelho: se o app fechar no meio, o pedido vai na próxima vez que abrir
const anotarSumindo = () => guarda.por('apagar', sumindo.filter((p) => !p.foi).map((p) => p.corpo));
function apagar(corpo, titulo) {
  sumindo.filter((p) => !p.foi && !p.indo).forEach((p) => apagarJa(p));
  const p = { corpo, titulo }; sumindo.push(p); anotarSumindo(); folha.close(); desenhar(); p.espera = setTimeout(() => apagarJa(p), 7000);
  recado('Apagado', true, ['Desfazer', () => { if (p.indo) return; clearTimeout(p.espera); sumindo = sumindo.filter((q) => q !== p); anotarSumindo(); desenhar(); recado('Continua na agenda', true); }]); p.faz = recadoFaz;
}
async function apagarJa(p, fechando) {
  if (p.indo) return; p.indo = true; clearTimeout(p.espera); if (p.faz && recadoFaz === p.faz) calar();
  const r = await pedir(p.corpo, fechando);
  if (r.ok) { p.foi = true; anotarSumindo(); E.tudo = null; conferiu = 0; for (const m of Object.values(E.meses)) m.eventos = m.eventos.filter((e) => !some(e)); guardarMeses(); return; }
  sumindo = sumindo.filter((q) => q !== p); anotarSumindo(); if (!folha.open) desenhar(); recado(`Não apagou${p.titulo ? ` “${p.titulo}”` : ''}. ${dizer(r)}`); if (r.motivo !== 'sem-internet') reler();
}
document.addEventListener('visibilitychange', () => { if (document.hidden) sumindo.filter((p) => !p.foi).forEach((p) => apagarJa(p, true)); }); addEventListener('pagehide', () => sumindo.filter((p) => !p.foi).forEach((p) => apagarJa(p, true)));

// ---------- contagem regressiva: fica no Google, junto do compromisso. No céu aparece a mais próxima
const podeContar = (e) => { const n = d.entre(hoje, e.ini.slice(0, 10)); return n >= 1 && n <= 365; };
const contando = () => !eu() ? [] : E.contagem.filter((e) => !some(e) && !acabou(e) && e.ini.slice(0, 10) >= hoje && (E.aba === 'familia' ? e.agenda === 'familia' : d.meus([e], eu().pid).length)).sort((a, b) => a.ini.localeCompare(b.ini));
const falta = (e) => { const n = d.entre(hoje, e.ini.slice(0, 10)); return n > 1 ? `Faltam ${n} dias` : n ? 'Falta 1 dia' : 'É hoje'; };
function mostrarConta(abriu, tipo) {
  const l = contando(), el = $('#conta'), tinha = el.firstChild, era = tinha?.dataset.k, k = l.length ? l[0].agenda + l[0].id : '';
  $('.alto').classList.toggle('com-conta', Boolean(k));
  por(el, k ? `<button class="conta" data-faz="contagem" data-k="${x(k)}"><i>${icone('contando')}</i><span class="fala"><strong>${falta(l[0])}</strong><small>${x(l[0].titulo)}</small></span>${l.length > 1 ? `<b aria-label="e mais ${l.length - 1}">+${l.length - 1}</b>` : ''}</button>` : '');
  if (!k || era === k) return; const b = el.firstChild;
  anima(b, [{ transform: 'translateY(16px) scale(.96)', opacity: 0 }, { transform: 'none', opacity: 1 }], 820, { espera: abriu ? 620 : tipo === 'aba' ? 160 : 420 });
  anima($('i svg', b), [{ transform: 'rotate(-180deg)' }, { transform: 'none' }], 1300, { espera: abriu ? 1100 : 900 });
}
function folhaConta(l) {
  abrirFolha('Contagem regressiva', `<div class="achados">${l.map((e, i) => `<button class="bloco" data-conta="${i}" style="${tons(e.agenda === 'familia' ? 'familia' : eu().cor)}"><span class="simbolo">${desenhoDe(e)}</span><span class="fala"><strong>${nomeDe(e)}</strong><small>${falta(e)}, ${d.curto(e.ini.slice(0, 10))}</small></span></button>`).join('')}</div>`);
  $('.f-corpo', folha).onclick = (ev) => { const b = ev.target.closest('[data-conta]'); if (b) detalhe(l[+b.dataset.conta]); };
}
// ---------- fixados: ficam só neste aparelho. O que repete mostra sempre o próximo
const chave = (e) => e.serie || e.id, acabou = (e) => (e.diaTodo ? e.fim + 'T24' : e.fim) <= d.agoraLocal(), fixado = (e) => E.fixos.some((f) => f.k === chave(e)), MEIA = 1800000;
let conferiu = 0; const abriuEm = Date.now();
const lidos = () => [...Object.entries(E.meses).map(([mes, m]) => { const g = d.grade(mes); return { ...m, de: g.de, ate: g.ate }; }), ...(E.tudo ? [E.tudo] : [])].sort((a, b) => b.t - a.t);
// procura do lido por último para o mais antigo; o que uma leitura mais nova já não mostra não vale mais
function achar(f, ls = lidos()) {
  const l = new Map(), pode = (e, i) => !ls.slice(0, i).some((n) => e.ini.slice(0, 10) >= n.de && e.ini.slice(0, 10) < n.ate && !(e.agenda === 'familia' && n.faltou?.includes('familia')));
  [...ls, { eventos: [f.e] }].forEach((s, i) => s.eventos.forEach((e) => { if (chave(e) === f.k && !l.has(e.id) && !some(e) && pode(e, i)) l.set(e.id, e); }));
  return [...l.values()].filter((e) => !acabou(e)).sort((a, b) => a.ini.localeCompare(b.ini))[0];
}
function fixados() { if (!E.fixos.length || !eu()) return []; const ls = lidos(); return E.fixos.map((f) => { const e = achar(f, ls); if (e) f.e = e; return e; }).filter(Boolean).sort((a, b) => a.ini.localeCompare(b.ini)); }
const quandoFixo = (e) => { const dia = e.ini.slice(0, 10), n = d.entre(hoje, dia), h = e.diaTodo ? '' : `, ${d.hora(e.ini)}`; return n < 0 || (!e.diaTodo && e.ini <= d.agoraLocal()) ? `Agora, até ${e.diaTodo ? d.curto(e.fim) : d.hora(e.fim)}` : n < 2 ? `${n ? 'Amanhã' : 'Hoje'}${h}` : n < 7 ? `${maiuscula(d.DIAS[d.semana(dia)].split('-')[0])}, dia ${+dia.slice(8)}${h}` : `Em ${n} dias, ${+dia.slice(8)} de ${d.nomeMes(dia).slice(0, 3)}.${h}`; };
function telaFixos() {
  const l = fixados().filter((e) => E.aba === 'familia' ? e.agenda === 'familia' : d.meus([e], eu().pid).length), ve = E.todosFixos ? l : l.slice(0, 3);
  return ve.map((e) => `<div class="fixo ${e.importante ? 'vip' : ''}" data-k="${x(chave(e))}" style="${tons(e.agenda === 'familia' ? 'familia' : eu().cor)}"><button class="bloco" data-faz="fixo" data-v="${x(e.id)}"><span class="simbolo">${desenhoDe(e)}</span><span class="fala"><strong>${nomeDe(e)}</strong><small>${quandoFixo(e)}</small></span></button><button class="solta" data-faz="soltar" data-v="${x(e.id)}" aria-label="Desafixar ${x(e.titulo)}">${icone('pinado')}</button></div>`).join('') + (l.length > 3 ? `<button class="texto" data-k="mais" data-faz="mais-fixos">${E.todosFixos ? 'Ver menos' : `Ver mais ${l.length - 3}`}</button>` : '');
}
const porFixos = (l) => { E.fixos = l; guarda.por('fixos', l); desenhar(); };
function fixar(e) { porFixos([...E.fixos.filter((f) => f.k !== chave(e)), { k: chave(e), e }]); scrollTo({ top: 0, behavior: calmo.matches ? 'auto' : 'smooth' }); recado('Fixado neste aparelho', true); }
function soltarFixo(e) { if (!e) return; const era = E.fixos; porFixos(era.filter((f) => f.k !== chave(e))); recado('Desafixado', true, ['Desfazer', () => porFixos(era)]); }
// fixado de outro mês pode ter mudado ou sido apagado por alguém: confere de vez em quando
async function conferirFixos() {
  if (!E.fixos.length || !eu() || Date.now() - conferiu < MEIA) return; const novo = lidos().filter((m) => m.t >= abriuEm && Date.now() - m.t < MEIA);   // a cópia guardada de antes não conta
  if (E.fixos.every((f) => { const e = achar(f); return e && novo.some((m) => m.eventos.some((y) => y.id === e.id)); })) return;
  conferiu = Date.now(); const r = await lerTudo(); if (!r.ok) return; E.fixos = E.fixos.filter((f) => achar(f)); fixados(); guarda.por('fixos', E.fixos); if (!folha.open) desenhar();
}
async function lerTudo() { const de = d.soma(hoje, -120), ate = d.soma(hoje, 370), r = await pedir({ acao: 'ver', busca: true, de, ate }); if (r.ok) E.tudo = { t: Date.now(), de, ate, eventos: r.eventos, faltou: r.faltou }; return r; }

// ---------- busca: 4 meses para trás e 1 ano para a frente
let alvo = '';
function mostrarAlvo() { const b = alvo && $$('#b-dia .bloco').find((y) => y.dataset.v === alvo); if (!b) return; alvo = ''; if (!calmo.matches) b.classList.add('novo'); setTimeout(() => b.scrollIntoView({ block: 'center', behavior: calmo.matches ? 'auto' : 'smooth' }), 500); }
const marcar = (t, ps) => { const s = plano(t), on = Array(t.length).fill(false); for (const p of ps) for (let i = s.indexOf(p); i >= 0; i = s.indexOf(p, i + 1)) on.fill(true, i, i + p.length); let r = '', a = false; for (let i = 0; i < t.length; i++) { if (on[i] !== a) { r += on[i] ? '<mark>' : '</mark>'; a = on[i]; } r += x(t[i]); } return r + (a ? '</mark>' : ''); };
function buscador() {
  if (!E.quem) return recado('Espere a agenda carregar para buscar.');
  abrirFolha('Buscar', '<label><span class="so-leitor">O que você procura</span><input class="nome-ev" id="oque" type="search" maxlength="60" placeholder="Prova, ensaio, dentista…" autocomplete="off" enterkeyhint="search"></label><div class="achados" aria-live="polite"></div>');
  const campo = $('#oque'), lugar = $('.achados', folha); let antes = null, falta = '';
  const tudo = () => { const m = new Map(); for (const e of [...Object.values(E.meses).flatMap((q) => q.eventos), ...(E.tudo?.eventos || [])]) m.set(e.agenda + e.id, e); return (E.tudo ? E.tudo.eventos : [...m.values()]).filter((e) => !some(e)); };
  const ver = () => {
    if (!lugar.isConnected) return; const ps = plano(campo.value.normalize('NFC')).split(/\s+/).filter(Boolean), agora = d.agoraLocal(); let html = '';
    if (ps.length) {
      const bate = tudo().filter((e) => { const s = plano(`${e.titulo} ${e.local} ${d.semTags(e.nota)}`); return ps.every((p) => s.includes(p)); }), foi = (e) => (e.diaTodo ? e.fim + 'T24' : e.fim) <= agora;
      // do que repete, só o próximo; se já acabou, só o último
      const series = new Map(); for (const e of bate.sort((a, b) => a.ini.localeCompare(b.ini))) { const k = e.serie || e.agenda + e.id, v = series.get(k); if (!v || foi(v)) series.set(k, e); }
      const l = [...series.values()], vem = l.filter((e) => !foi(e)).sort((a, b) => a.ini.localeCompare(b.ini)), idos = l.filter(foi).sort((a, b) => b.ini.localeCompare(a.ini)), falt = (e) => { const n = d.entre(hoje, e.ini.slice(0, 10)); return n === 0 ? 'hoje' : n === 1 ? 'amanhã' : n > 1 ? `em ${n} dias` : ''; };
      const um = (e) => { const f = foi(e) ? '' : falt(e); return `<button class="bloco ${e.importante ? 'vip' : ''}" data-achado="${x(e.id)}" data-ag="${e.agenda}" style="${tons(e.agenda === 'familia' ? 'familia' : eu().cor)}"><span class="simbolo">${desenhoDe(e)}</span><span class="fala"><strong>${nomeDe(e, marcar(e.titulo, ps))}</strong><small>${maiuscula(d.curto(e.ini.slice(0, 10)))}${e.ini.slice(0, 4) !== hoje.slice(0, 4) ? ` de ${e.ini.slice(0, 4)}` : ''}${e.diaTodo ? '' : `, ${d.hora(e.ini)}`}${f ? ` (${f})` : ''}</small>${e.serie ? '<small>Repete</small>' : ''}${e.local ? `<small>${marcar(e.local, ps)}</small>` : ''}</span></button>`; };
      html = `${vem.slice(0, 30).map(um).join('')}${idos.length ? `<h3>Já passou</h3>${idos.slice(0, 15).map(um).join('')}` : ''}` || (E.tudo || falta ? `<p>Nada com “${x(campo.value.trim())}”.</p>` : '');
    }
    if (falta) html += `<p class="dica">${x(falta)}</p>`; else if (!E.tudo && ps.length) html += '<p class="dica">Procurando nos outros meses…</p>';
    if (html === antes) return; const tinha = new Set($$('[data-achado]', lugar).map((b) => b.dataset.achado)); antes = html; lugar.innerHTML = html;
    $$('[data-achado]', lugar).filter((b) => !tinha.has(b.dataset.achado)).slice(0, 10).forEach((b, i) => anima(b, [{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], 560, { espera: i * 50 }));
  };
  campo.focus({ preventScroll: true }); campo.addEventListener('input', ver);
  lugar.onclick = (ev) => {
    const b = ev.target.closest('[data-achado]'), e = b && tudo().find((y) => y.id === b.dataset.achado && y.agenda === b.dataset.ag); if (!e) return;
    const aba = e.agenda === 'minha' || (E.aba === 'minha' && d.meus([e], eu().pid).length) ? 'minha' : 'familia', dia = e.ini.slice(0, 10); if (aba !== E.aba) { E.aba = aba; guarda.por('aba', aba); }
    alvo = e.id; folha.close(); if (dia === E.dia) desenhar({ tipo: 'aba', n: 1 }); else irPara(dia);
  };
  if (!E.tudo || Date.now() - E.tudo.t > 300000) lerTudo().then((r) => { if (r.ok) falta = r.faltou.includes('familia') ? 'Não deu para ler a agenda da família.' : ''; else falta = r.motivo === 'sem-internet' ? 'Sem internet: a busca só olhou os meses já lidos.' : 'Não deu para ler tudo: a busca só olhou os meses já lidos.'; ver(); });
}

// ---------- o botão Anotar encolhe ao rolar, ou quando cobriria algum texto
let vaiEncolher = 0;
function encolher() {
  if (vaiEncolher) return; vaiEncolher = requestAnimationFrame(() => {
    vaiEncolher = 0; const f = $('.fixos'); if (!f || folha.open) return; const r = f.getBoundingClientRect(), z = { x: r.right - 140, y: r.bottom - 62 };
    const cobre = () => $$('#b-dia .fala strong, #b-dia .fala small, #b-dia .respiro span, #b-dia .faixas span').some((el) => { const g = document.createRange(); g.selectNodeContents(el); return [...g.getClientRects()].some((q) => q.right > z.x && q.left < r.right && q.bottom > z.y && q.top < r.bottom); });
    f.classList.toggle('so', scrollY > 8 || Boolean($('#recado.ve.acao')) || cobre());
  });
}
addEventListener('scroll', encolher, { passive: true }); addEventListener('resize', encolher); folha.addEventListener('close', () => setTimeout(encolher, 700));

// ---------- abertura
porTema();
async function comecar() {
  const t = tokenDo(location.hash), dia = location.hash.match(/#dia=(\d{4}-\d{2}-\d{2})$/)?.[1];
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  if (dia) { E.dia = dia; E.mes = dia.slice(0, 7); E.vista = 'dia'; }
  const antigo = acesso();
  if (t && antigo && t !== antigo && !demo) { desenhar(); perguntar('Trocar de pessoa neste aparelho?', 'Ele já está ligado a outro link. Se continuar, passa a abrir como a pessoa do link novo.', [['Trocar', async () => { folha.close(); await trocarPessoa(t); }, '']]); }
  else if (t && !demo) await entrar(t);
  desenhar(); if (!acesso()) return;
  sumindo.filter((p) => !p.foi).forEach((p) => apagarJa(p));   // ficou de apagar da última vez
  await buscar(E.mes, true); push.conferir(); conferirFixos();
}
const acordar = () => { if (document.hidden || !acesso()) return; const h = d.agoraLocal().slice(0, 10); if (h !== hoje) { if (E.dia === hoje) { E.dia = h; E.mes = h.slice(0, 7); } hoje = h; } if (!folha.open) desenhar(); buscar(E.mes).then(conferirFixos); };
document.addEventListener('visibilitychange', acordar); window.addEventListener('online', () => buscar(E.mes, true)); window.addEventListener('hashchange', comecar); setInterval(acordar, 60000);
comecar();
