// Os movimentos das telas. Tudo lento e macio, sempre na direção em que o tempo anda.
// Quem pede menos movimento no aparelho vê só uma troca suave.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const quieto = matchMedia('(prefers-reduced-motion: reduce)'), largo = matchMedia('(min-width: 900px)');
const CALMA = 'cubic-bezier(.22, .8, .3, 1)', VAI = 'cubic-bezier(.65, 0, .35, 1)', FOLHA = 'cubic-bezier(.32, .72, 0, 1)';
const GRADE = 56;   // altura de uma linha do mês

export function anima(el, quadros, ms, { espera = 0, curva = CALMA, ...mais } = {}) {
  if (!el) return null;
  if (quieto.matches) { if (quadros[0].opacity === undefined && quadros.at(-1).opacity === undefined) return null; quadros = quadros.map((q) => q.opacity === undefined ? {} : { opacity: q.opacity }); ms = 200; espera = 0; }
  return el.animate(quadros, { duration: ms, delay: espera, easing: curva, fill: 'backwards', ...mais });
}
const vem = (x = 0, y = 0, s = 1) => [{ transform: `translate(${x}px, ${y}px) scale(${s})`, opacity: 0 }, { transform: 'none', opacity: 1 }];
// cópia do que estava na tela, que sai enquanto o novo entra
function sair(g, alvo, x, y = 0, ms = 380) {
  if (!g) return; alvo.after(g);
  const a = anima(g, [{ transform: `translate(${x}px, ${y}px)`, opacity: 0 }], ms, { fill: 'both' }), fim = () => g.remove();
  if (a) a.onfinish = fim; setTimeout(fim, ms + 300);
}
function copia(el) {
  const g = el.cloneNode(true); g.removeAttribute('id'); g.removeAttribute('aria-label'); g.setAttribute('aria-hidden', 'true'); g.inert = true; g.classList.add('fantasma');
  Object.assign(g.style, { top: el.offsetTop + 'px', left: el.offsetLeft + 'px', width: el.offsetWidth + 'px' }); return g;
}
const chaveCal = (c) => $('.sete button', c)?.dataset.v + (c.querySelector('.pilulas') ? 's' : 'm');
const itens = () => new Map($$('#b-dia .lista > li').filter((l) => $('.bloco', l)).map((l) => [$('.bloco', l).dataset.v, l]));

// antes de redesenhar: guarda onde cada coisa está
export function foto(tipo) {
  const cal = $('#cal'), dia = $('#b-dia'), tit = $('#titulo'); if (!cal?.firstChild) return null;
  $$('.fantasma').forEach((g) => g.remove());
  const f = { cal: chaveCal(cal), marca: $('.marca', cal)?.getBoundingClientRect(), era: $('[aria-current=true]', cal)?.dataset.v, frase: $('.frase', tit)?.textContent, topo: dia.offsetTop, tira: $('.pilulas', cal)?.getBoundingClientRect().top, linha: $('[aria-current=true]', cal)?.getBoundingClientRect().top, pontos: new Map($$('.sete button', cal).map((b) => [b.dataset.v, $$('.pontos i', b).length])) };
  if (tipo === 'muda') f.itens = new Map([...itens()].map(([k, li]) => [k, { li, r: li.getBoundingClientRect() }]));
  else { f.gDia = copia(dia); if (tipo !== 'chega') { f.gCal = copia(cal); f.gTit = copia(tit); } }
  return f;
}

// o que se mexe dentro de cada compromisso quando ele entra
function miolo(li, espera) {
  const s = $('.simbolo', li); if (s) anima(s, [{ transform: 'scale(.7) rotate(-25deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 800, { espera: espera + 160 });
  $$('.gente i', li).forEach((g, i) => anima(g, vem(10, 0, .8), 560, { espera: espera + 260 + i * 80 }));
  $$('.respiro em i', li.parentNode).length && $$('em i', li).forEach((p, i) => anima(p, vem(0, -8, .6), 480, { espera: espera + 120 + i * 90 }));
  if (li.classList.contains('ja')) anima($('.bloco', li), [{ transform: 'scaleX(0)' }, {}], 1800, { espera: espera + 320, pseudoElement: '::before' });
}
function entraDia(x, y, espera = 0) {
  const dia = $('#b-dia'); let i = 0; const passo = () => espera + Math.min(i++, 9) * 70;
  for (const el of dia.children) {
    if (el.classList.contains('lista')) for (const li of el.children) { const t = passo(); anima(li, vem(x, y), 760, { espera: t }); miolo(li, t); }
    else {
      const t = passo(); anima(el, vem(x, y), 760, { espera: t });
      // as faixas da família se desenham da manhã para a noite
      $$('.barras', el).forEach((b, k) => anima(b, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], 1300, { espera: t + 200 + k * 130, curva: VAI }));
      $$('.nome i', el).forEach((b, k) => anima(b, vem(0, 0, .6), 600, { espera: t + 120 + k * 130 }));
    }
  }
}
const entraTitulo = (x, y, espera = 0) => [...$('#titulo').children].forEach((el, i) => anima(el, vem(x, y), 760, { espera: espera + i * 90 }));
const entraCal = (x, y, espera = 0) => $$('#cal .sete > *').forEach((b, i) => anima(b, vem(x, y), 640, { espera: espera + (i % 7) * 40 + Math.floor(i / 7) * 45 }));

const tom = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
// a marca do dia escolhido escorrega de um dia para o outro
function levaMarca(f) {
  const cal = $('#cal'), m = $('.marca', cal); if (!m || !f.marca || quieto.matches) return; const r = m.getBoundingClientRect(), x = f.marca.left - r.left, y = f.marca.top - r.top; if (!x && !y) return;
  const o = { duration: 620, easing: VAI, fill: 'backwards' }, b = m.closest('button'), velho = $(`.sete button[data-v="${f.era}"]`, cal);
  m.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], o);
  // a letra só clareia quando a marca chega
  $$('b, small', b).forEach((t) => { const cor = tom(b.matches('.festa') && t.tagName === 'B' ? '--rosa-f' : '--tinta'), sobre = tom('--sobre'); t.animate([{ color: cor }, { color: cor, offset: .5 }, { color: sobre, offset: .85 }, { color: sobre }], { duration: 620 }); });
  if (velho) $$('b, small', velho).forEach((t) => t.animate([{ color: tom('--sobre') }, { color: tom('--sobre'), offset: .15 }, { offset: .5 }, {}], { duration: 620 }));
}

// depois de redesenhar: leva cada coisa de onde estava para onde ficou
export function mover(f, tipo, n = 0) {
  const cal = $('#cal'), dia = $('#b-dia'), tit = $('#titulo'), x = 46 * Math.sign(n);
  if (tipo === 'surge' || !f) {
    anima($('#topo'), vem(0, -14), 900); entraTitulo(0, 22, 60); anima($('.mes-topo', cal), vem(0, 16), 800, { espera: 180 }); entraCal(0, 20, 220); entraDia(0, 28, 340);
    anima($('.fixos'), vem(0, 60, .9), 1000, { espera: 700 }); return;
  }
  if (tipo === 'chega') { sair(f.gDia, dia, 0, 0, 300); entraDia(0, 26); fraseNova(f, tit); pontosNovos(f, cal); return; }
  if (tipo === 'muda') { muda(f, dia); fraseNova(f, tit); pontosNovos(f, cal); if (f.cal === chaveCal(cal)) levaMarca(f); return; }
  if (tipo === 'aba') { sair(f.gDia, dia, -x); entraDia(x, 0, 90); fraseNova(f, tit); $$('.pontos i', cal).forEach((p, i) => anima(p, vem(0, 5, .5), 520, { espera: i * 30 })); return; }
  if (tipo === 'vista') {
    // o mês se abre a partir da semana, e se recolhe para ela
    anima($('.nome-mes svg', cal), [{ transform: `rotate(${$('.pilulas', cal) ? 180 : 0}deg)` }, {}], 600, { curva: VAI });
    anima(dia, [{ transform: `translateY(${f.topo - dia.offsetTop}px)` }, { transform: 'none' }], 820);
    $('.mes-topo', f.gCal)?.remove(); f.gCal.style.top = parseFloat(f.gCal.style.top) + 48 + 'px';
    const abre = !$('.pilulas', cal), b = $$('.sete button', cal);
    // a semana de agora chega primeiro; as outras se afastam dela, uma de cada vez
    if (abre) { const atual = Math.floor(b.findIndex((c) => c.matches('[aria-current=true]')) / 7); sair(f.gCal, cal, 0, atual * GRADE * .3, 240); b.forEach((c, i) => { const l = Math.floor(i / 7); anima(c, vem(0, l === atual ? -atual * GRADE * .3 : (atual - l) * 14), 760, { espera: Math.abs(l - atual) * 75 }); }); $$('.sete > span', cal).forEach((s) => anima(s, [{ opacity: 0 }, { opacity: 1 }], 600)); }
    else { sair(f.gCal, cal, 0, -30, 260); const y = Math.max(0, f.linha - b[0].getBoundingClientRect().top); b.forEach((c, i) => anima(c, vem(0, y * .35), 760, { espera: 60 + i * 22 })); }
    return;
  }
  // outro dia, outra semana ou outro mês
  sair(f.gDia, dia, -x); entraDia(x, 0, 110); sair(f.gTit, tit, -x * .7, 0, 320); entraTitulo(x * .7, 0, 90);
  if (f.cal === chaveCal(cal)) levaMarca(f); else { sair(f.gCal, cal, -x); anima($('.mes-topo', cal), [{ opacity: 0 }, { opacity: 1 }], 500); entraCal(x, 0, 60); }
}
function fraseNova(f, tit) { const fr = $('.frase', tit); if (fr && fr.textContent !== f.frase) anima(fr, vem(0, 10), 700, { espera: 120 }); }
function pontosNovos(f, cal) { $$('.sete button', cal).forEach((b) => { const p = $$('.pontos i', b); if (p.length > (f.pontos.get(b.dataset.v) ?? 0)) anima(p.at(-1), vem(0, -10, .4), 800, { espera: 250 }); }); }

// mesmo dia com mudança: os outros abrem espaço, o novo entra e o apagado sai
function muda(f, dia) {
  const novo = itens(), chaves = (m) => [...m.keys()].join(); if (chaves(novo) === chaves(f.itens)) return;
  const corpo = dia.parentNode.getBoundingClientRect();
  for (const [k, li] of novo) {
    const v = f.itens.get(k), r = li.getBoundingClientRect();
    if (v) { if (Math.abs(v.r.top - r.top) > 1) anima(li, [{ transform: `translateY(${v.r.top - r.top}px)` }, { transform: 'none' }], 760, { curva: VAI }); }
    else { anima(li, vem(0, 18, .95), 820, { espera: 320 }); miolo(li, 320); if (!quieto.matches) $('.bloco', li).classList.add('novo'); }
  }
  $$('.respiro, .vazio', dia).forEach((li) => anima(li, [{ opacity: 0 }, { opacity: 1 }], 700, { espera: 380 }));
  for (const [k, { li, r }] of f.itens) if (!novo.has(k)) {
    const g = document.createElement('ul'); g.className = 'lista fantasma'; g.setAttribute('aria-hidden', 'true'); g.inert = true; g.append(li); Object.assign(g.style, { top: r.top - corpo.top + 'px', left: r.left - corpo.left + 'px', width: r.width + 'px' }); dia.after(g);
    const a = anima(g, [{ transform: 'scale(.92)', opacity: 0 }], 520, { fill: 'both' }), fim = () => g.remove(); if (a) a.onfinish = fim; setTimeout(fim, 900);
  }
}

// fixados: o novo desce do céu, o solto se desfaz e o resto da tela acompanha
export const fotoFixos = () => { const cal = $('#cal'); return cal?.firstChild ? { topo: cal.getBoundingClientRect().top, l: new Map($$('#b-fix > *').map((el) => [el.dataset.k, { el, r: el.getBoundingClientRect() }])) } : null; };
export function moverFixos(f, tipo) {
  const l = $$('#b-fix > *'), cal = $('#cal'); if (tipo === 'surge' || !f) { l.forEach((el, i) => anima(el, vem(0, 18), 760, { espera: 140 + i * 80 })); return; }
  const y = f.topo - cal.getBoundingClientRect().top, corpo = cal.parentNode.getBoundingClientRect(), tem = new Set(l.map((el) => el.dataset.k));
  if (Math.abs(y) > 1) for (const el of [cal, $('#b-dia')]) anima(el, [{ transform: `translateY(${y}px)` }, { transform: 'none' }], 760, { curva: VAI });
  l.forEach((el, i) => { const v = f.l.get(el.dataset.k), r = el.getBoundingClientRect(); if (!v) { anima(el, vem(0, -22, .94), 820, { espera: 340 + i * 60 }); anima($('.solta svg', el), [{ transform: 'translate(8px, -14px) rotate(28deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], 620, { espera: 820 }); } else if (Math.abs(v.r.top - r.top) + Math.abs(v.r.left - r.left) > 1) anima(el, [{ transform: `translate(${v.r.left - r.left}px, ${v.r.top - r.top}px)` }, { transform: 'none' }], 760, { curva: VAI }); });
  for (const [k, { el, r }] of f.l) if (!tem.has(k)) { const g = el.isConnected ? el.cloneNode(true) : el; g.classList.add('fantasma'); g.setAttribute('aria-hidden', 'true'); g.inert = true; Object.assign(g.style, { top: r.top - corpo.top + 'px', left: r.left - corpo.left + 'px', width: r.width + 'px' }); cal.after(g); const a = anima(g, [{ transform: 'translateY(-14px) scale(.94)', opacity: 0 }], 460, { fill: 'both' }), fim = () => g.remove(); if (a) a.onfinish = fim; setTimeout(fim, 800); }
}

// a pastilha branca corre entre Minha e Família
export function abas(nav, qual) {
  $$('button', nav).forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === qual)); const b = $('[aria-pressed=true]', nav), on = $('.abas-on', nav), l = b.offsetLeft - on.offsetLeft;
  on.style.clipPath = `inset(0 ${Math.max(0, on.offsetWidth - l - b.offsetWidth)}px 0 ${Math.max(0, l)}px round 20px)`;
}

// folha de baixo: sobe, e o que tem dentro chega em seguida
const dentro = (r) => [...r.children].flatMap((el) => el.hidden || el.style.display === 'none' ? [] : el.style.display === 'contents' ? dentro(el) : [el]);
export function folhaEntra(folha, era) {
  dentro($('.f-corpo', folha)).forEach((el, i) => anima(el, vem(0, era ? 14 : 26), 640, { espera: (era ? 40 : 170) + Math.min(i, 8) * 55 }));
  anima($('.f-topo h2', folha), vem(0, 12), 600, { espera: era ? 0 : 120 });
  const s = $('.resumo .simbolo', folha); if (s) anima(s, [{ transform: 'scale(.7) rotate(-25deg)' }, { transform: 'none' }], 900, { espera: 340 });
  const cresce = folha.offsetHeight - era; if (era && cresce > 0 && !largo.matches) anima(folha, [{ transform: `translateY(${cresce}px)` }, { transform: 'none' }], 560, { curva: FOLHA });
}
export const aparece = (el) => dentro(el).concat(el.style.display === 'contents' ? [] : el).forEach((e, i) => anima(e, vem(0, 12), 560, { espera: i * 55 }));
export const nega = (el) => { if (!quieto.matches) el?.animate([0, -5, 5, -3, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 480, easing: 'ease-out' }); };

// o dedo puxa o dia
export function puxar(el, dx) { if (!el || quieto.matches) return; el.style.transform = `translateX(${(dx * .55).toFixed(1)}px)`; el.style.opacity = Math.max(.35, 1 - Math.abs(dx) / 420).toFixed(2); }
export function soltar(el, volta) { if (!el) return; const { transform, opacity } = el.style; el.style.transform = el.style.opacity = ''; if (volta && transform) anima(el, [{ transform, opacity }, { transform: 'none', opacity: 1 }], 620); }
