// Monta os três painéis SVG. Só CSS dentro do SVG: o GitHub não roda JavaScript em imagens.
import {
  pixels, texto, textoCentralizado, larguraTexto, escaparXml, aleatorio, moldura,
  DINO_CORPO, DINO_OLHO, DINO_PERNAS_A, DINO_PERNAS_B, CACTOS, NUVEM, LUA, ICONES,
} from './pixel.mjs';

const L = 840; // largura de todos os painéis (cabe no README sem escala estranha)

function svg(w, h, titulo, corpo, css) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" role="img" aria-label="${escaparXml(titulo)}">
<title>${escaparXml(titulo)}</title>
<style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>
${corpo}
</svg>
`;
}

// ---------------------------------------------------------------------------
// 1) Cena principal: dino correndo e pulando cactos com as tecnologias.

export function cenaPrincipal(cfg, tema) {
  const H = 280;
  const CHAO = 222;
  const S = 3; // tamanho do pixel do dino e dos cactos
  const DX = 70; // posição do dino
  const dinoW = DINO_CORPO[0].length * S;
  const dinoH = (DINO_CORPO.length + DINO_PERNAS_A.length) * S;
  const xd = DX + dinoW / 2;

  const ESP = 260; // distância entre cactos
  const VEL = 200; // px/s
  const PERIODO = ESP / VEL; // um pulo por cacto

  const techs = cfg.tecnologias?.length ? cfg.tecnologias : ['CODE'];
  // A trilha precisa repetir um número inteiro de ciclos de tecnologias e ser maior que a tela.
  const minimo = Math.ceil((L + ESP) / ESP);
  const n = techs.length * Math.ceil(minimo / techs.length);
  const LOOP = n * ESP;
  const DUR = LOOP / VEL;

  let cactos = '';
  let rotulos = '';
  for (let i = -2; i <= n + Math.ceil(L / ESP) + 1; i++) {
    const k = ((i % techs.length) + techs.length) % techs.length;
    const sprite = CACTOS[k % CACTOS.length];
    const cx = xd + ESP / 2 + i * ESP;
    const w = sprite[0].length * S;
    const h = sprite.length * S;
    cactos += pixels(sprite, Math.round(cx - w / 2), CHAO - h + 2, S);
    rotulos += textoCentralizado(techs[k], Math.round(cx), CHAO + 22, 2);
  }

  const rnd = aleatorio(364);
  let pedras = '';
  for (let p = 0; p < LOOP; p += 14 + Math.floor(rnd() * 30)) {
    const y = CHAO + 6 + Math.floor(rnd() * 3) * 3;
    const w = [3, 3, 6, 9][Math.floor(rnd() * 4)];
    for (const desl of [-LOOP, 0, LOOP]) pedras += `M${p + desl} ${y}h${w}v3h${-w}z`;
  }

  const NUV_LOOP = 1120;
  const nuvens = [[140, 104, 3], [520, 136, 2], [880, 96, 3]]
    .flatMap(([x, y, s]) => [0, NUV_LOOP].map((d) => pixels(NUVEM, x + d, y, s)))
    .join('');

  let ceu = '';
  if (tema.escuro) {
    const r = aleatorio(42);
    let estrelas = ['', '', ''];
    for (let i = 0; i < 36; i++) {
      const x = Math.floor(r() * (L - 40)) + 20;
      const y = Math.floor(r() * 150) + 14;
      estrelas[i % 3] += `M${x} ${y}h3v3h-3z`;
    }
    ceu = estrelas.map((d, i) => `<path class="estrela e${i}" fill="${tema.tinta}" d="${d}"/>`).join('')
      + `<path fill="${tema.tinta}" d="${pixels(LUA, 760, 30, 4)}"/>`;
  }

  const css = `
.trilha{animation:trilha ${DUR}s linear infinite}
@keyframes trilha{from{transform:translateX(0)}to{transform:translateX(-${LOOP}px)}}
.nuvens{animation:nuvens ${NUV_LOOP / 28}s linear infinite}
@keyframes nuvens{from{transform:translateX(0)}to{transform:translateX(-${NUV_LOOP}px)}}
.pulo{animation:pulo ${PERIODO}s infinite}
@keyframes pulo{
  0%,26%{transform:translateY(0);animation-timing-function:cubic-bezier(.2,.7,.4,1)}
  50%{transform:translateY(-86px);animation-timing-function:cubic-bezier(.6,0,.8,.3)}
  74%,100%{transform:translateY(0)}
}
.pa,.pb{animation:passo .2s linear infinite}
.pb{animation-delay:-.1s}
@keyframes passo{0%,49.9%{opacity:1}50%,100%{opacity:0}}
.palpebra{animation:pisca 4s linear infinite}
@keyframes pisca{0%,94%{opacity:0}95%,98%{opacity:1}99%,100%{opacity:0}}
.estrela{animation:brilho 3s steps(1) infinite}
.e1{animation-delay:-1s}.e2{animation-delay:-2s}
@keyframes brilho{0%{opacity:1}66%{opacity:.25}}
`;

  const tinta = tema.tinta;
  const corpo = `${moldura(L, H, tema)}
${ceu}
<g class="nuvens"><path fill="${tinta}" fill-opacity=".35" d="${nuvens}"/></g>
<path fill="${tinta}" d="${textoCentralizado(cfg.nome, L / 2, 26, 4)}"/>
<path fill="${tinta}" fill-opacity=".6" d="${textoCentralizado(cfg.subtitulo ?? '', L / 2, 62, 2)}"/>
<rect x="3" y="${CHAO}" width="${L - 6}" height="2" fill="${tinta}"/>
<g class="trilha">
  <path fill="${tinta}" fill-opacity=".55" d="${pedras}"/>
  <path fill="${tinta}" d="${cactos}"/>
  <path fill="${tinta}" fill-opacity=".7" d="${rotulos}"/>
</g>
<g transform="translate(${DX} ${CHAO - dinoH + 2})">
  <g class="pulo">
    <path fill="${tinta}" d="${pixels(DINO_CORPO, 0, 0, S)}"/>
    <path fill="${tinta}" fill-opacity=".45" d="${pixels(DINO_CORPO, 0, 0, S, (ch) => ch === '+')}"/>
    <rect class="palpebra" x="${DINO_OLHO.col * S}" y="${DINO_OLHO.lin * S}" width="${S}" height="${S}" fill="${tinta}"/>
    <path class="pa" fill="${tinta}" d="${pixels(DINO_PERNAS_A, 0, DINO_CORPO.length * S, S)}"/>
    <path class="pb" fill="${tinta}" d="${pixels(DINO_PERNAS_B, 0, DINO_CORPO.length * S, S)}"/>
  </g>
</g>`;

  return svg(L, H, `${cfg.nome} - ${cfg.subtitulo ?? ''}`, corpo, css);
}

// ---------------------------------------------------------------------------
// 2) Placar: números estilo fliperama que piscam como ao bater um recorde.

export function cenaPlacar(dados, tema) {
  const H = 190;
  const itens = [
    ['commits', 'COMMITS', dados.commits],
    ['estrelas', 'ESTRELAS', dados.estrelas],
    ['prs', 'PRS', dados.prs],
    ['issues', 'ISSUES', dados.issues],
    ['repos', 'REPOS', dados.repos],
  ];
  const colW = (L - 64) / itens.length;
  const tinta = tema.tinta;

  let colunas = '';
  itens.forEach(([icone, rotulo, valor], i) => {
    const cx = Math.round(32 + colW * i + colW / 2);
    const ic = ICONES[icone];
    const numero = String(valor).padStart(5, '0');
    colunas += `
<path fill="${tinta}" fill-opacity=".8" d="${pixels(ic, cx - (ic[0].length * 3) / 2, 62 + (9 - ic.length) * 1.5, 3)}"/>
<path class="num" style="animation-delay:${(i * 0.3).toFixed(1)}s" fill="${tinta}" d="${textoCentralizado(numero, cx, 104, 4)}"/>
<path fill="${tinta}" fill-opacity=".6" d="${textoCentralizado(rotulo, cx, 148, 2)}"/>`;
    if (i > 0) {
      const x = Math.round(32 + colW * i);
      let tracos = '';
      for (let y = 62; y < 162; y += 9) tracos += `M${x} ${y}h3v4h-3z`;
      colunas += `<path fill="${tinta}" fill-opacity=".2" d="${tracos}"/>`;
    }
  });

  const css = `
.num{animation:recorde 7s linear infinite}
@keyframes recorde{0%,80%{opacity:1}81%,83%{opacity:0}84%,86%{opacity:1}87%,89%{opacity:0}90%,100%{opacity:1}}
.cursor{animation:cursor 1s steps(1) infinite}
@keyframes cursor{50%{opacity:0}}
`;
  const titulo = 'PLACAR';
  const corpo = `${moldura(L, H, tema)}
<path fill="${tinta}" fill-opacity=".6" d="${texto(titulo, 32, 26, 2)}"/>
<rect class="cursor" x="${32 + larguraTexto(titulo, 2) + 6}" y="26" width="10" height="14" fill="${tinta}" fill-opacity=".6"/>
${colunas}`;

  return svg(L, H, `Placar: ${itens.map(([, r, v]) => `${v} ${r.toLowerCase()}`).join(', ')}`, corpo, css);
}

// ---------------------------------------------------------------------------
// 3) Linguagens: barras de blocos que "carregam" como uma barra de energia.

export function cenaLinguagens(linguagens, tema) {
  const LINHA = 32;
  const TOPO = 70;
  const H = TOPO + Math.max(linguagens.length, 1) * LINHA + 24;
  const BLOCOS = 46;
  const X0 = 210;
  const tinta = tema.tinta;
  const maior = Math.max(...linguagens.map((l) => l.pct), 1);

  let linhas = '';
  linguagens.forEach((lang, i) => {
    const y = TOPO + i * LINHA;
    const nome = lang.nome.length > 13 ? `${lang.nome.slice(0, 12)}.` : lang.nome;
    const pct = `${lang.pct.toFixed(1)}%`;
    const cheios = Math.max(1, Math.round((lang.pct / maior) * BLOCOS));
    let vazios = '';
    let blocos = '';
    for (let b = 0; b < BLOCOS; b++) {
      const x = X0 + b * 10;
      if (b < cheios) {
        blocos += `<rect class="b" style="animation-delay:${(0.2 + i * 0.15 + b * 0.025).toFixed(3)}s" x="${x}" y="${y}" width="8" height="14"/>`;
      } else {
        vazios += `M${x} ${y}h8v14h-8z`;
      }
    }
    linhas += `
<path fill="${tinta}" d="${texto(nome, 32, y, 2)}"/>
<path fill="${tinta}" fill-opacity=".12" d="${vazios}"/>
<g fill="${tinta}">${blocos}</g>
<path fill="${tinta}" fill-opacity=".6" d="${texto(pct, L - 32 - larguraTexto(pct, 2), y, 2)}"/>`;
  });

  const css = `
.b{animation:liga .01s linear backwards}
@keyframes liga{from,to{opacity:0}}
.cursor{animation:cursor 1s steps(1) infinite}
@keyframes cursor{50%{opacity:0}}
`;
  const titulo = 'LINGUAGENS';
  const corpo = `${moldura(L, H, tema)}
<path fill="${tinta}" fill-opacity=".6" d="${texto(titulo, 32, 26, 2)}"/>
<rect class="cursor" x="${32 + larguraTexto(titulo, 2) + 6}" y="26" width="10" height="14" fill="${tinta}" fill-opacity=".6"/>
${linhas}`;

  return svg(L, H, `Linguagens: ${linguagens.map((l) => `${l.nome} ${l.pct.toFixed(1)}%`).join(', ')}`, corpo, css);
}
