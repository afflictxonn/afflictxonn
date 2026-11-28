// Gera os SVGs do perfil em assets/. Sem dependências: só Node 20+.
//   node scripts/gerar.mjs           -> usa a API do GitHub (precisa de GH_TOKEN)
//   node scripts/gerar.mjs --demo    -> usa números de exemplo, para testar o visual
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { cenaPrincipal, cenaPlacar, cenaLinguagens } from './cenas.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const cfg = JSON.parse(await readFile(join(raiz, 'config.json'), 'utf8'));
const demo = process.argv.includes('--demo');

async function graphql(query, variables) {
  const token = process.env.GH_TOKEN;
  if (!token) throw new Error('Defina GH_TOKEN (ou rode com --demo).');
  const r = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'perfil-svg' },
    body: JSON.stringify({ query, variables }),
  });
  const json = await r.json();
  if (!r.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json, null, 2));
  return json.data;
}

async function buscarDados(login) {
  let estrelas = 0;
  let repos = 0;
  const bytes = new Map();
  let after = null;
  do {
    const { user } = await graphql(`query($login:String!,$after:String){user(login:$login){
      repositories(first:100,after:$after,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC){
        totalCount pageInfo{hasNextPage endCursor}
        nodes{stargazerCount languages(first:20,orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}
      }}}`, { login, after });
    const pag = user.repositories;
    repos = pag.totalCount;
    for (const repo of pag.nodes) {
      estrelas += repo.stargazerCount;
      for (const { size, node } of repo.languages.edges) bytes.set(node.name, (bytes.get(node.name) ?? 0) + size);
    }
    after = pag.pageInfo.hasNextPage ? pag.pageInfo.endCursor : null;
  } while (after);

  const { user } = await graphql(`query($login:String!){user(login:$login){
    pullRequests{totalCount} issues{totalCount} contributionsCollection{contributionYears}}}`, { login });

  // Commits de todos os anos (a API só devolve um ano por consulta).
  let commits = 0;
  for (const ano of user.contributionsCollection.contributionYears) {
    const d = await graphql(`query($login:String!,$de:DateTime!,$ate:DateTime!){user(login:$login){
      contributionsCollection(from:$de,to:$ate){totalCommitContributions}}}`,
    { login, de: `${ano}-01-01T00:00:00Z`, ate: `${ano}-12-31T23:59:59Z` });
    commits += d.user.contributionsCollection.totalCommitContributions;
  }

  return {
    commits, estrelas, repos,
    prs: user.pullRequests.totalCount,
    issues: user.issues.totalCount,
    bytes,
  };
}

function porcentagens(bytes) {
  const ignorar = new Set((cfg.linguagens?.ignorar ?? []).map((l) => l.toLowerCase()));
  const lista = [...bytes].filter(([nome]) => !ignorar.has(nome.toLowerCase()));
  const total = lista.reduce((s, [, b]) => s + b, 0) || 1;
  return lista
    .map(([nome, b]) => ({ nome, pct: (b / total) * 100 }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, cfg.linguagens?.maximo ?? 6);
}

const dados = demo
  ? {
      commits: 342, estrelas: 18, prs: 27, issues: 9, repos: 14,
      bytes: new Map([['TypeScript', 520], ['Python', 260], ['Java', 140], ['JavaScript', 50], ['Shell', 20], ['C', 10]]),
    }
  : await buscarDados(cfg.usuario);

const linguagens = porcentagens(dados.bytes);
await mkdir(join(raiz, 'assets'), { recursive: true });

for (const [sufixo, tema] of Object.entries(cfg.temas)) {
  const t = { ...tema, escuro: sufixo === 'escuro' };
  await writeFile(join(raiz, 'assets', `dino-${sufixo}.svg`), cenaPrincipal(cfg, t));
  await writeFile(join(raiz, 'assets', `placar-${sufixo}.svg`), cenaPlacar(dados, t));
  await writeFile(join(raiz, 'assets', `linguagens-${sufixo}.svg`), cenaLinguagens(linguagens, t));
}
// Coloca ?v=<hash do conteúdo> nos links do README: quando o desenho muda, o link muda e
// o cache do GitHub/navegador não mostra a imagem antiga.
const caminhoReadme = join(raiz, 'README.md');
let readme = await readFile(caminhoReadme, 'utf8');
readme = await (async () => {
  let saida = readme;
  for (const m of readme.matchAll(/assets\/([\w-]+\.svg)(\?v=\w+)?/g)) {
    const conteudo = await readFile(join(raiz, 'assets', m[1]));
    const v = createHash('sha1').update(conteudo).digest('hex').slice(0, 8);
    saida = saida.replace(m[0], `assets/${m[1]}?v=${v}`);
  }
  return saida;
})();
await writeFile(caminhoReadme, readme);

console.log(`SVGs gerados em assets/ ${demo ? '(modo demo)' : `para @${cfg.usuario}`}`);
