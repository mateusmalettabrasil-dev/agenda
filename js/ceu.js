// O céu no topo do app: a cor acompanha a hora do dia, com sol, lua (na fase certa) e uma serra no horizonte.
// Só desenho e cor; nenhuma informação depende dele.
const R = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), H = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// hora, alto do céu, perto do horizonte, serra
const TONS = [[0, '#1d2b48', '#40557e', '#2b3d5f'], [4.8, '#27365a', '#565b88', '#3d4a70'], [5.6, '#8fa9d6', '#f6cdb6', '#8d92ad'], [7.5, '#a5cdee', '#fbe9d3', '#8fb5b3'], [11, '#93c8ef', '#def1f6', '#83b7a8'], [15.5, '#98c8ea', '#eaf2ea', '#86b5a2'], [17.4, '#a9c1e2', '#fbdcae', '#9aa79c'], [18.5, '#abaedb', '#f9bd9f', '#93829c'], [19.2, '#3a4377', '#9a6d92', '#51507c'], [20.6, '#263357', '#535d8b', '#38456c'], [24, '#1d2b48', '#40557e', '#2b3d5f']].map(([h, ...c]) => [h, ...c.map(R)]);
// no modo escuro o mesmo céu fica mais fundo, e a letra é sempre clara
let escuro = false; const FUNDO = R('#0f191f');
export function cores(h, e = escuro) { const c = coresDia(h); if (!e) return c; const t = .64 - .3 * noiteEm(c); return { alto: mix(c.alto, FUNDO, t), baixo: mix(c.baixo, FUNDO, t), serra: mix(c.serra, FUNDO, t) }; }
function coresDia(h) {
  h = ((h % 24) + 24) % 24; let i = TONS.findIndex((t) => t[0] > h); if (i < 1) i = TONS.length - 1;
  const a = TONS[i - 1], b = TONS[i], t = (h - a[0]) / (b[0] - a[0]); return { alto: mix(a[1], b[1], t), baixo: mix(a[2], b[2], t), serra: mix(a[3], b[3], t) };
}
const luz = (c) => { const [r, g, b] = c.map((v) => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export const contraste = (a, b) => { const x = luz(a), y = luz(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export const ESCURA = R('#1f2d33'), CLARA = R('#ffffff');
// a letra fica clara ou escura conforme o céu atrás dela (o texto fica na metade de cima)
export function letra(h, e = escuro) { const c = cores(h, e), meio = mix(c.alto, c.baixo, .5), pior = (l) => Math.min(contraste(l, c.alto), contraste(l, meio)); return pior(CLARA) > pior(ESCURA) ? CLARA : ESCURA; }

// na virada entre claro e escuro nenhuma cor de letra fica boa: o céu passa por ali, mas não para
export const assentar = (h) => h > 4.8 && h < 5.6 ? (h < 5.2 ? 4.8 : 5.6) : h > 18.5 && h < 19.2 ? (h < 18.85 ? 18.5 : 19.2) : h;
const NASCE = 5.4, POE = 18.6;
const arco = (h, de, dura) => { const t = ((h - de + 24) % 24) / dura; return t > 1 ? null : { x: 54 + 38 * t, y: Math.sin(Math.PI * t) }; };
export function faseLua(dia) { const c = 29.530588853, i = (((Date.parse(dia + 'T12:00:00Z') - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) % c + c) % c; return i / c; }
// vista do hemisfério sul: a crescente ilumina a esquerda
function contorno(f, r) { const k = Math.cos(2 * Math.PI * f), cresce = f < .5; return `M0 ${-r}A${r} ${r} 0 0 ${cresce ? 0 : 1} 0 ${r}A${(Math.abs(k) * r).toFixed(2)} ${r} 0 0 ${(k > 0) === cresce ? 1 : 0} 0 ${-r}Z`; }

// longe do título, que fica à esquerda, entre 26% e 64% da altura
const ESTRELAS = [[9, 23, 1.5], [26, 24, 2], [44, 23, 1.5], [14, 68, 2], [34, 70, 1.5], [49, 67, 1.5], [68, 30, 1.5], [70, 62, 2], [80, 24, 1.5], [86, 50, 2], [94, 66, 1.5], [90, 32, 1.5], [76, 46, 1.5]];
// serras feitas de ondas que se repetem a cada 1200, para andarem sem emenda
const onda = (base, partes, fundo) => { let p = ''; for (let x = 0; x <= 2400; x += 20) p += `${x ? 'L' : 'M'}${x} ${(base + partes.reduce((s, [a, k, f]) => s + a * Math.sin(2 * Math.PI * k * x / 1200 + f), 0)).toFixed(1)}`; return `${p}V${fundo}H0Z`; };
const SERRAS = [['s1', .35, onda(43, [[12, 3, .4], [7, 5, 2.1], [4, 2, 4]], 112)], ['s2', .65, onda(72, [[9, 3, 2.6], [5, 4, .5]], 112)], ['s3', 1, onda(100, [[5, 2, 5.4], [2.5, 3, 1]], 120)]];
const nuvemSvg = (n) => `<svg class="nuvem n${n}" viewBox="0 0 120 44"><g fill="#fff"><rect x="6" y="22" width="108" height="20" rx="10"/><circle cx="42" cy="22" r="17"/><circle cx="68" cy="17" r="16"/><circle cx="90" cy="26" r="12"/></g></svg>`;
export const htmlCeu = `<div class="ceu" aria-hidden="true"><div class="longe"><div class="estrelas">${ESTRELAS.map(([x, y, r], i) => `<i style="left:${x}%;top:${y}%;width:${r * 2}px;height:${r * 2}px;animation-delay:${(-i * 1.7).toFixed(1)}s;animation-duration:${5 + i % 4 * 1.3}s"></i>`).join('')}<b class="cadente"></b></div><div class="astro sol"></div><svg class="astro lua" viewBox="-20 -20 40 40"><circle class="halo" r="17" fill="#fff" opacity=".16"/><path fill="#fdf6e3"/></svg><div class="nuvens">${[1, 2, 3].map(nuvemSvg).join('')}</div><div class="aves">${[1, 2, 3].map((n) => `<svg class="a${n}" viewBox="0 0 20 10"><path d="M1 6Q6 0 10 6 14 0 19 6"/></svg>`).join('')}</div></div>
  <svg class="serra" viewBox="0 0 1200 120" preserveAspectRatio="xMidYMax slice">${SERRAS.map(([c, , p]) => `<path class="${c}" d="${p}"/>`).join('')}</svg></div>`;

// as serras andam junto com os dias: a da frente mais, a do fundo menos
let onde = 0, passeio = 0;
function porSerra(raiz, p) { SERRAS.forEach(([c, v]) => raiz.querySelector('.' + c).setAttribute('transform', `translate(${(-(((p * v) % 1200) + 1200) % 1200).toFixed(1)})`)); }
export function andar(raiz, n, seco) {
  if (!n || seco) return; const vez = ++passeio, de = onde, dist = Math.sign(n) * (110 + 30 * Math.min(9, Math.abs(n))), t0 = performance.now(), ms = 1900;
  const passo = (t) => { if (vez !== passeio) return; const k = Math.max(0, Math.min(1, (t - t0) / ms)); onde = de + dist * (1 - (1 - k) ** 3); porSerra(raiz, onde); if (k < 1) requestAnimationFrame(passo); };
  requestAnimationFrame(passo);
}
export const empurrar = (raiz, dx) => porSerra(raiz, onde - dx * .35);
export const pousar = (raiz, dx) => { onde -= dx * .35; };

const noiteEm = (c) => Math.max(0, Math.min(1, (contraste(c.alto, CLARA) - 4) / 5));
export const nuvemEm = (h, e = escuro) => .5 * (1 - .87 * noiteEm(coresDia(h))) * (e ? .3 : 1);   // quanto a nuvem clareia o céu atrás do texto
let atual = null, giro = 0;
function pintar(raiz, h) {
  const c = cores(h), s = raiz.style, sol = arco(h, NASCE, POE - NASCE), lua = arco(h, POE, 24 - POE + NASCE), noite = noiteEm(coresDia(h));
  s.setProperty('--alto', H(c.alto)); s.setProperty('--baixo', H(c.baixo)); s.setProperty('--s1', H(mix(c.baixo, c.serra, .5))); s.setProperty('--s2', H(c.serra));
  const l = letra(h); s.setProperty('--letra', H(l)); s.setProperty('--vidro', l === CLARA ? '#ffffff2b' : '#ffffff70');
  const por = (el, p) => { el.style.opacity = p ? 1 : 0; if (p) el.style.transform = `translate(calc(${p.x.toFixed(2)}cqw - 50%), calc(var(--sobe) * ${(-(p.y * 128) + 10).toFixed(1)}px))`; };
  por(raiz.querySelector('.sol'), sol); por(raiz.querySelector('.lua'), lua); raiz.querySelector('.estrelas').style.opacity = noite; raiz.querySelector('.nuvens').style.opacity = nuvemEm(h) * 2; raiz.querySelector('.aves').style.opacity = noite > .05 ? 0 : 1;
  return c;
}
export function modoEscuro(v, raiz) { escuro = v; return raiz && atual !== null ? H(pintar(raiz, atual).alto) : ''; }
// Leva o céu até a hora h, passando pelas horas do meio, sempre para a frente no tempo.
export function irCeu(raiz, h, dia, seco, fim) {
  h = assentar(h); raiz.querySelector('.lua path').setAttribute('d', contorno(faseLua(dia), 15));
  const abre = atual === null; if (abre) { atual = h >= 19 ? 16.5 : h < 5.6 ? h - 5 : 5.6; porSerra(raiz, onde); }
  if (!abre) atual = ((atual % 24) + 24) % 24;
  const alvo = h < atual - .3 ? h + 24 : h;
  const vez = ++giro, de = atual, dist = alvo - de, ms = seco ? 0 : Math.min(abre ? 3200 : 3400, 1100 + Math.abs(dist) * 150), t0 = performance.now(), acaba = () => { if (vez !== giro) return; giro++; atual = h; const c = pintar(raiz, h); fim?.(H(c.alto)); };
  if (!ms || Math.abs(dist) < .3) return acaba();
  pintar(raiz, de);
  const passo = (t) => { if (vez !== giro) return; const k = Math.max(0, Math.min(1, (t - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; atual = de + dist * e; if (k >= 1) return acaba(); pintar(raiz, atual); requestAnimationFrame(passo); };
  requestAnimationFrame(passo); setTimeout(acaba, ms + 200);   // com a janela escondida não há quadros: chega ao fim do mesmo jeito
}
