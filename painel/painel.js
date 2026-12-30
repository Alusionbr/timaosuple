// Abre o painel: entrada, menu, troca de telas e o balcão que continua vendendo sem internet.
import { h, $, por, api, recado, agir, campo, lerForm } from './comum.js';
import { criarBalcao, guardaDoNavegador } from './fila.js';

export const S = { eu: null, offline: false, info: null };
export const balcao = criarBalcao({ guardar: guardaDoNavegador(), enviar: (ops) => api('/balcao/sincronizar', { operacoes: ops }) });
const app = $('#app');

const MENU = [
  ['hoje', 'Hoje', '◎'], ['vender', 'Vender', '＋'], ['pedidos', 'Pedidos', '⇣'], ['produtos', 'Produtos', '▦', 'dono'], ['estoque', 'Estoque', '▤'],
  ['caixa', 'Caixa', '¤'], ['financeiro','Financeiro','R$', 'dono'], ['vitrine', 'Vitrine', '★', 'dono'], ['relatorios', 'Números', '↗', 'dono'], ['ajustes', 'Ajustes', '⚙'],
];
const SEM_INTERNET = ['vender', 'caixa'];
const telas = { hoje: () => import('./telas/hoje.js'), vender: () => import('./telas/vender.js'), pedidos: () => import('./telas/pedidos.js'), produtos: () => import('./telas/produtos.js'),
  financeiro: () => import('./telas/financeiro.js'), estoque: () => import('./telas/estoque.js'), caixa: () => import('./telas/caixa.js'), vitrine: () => import('./telas/vitrine.js'), relatorios: () => import('./telas/relatorios.js'), ajustes: () => import('./telas/ajustes.js') };

export const dono = () => S.eu?.papel === 'dono';
export const ir = (t) => { if (location.hash === '#/' + t) mostrar(); else location.hash = '/' + t; };

function casca() {
  const atual = (location.hash.slice(2) || (S.offline ? 'vender' : 'hoje')).split('/')[0];
  const itens = MENU.filter(([id, , , quem]) => (!quem || dono()) && (!S.offline || SEM_INTERNET.includes(id)));
  const fila = balcao.pendentes(S.eu).length;
  por(app, h`${S.offline ? h`<div class="faixa offline">Sem internet. O balcão continua vendendo e manda tudo quando a conexão voltar.</div>` : ''}
    ${!S.offline && fila ? h`<div class="faixa fila">${fila} ${fila === 1 ? 'operação feita sem internet ainda não foi enviada' : 'operações feitas sem internet ainda não foram enviadas'}. <a href="#/vender" data-sinc>Enviar agora</a></div>` : ''}
    <div class="casca"><nav class="lado" aria-label="Menu"><img class="logo" src="./logo.svg" alt="Timão Suplementos">
      ${itens.map(([id, nome, ic]) => h`<a href="#/${id}" class="${id === atual ? 'ativo' : ''}" ${id === atual && 'aria-current=page'}><span aria-hidden="true">${ic}</span>${nome}</a>`)}
      <div class="rodape">${S.eu.nome}<br><a href="#" data-sair>Sair</a></div></nav><main id="tela"></main></div>`);
  app.querySelector('.lado .ativo')?.scrollIntoView({inline:'nearest',block:'nearest'});
  app.querySelector('[data-sair]')?.addEventListener('click', (e) => { e.preventDefault(); sair(); });
  app.querySelector('[data-sinc]')?.addEventListener('click', () => sincronizar(true));
  return itens.some(([id]) => id === atual) ? atual : itens[0][0];
}
export async function mostrar() {
  if (!S.eu) return;
  const t = casca(), el = $('#tela');
  por(el, h`<p class="carregando">Carregando…</p>`);
  try { const m = await telas[t](); await m.tela(el, location.hash.slice(2).split('/').slice(1)); }
  catch (e) { if (e.status === 401) return entrar(); if (e.status === 0 && !S.offline) { S.offline = true; return mostrar(); } por(el, h`<div class="folha"><p class="ruim">${e.message}</p></div>`); }
}
addEventListener('hashchange', mostrar);
addEventListener('atualizar', mostrar);

// ---------- envio do que foi feito sem internet ----------
let enviando = false;
export async function sincronizar(avisar = false) {
  if (!S.eu || enviando) return; enviando = true;
  try {
    const r = await balcao.sincronizar(S.eu);
    if (r.offline) { if (!S.offline) { S.offline = true; mostrar(); } if (avisar) recado('Ainda sem internet. Tudo continua guardado neste aparelho.', true); return r; }
    if (S.offline) { S.offline = false; await carregarEu(); mostrar(); }
    if (r.enviadas) recado(`${r.enviadas === 1 ? 'Uma operação feita sem internet foi enviada' : r.enviadas + ' operações feitas sem internet foram enviadas'}.`);
    if (r.faltas?.length) recado(`Atenção: a venda ${r.faltas.join(', ')} saiu sem estoque no sistema. Confira em Hoje.`, true);
    if (r.conferir?.length) recado(`${r.conferir.length} venda feita sem internet precisa de conferência: ${r.conferir[0].erro}`, true);
    return r;
  } catch (e) { if (e.status === 401) entrar(); else recado(e.message, true); } finally { enviando = false; }
}
addEventListener('online', () => sincronizar());
addEventListener('offline', () => { if (S.eu && !S.offline) { S.offline = true; mostrar(); } });
setInterval(() => { if (S.eu && (S.offline || balcao.pendentes(S.eu).length)) sincronizar(); }, 20000);

// ---------- entrada ----------
async function carregarEu() { S.eu = await api('/eu'); S.info = S.eu; balcao.contato(S.eu); return S.eu; }
async function sair() { try { await api('/sair', {}); } catch {} S.eu = null; location.hash = ''; entrar(); }
function telaEntrada(conteudo) { por(app, h`<div class="entrada"><div class="folha"><img class="logo" src="./logo.svg" alt="Timão Suplementos">${conteudo}</div></div>`); }
async function entrar() {
  S.eu = null;
  let estado;
  try { estado = await api('/estado'); } catch (e) { if (e.status === 0) return entrarSemInternet(); throw e; }
  if (estado.primeiro) {
    telaEntrada(h`<h1>Primeiro acesso</h1><p class="fraco">Crie o acesso do dono da loja. O código aparece na janela do sistema ou com quem instalou.</p>
      <form class="pilha">${campo('codigo', 'Código do primeiro acesso', '', { req: true })}${campo('nome', 'Seu nome', '', { req: true, auto: 'name' })}${campo('email', 'E-mail', '', { tipo: 'email', req: true, auto: 'username' })}${campo('senha', 'Senha (frase ou palavras e números)', '', { tipo: 'password', req: true, auto: 'new-password' })}<button class="bt grande">Criar acesso</button></form>`);
  } else {
    telaEntrada(h`<h1>Entrar no painel</h1><form class="pilha">${campo('email', 'E-mail', '', { tipo: 'email', req: true, auto: 'username', foco: true })}${campo('senha', 'Senha', '', { tipo: 'password', req: true, auto: 'current-password' })}<button class="bt grande">Entrar</button></form>
      ${balcao.acesso() ? h`<p class="fraco pequeno">Sem internet? Este aparelho aceita o PIN de ${balcao.acesso().usuario.nome}. <a href="#" data-pin>Usar PIN</a></p>` : ''}`);
    app.querySelector('[data-pin]')?.addEventListener('click', (e) => { e.preventDefault(); entrarSemInternet(); });
  }
  const f = app.querySelector('form');
  f.addEventListener('submit', (e) => { e.preventDefault(); agir(f.querySelector('button'), async () => {
    await api(estado.primeiro ? '/primeiro-acesso' : '/entrar', lerForm(f)); await carregarEu(); S.offline = false;
    if (!location.hash) location.hash = '/hoje'; mostrar(); sincronizar();
  }); });
}
function entrarSemInternet() {
  const a = balcao.acesso();
  if (!a) return telaEntrada(h`<h1>Sem internet</h1><p>Este aparelho ainda não está preparado para vender sem internet. Quando a conexão voltar, entre com a senha e crie um PIN em Vender.</p><button class="bt" data-tentar>Tentar de novo</button>`), app.querySelector('[data-tentar]').addEventListener('click', entrar);
  telaEntrada(h`<h1>Vender sem internet</h1><p class="fraco">Entrar como ${a.usuario.nome} com o PIN deste aparelho.</p><form class="pilha">${campo('pin', 'PIN', '', { tipo: 'password', numero: true, req: true, foco: true, max: 8, auto: 'off' })}<button class="bt grande">Entrar</button></form><p class="pequeno"><a href="#" data-tentar>Tentar com internet</a></p>`);
  app.querySelector('[data-tentar]').addEventListener('click', (e) => { e.preventDefault(); entrar(); });
  const f = app.querySelector('form');
  f.addEventListener('submit', (e) => { e.preventDefault(); agir(f.querySelector('button'), async () => { S.eu = await balcao.entrarSemInternet(lerForm(f).pin); S.offline = true; location.hash = '/vender'; mostrar(); }); });
}

(async () => {
  try { await carregarEu(); if (!location.hash) location.hash = '/hoje'; mostrar(); sincronizar(); }
  catch (e) { if (e.status === 0) entrarSemInternet(); else entrar(); }
})();
