// Balcão: leitor de código de barras ou busca pelo nome, carrinho, forma de pagamento e troco.
// Funciona sem internet: usa o catálogo guardado no aparelho e manda a venda quando a conexão volta.
import { h, $, por, api, reais, paraCentavos, recado, agir, campo, janela, cru } from '../comum.js';
import { S, balcao, sincronizar, mostrar } from '../painel.js';
import { pixCopiaECola } from '../pix.js';
import { qrSvg } from '../qr.js';

const FORMAS = [['dinheiro', 'Dinheiro'], ['pix', 'Pix'], ['debito', 'Débito'], ['credito', 'Crédito']];
let carrinho = [], forma = 'dinheiro';

export async function tela(el) {
  if (!S.offline) { try { balcao.guardarCatalogo(await api('/balcao/catalogo')); } catch (e) { if (e.status !== 0) throw e; } }
  const cat = balcao.catalogo(), caixaAberto = await caixa();
  const semPin = !S.offline && (!balcao.acesso() || balcao.acesso().usuario.id !== S.eu.id);
  por(el, h`<div class="topo"><h1>Vender</h1><span class="fraco pequeno">${cat.itens.length} produtos neste aparelho${cat.em ? `, atualizados ${new Date(cat.em).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` : ''}</span></div>
    ${semPin ? h`<div class="folha linha"><span class="cresce">Crie um PIN para este aparelho continuar vendendo se a internet cair.</span><button class="bt mini" data-pin>Criar PIN</button></div>` : ''}
    ${!caixaAberto ? h`<div class="folha linha"><span class="cresce">Seu caixa está fechado. Abra com o troco do dia para começar a vender.</span><a class="bt mini" href="#/caixa">Abrir caixa</a></div>` : ''}
    <div class="balcao">
      <section class="folha busca-balcao"><label class="campo"><span>Código de barras ou nome</span><input id="busca" autocomplete="off" placeholder="Passe o leitor ou digite: whey chocolate" autofocus></label><div class="resultados" id="resultados"></div></section>
      <section class="folha" id="carrinho"></section>
    </div>`);
  const busca = $('#busca', el), res = $('#resultados', el);
  const listar = () => {
    const achados = balcao.buscar(busca.value);
    por(res, h`${achados.map((x) => h`<button type="button" class="resultado" data-id="${x.id}"><span class="cresce">${x.nome}<br><small class="${x.disponivel > 0 ? 'fraco' : 'ruim'}">${x.disponivel > 0 ? x.disponivel + ' em estoque' : 'Sem estoque no sistema'}${x.codigo ? ' · ' + x.codigo : ''}</small></span><span class="preco">${reais(x.preco)}</span></button>`)}`);
  };
  busca.addEventListener('input', listar);
  // O leitor de código de barras digita e aperta Enter: entra direto no carrinho.
  busca.addEventListener('keydown', (e) => { if (e.key !== 'Enter') return; e.preventDefault(); const [x] = balcao.buscar(busca.value); if (x) { colocar(x); busca.value = ''; listar(); } else recado('Produto não encontrado.', true); });
  res.addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (!b) return; colocar(cat.itens.find((i) => i.id === Number(b.dataset.id))); busca.value = ''; listar(); busca.focus(); });
  el.querySelector('[data-pin]')?.addEventListener('click', criarPin);
  desenhar(el);
}

async function caixa() {
  if (S.offline) return true; // sem internet o sistema abre o caixa quando a venda chegar
  try { return Boolean((await api('/caixa')).meu); } catch (e) { if (e.status === 0) return true; throw e; }
}
function colocar(x) {
  if (!x) return;
  const atual = carrinho.find((c) => c.id === x.id);
  if (atual) atual.qtd++; else carrinho.push({ id: x.id, nome: x.nome, preco: x.preco, qtd: 1, disponivel: x.disponivel });
  desenhar(document);
}
function desenhar(raiz) {
  const box = $('#carrinho', raiz); if (!box) return;
  const subtotal = carrinho.reduce((s, c) => s + c.preco * c.qtd, 0);
  por(box, h`<h2>Carrinho</h2>${carrinho.length ? h`<ul class="lista carrinho">${carrinho.map((c, i) => h`<li><span class="cresce">${c.nome}${c.qtd > c.disponivel ? h`<br><small class="atencao">O sistema mostra só ${Math.max(0, c.disponivel)} em estoque</small>` : ''}</span>
      <span class="qtd"><button type="button" data-menos="${i}" aria-label="Tirar um">−</button><b>${c.qtd}</b><button type="button" data-mais="${i}" aria-label="Pôr mais um">+</button></span><span class="forte">${reais(c.preco * c.qtd)}</span></li>`)}</ul>` : h`<p class="vazio">Passe o código de barras ou busque o produto.</p>`}
    <form class="pilha" id="fechar">
      <div class="grade">${campo('desconto', `Desconto em R$${S.eu.papel === 'dono' ? '' : ` (até ${S.eu.desconto_max}%)`}`, '', { dinheiro: true, dica: '0,00' })}${campo('cliente_tel', 'WhatsApp do cliente (opcional)', '', { tipo: 'tel', dica: '21 9…' })}</div>
      <div class="formas" role="group" aria-label="Forma de pagamento">${FORMAS.map(([k, n]) => h`<button type="button" data-forma="${k}" aria-pressed="${k === forma}">${n}</button>`)}</div>
      ${forma === 'dinheiro' ? campo('recebido', 'Valor recebido', '', { dinheiro: true, dica: 'Para calcular o troco' }) : ''}
      <div class="linha"><span class="cresce fraco">Total</span><span class="total" id="total">${reais(subtotal)}</span></div>
      <p id="troco" class="forte"></p>
      <button class="bt grande" ${!carrinho.length && 'disabled'}>Finalizar venda</button>
    </form>`);
  const f = $('#fechar', box), total = () => Math.max(0, subtotal - paraCentavos(f.elements.desconto.value));
  const contas = () => { $('#total', box).textContent = reais(total()); const rec = f.elements.recebido ? paraCentavos(f.elements.recebido.value) : 0; $('#troco', box).textContent = rec ? (rec >= total() ? `Troco: ${reais(rec - total())}` : 'Falta dinheiro.') : ''; };
  f.addEventListener('input', contas);
  box.querySelectorAll('[data-mais]').forEach((b) => b.addEventListener('click', () => { carrinho[b.dataset.mais].qtd++; desenhar(document); }));
  box.querySelectorAll('[data-menos]').forEach((b) => b.addEventListener('click', () => { const c = carrinho[b.dataset.menos]; if (--c.qtd <= 0) carrinho.splice(b.dataset.menos, 1); desenhar(document); }));
  box.querySelectorAll('[data-forma]').forEach((b) => b.addEventListener('click', () => { forma = b.dataset.forma; desenhar(document); }));
  f.addEventListener('submit', (e) => { e.preventDefault(); agir(f.querySelector('.bt.grande'), () => finalizar(f, total())); });
}

async function finalizar(f, total) {
  if (!carrinho.length) return;
  const desconto = paraCentavos(f.elements.desconto.value), recebido = f.elements.recebido ? paraCentavos(f.elements.recebido.value) : 0;
  if (forma === 'dinheiro' && recebido && recebido < total) throw new Error('O valor recebido é menor que o total.');
  if (S.eu.papel !== 'dono' && desconto * 100 > (total + desconto) * S.eu.desconto_max) throw new Error(`Seu limite de desconto é ${S.eu.desconto_max}%.`);
  if (forma === 'pix' && !(await mostrarPix(total))) return;
  const cliente = f.elements.cliente_tel.value ? { telefone: f.elements.cliente_tel.value } : undefined;
  const itens = carrinho.map((c) => ({ variacao_id: c.id, qtd: c.qtd, preco: c.preco }));
  let feito = null;
  if (!S.offline) {
    try { feito = await api('/vendas', { itens, forma, desconto, recebido: recebido || undefined, cliente }); }
    catch (e) { if (e.status !== 0) throw e; }
  }
  if (!feito) { balcao.adicionar(S.eu, { tipo: 'venda', forma, desconto, itens, cliente }); recado('Venda guardada neste aparelho. Ela vai para o sistema quando a internet voltar.'); }
  else { recado(`Venda ${feito.numero} registrada${feito.troco ? `. Troco: ${reais(feito.troco)}` : ''}.`); }
  carrinho = []; forma = 'dinheiro';
  if (!feito) sincronizar(); mostrar();
}
// Pix da loja na tela, com o valor. Funciona sem internet: o cliente paga pelo celular dele
// e quem confere o recebimento é o dono, no app do banco.
function mostrarPix(total) {
  const loja = balcao.catalogo().loja || {};
  if (!loja.pix_chave) { recado('A chave Pix da loja ainda não foi cadastrada em Ajustes. Use a maquininha.', true); return Promise.resolve(false); }
  const codigo = pixCopiaECola({ chave: loja.pix_chave, nome: loja.pix_nome || loja.nome || 'Timao', valor: total, id: 'BALCAO' });
  return new Promise((sim) => {
    janela({ titulo: `Pix de ${reais(total)}`, botao: 'Cliente pagou', corpo: h`${cru(String(qrSvg(codigo)))}<p class="fraco pequeno">Confira no app do banco que o valor entrou antes de confirmar.</p><p class="copia">${codigo}</p>`, salvar: () => sim(true) });
    document.querySelector('dialog:last-of-type').addEventListener('close', () => setTimeout(() => sim(false), 0));
  });
}
function criarPin() {
  janela({ titulo: 'PIN para vender sem internet', botao: 'Salvar PIN', corpo: h`<p class="fraco">Com o PIN, você entra neste aparelho mesmo sem internet, por até 3 dias desde a última conexão. O PIN fica só neste aparelho.</p>${campo('pin', 'PIN de 4 a 8 números', '', { tipo: 'password', numero: true, max: 8, req: true, auto: 'off' })}${campo('pin2', 'Repita o PIN', '', { tipo: 'password', numero: true, max: 8, req: true, auto: 'off' })}`,
    salvar: async (v) => { if (v.pin !== v.pin2) throw new Error('Os PINs não são iguais.'); await balcao.definirPin(S.eu, v.pin); recado('PIN criado neste aparelho.'); mostrar(); } });
}
