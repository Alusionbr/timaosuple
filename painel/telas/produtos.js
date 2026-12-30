// Cadastro: produto, sabores e tamanhos, preço, promoção com data, código de barras, foto e kits.
import { h, por, api, reais, br, acao, recado, janela, campo, escolha, marca, paraCentavos, deCentavos, $ } from '../comum.js';
import { mostrar } from '../painel.js';

const CATEGORIAS = ['Proteínas', 'Creatina', 'Pré-treino', 'Hipercalóricos', 'Termogênicos', 'Vitaminas e minerais', 'Endurance e hidratação', 'Saúde e vitalidade', 'Pasta de amendoim', 'Snacks e acessórios', 'Kits', 'Exclusivos Timão'];
const OBJETIVOS = [['', 'Sem objetivo'], ['massa', 'Ganhar massa'], ['emagrecer', 'Emagrecer'], ['energia', 'Energia e treino'], ['saude', 'Saúde e bem-estar']];
let produtos = [];

export async function tela(el) {
  produtos = await api('/produtos');
  por(el, h`<div class="topo"><h1>Produtos</h1><div class="linha"><button class="bt leve" data-a="importar">Importar planilha</button><button class="bt" data-a="novo">Novo produto</button></div></div>
    <section class="folha"><input id="filtro" placeholder="Buscar por nome, marca ou código" autocomplete="off"><div class="rolar" id="tabela"></div></section>`);
  const desenhar = (t = '') => {
    const s = t.toLowerCase(), l = produtos.filter((p) => !s || `${p.nome} ${p.marca} ${p.variacoes.map((v) => v.nome + ' ' + v.codigo).join(' ')}`.toLowerCase().includes(s));
    por($('#tabela', el), h`<table><thead><tr><th></th><th>Produto</th><th>Sabores e tamanhos</th><th class="n">Preço</th><th class="n">Estoque</th><th></th></tr></thead><tbody>
      ${l.map((p) => { const est = p.variacoes.reduce((x, v) => x + v.disponivel, 0), pr = p.variacoes.map((v) => v.preco); return h`<tr>
        <td>${p.foto ? h`<img class="foto-prod" src="${foto(p.foto)}" alt="" loading="lazy">` : ''}</td>
        <td><b>${p.nome}</b><br><small class="fraco">${p.marca} · ${p.categoria}${p.kit ? ' · kit' : ''}${p.ativo ? '' : ' · fora do site'}</small></td>
        <td>${p.variacoes.length} ${p.variacoes.some((v) => v.promo) ? h`<span class="selo amarelo">promo</span>` : ''}</td>
        <td class="n">${pr.length ? (Math.min(...pr) === Math.max(...pr) ? reais(pr[0]) : `${reais(Math.min(...pr))} a ${reais(Math.max(...pr))}`) : '—'}</td>
        <td class="n ${est <= 0 ? 'ruim' : ''}">${est}</td><td><button class="bt mini leve" data-a="editar" data-id="${p.id}">Editar</button></td></tr>`; })}</tbody></table>`);
  };
  $('#filtro', el).addEventListener('input', (e) => desenhar(e.target.value)); desenhar();
  acao(el, { novo: () => editar(null), editar: (d) => editar(produtos.find((p) => p.id === Number(d.id))), importar });
}
export const foto = (f) => (f.startsWith('http') ? f : '../catalogo/' + f.replace(/^\//, ''));

function editar(p) {
  const x = p || { nome: '', marca: '', categoria: '', objetivo: '', descricao: '', modo_uso: '', nutricional: '', foto: '', kit: 0, ativo: 1, lancamento: 0, variacoes: [] };
  const { d } = janela({ titulo: p ? p.nome : 'Novo produto', largo: true, corpo: h`<div class="grade">
      ${campo('nome', 'Nome', x.nome, { req: true, max: 120, largo: true, dica: 'Whey Protein Concentrado 900g' })}${campo('marca', 'Marca', x.marca, { max: 60 })}
      <label class="campo"><span>Categoria</span><input name="categoria" list="cats" value="${x.categoria}" maxlength="60"><datalist id="cats">${CATEGORIAS.map((c) => h`<option value="${c}">`)}</datalist></label>
      ${escolha('objetivo', 'Objetivo (para o "monte seu kit")', OBJETIVOS, x.objetivo)}
      <div class="campo"><span>Foto</span><div class="linha">${x.foto ? h`<img class="foto-prod" src="${foto(x.foto)}" alt="">` : ''}<label class="bt mini leve">Escolher foto<input type="file" accept="image/*" hidden data-foto></label></div><input type="hidden" name="foto" value="${x.foto}"></div>
      ${campo('descricao', 'Descrição', x.descricao, { area: true, largo: true })}${campo('modo_uso', 'Modo de uso', x.modo_uso, { area: true, largo: true, linhas: 2 })}${campo('nutricional', 'Tabela nutricional (texto ou uma linha por item)', x.nutricional, { area: true, largo: true })}
      <div class="linha largo">${marca('ativo', 'Aparece no site', x.ativo)}${marca('lancamento', 'Lançamento', x.lancamento)}${marca('kit', 'É um kit (combo)', x.kit)}</div></div>
    ${p ? h`<h3>Sabores, tamanhos e preços</h3><div class="rolar"><table><thead><tr><th>Variação</th><th>Código</th><th class="n">Preço</th><th class="n">Promoção</th><th class="n">Estoque</th><th></th></tr></thead><tbody>
      ${x.variacoes.map((v) => h`<tr><td>${v.nome || 'Único'}</td><td>${v.codigo}</td><td class="n">${reais(v.preco_cadastro)}</td><td class="n">${v.promo_valor != null ? h`${reais(v.promo_valor)}<br><small class="fraco">${v.promo_ini ? br(v.promo_ini) : 'já'} a ${v.promo_fim ? br(v.promo_fim) : 'sem fim'}</small>` : '—'}</td><td class="n">${p.kit ? v.disponivel : v.saldo}</td>
        <td><button type="button" class="bt mini leve" data-var="${v.id}">Editar</button>${p.kit ? h` <button type="button" class="bt mini leve" data-kit="${v.id}">Itens</button>` : ''}</td></tr>`)}</tbody></table></div>
      <button type="button" class="bt mini" data-novavar>Adicionar sabor ou tamanho</button>` : h`<p class="fraco">Salve o produto para cadastrar os sabores, tamanhos e preços.</p>`}`,
    salvar: async (v) => { const r = await api(p ? `/produtos/${p.id}` : '/produtos', { ...v, kit: v.kit, ativo: v.ativo, lancamento: v.lancamento }); recado('Produto salvo'); await mostrar(); if (!p) { const lista = await api('/produtos'); editar(lista.find((y) => y.id === r.id)); } } });
  d.querySelector('[data-foto]').addEventListener('change', async (e) => {
    const arq = e.target.files[0]; if (!arq) return;
    try { const dados = await reduzir(arq); const r = await api('/imagens', { dados }); d.querySelector('[name=foto]').value = r.nome; recado('Foto enviada. Salve para usar.'); } catch (err) { recado(err.message, true); }
  });
  d.querySelector('[data-novavar]')?.addEventListener('click', () => variacao(p, null));
  d.querySelectorAll('[data-var]').forEach((b) => b.addEventListener('click', () => variacao(p, x.variacoes.find((v) => v.id === Number(b.dataset.var)))));
  d.querySelectorAll('[data-kit]').forEach((b) => b.addEventListener('click', () => itensKit(Number(b.dataset.kit), x.variacoes.find((v) => v.id === Number(b.dataset.kit)))));
}
// Fotos grandes do celular viram uma imagem leve antes de subir.
function reduzir(arq, max = 900) {
  return new Promise((sim, nao) => {
    const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height); sim(c.toDataURL('image/webp', 0.86).startsWith('data:image/webp') ? c.toDataURL('image/webp', 0.86) : c.toDataURL('image/jpeg', 0.86)); URL.revokeObjectURL(img.src); };
    img.onerror = () => nao(new Error('Não consegui abrir essa imagem.')); img.src = URL.createObjectURL(arq);
  });
}
function variacao(p, v) {
  const x = v || { nome: '', codigo: '', preco_cadastro: null, promo_valor: null, promo_ini: '', promo_fim: '', custo: 0, minimo: 2, ativo: 1 };
  janela({ titulo: v ? `${p.nome} ${v.nome}` : `Novo sabor ou tamanho de ${p.nome}`, corpo: h`<div class="grade">
    ${campo('nome', 'Sabor ou tamanho', x.nome, { max: 60, dica: 'Chocolate 900g (vazio se for único)' })}${campo('codigo', 'Código de barras', x.codigo, { max: 40, dica: 'Passe o leitor aqui' })}
    ${campo('preco', 'Preço de venda', deCentavos(x.preco_cadastro), { dinheiro: true, req: true })}${campo('custo', 'Quanto você paga', deCentavos(x.custo), { dinheiro: true })}
    ${campo('promo', 'Preço de promoção', deCentavos(x.promo_valor), { dinheiro: true, dica: 'Vazio = sem promoção' })}${campo('promo_ini', 'Promoção começa', x.promo_ini || '', { tipo: 'date' })}${campo('promo_fim', 'Promoção termina', x.promo_fim || '', { tipo: 'date' })}
    ${campo('minimo', 'Avisar quando chegar em', x.minimo, { numero: true })}
    ${!v && !p.kit ? h`${campo('estoque', 'Quantidade que tem hoje', '0', { numero: true })}${campo('validade', 'Validade desse lote', '', { tipo: 'date' })}` : ''}
    <div class="largo">${marca('ativo', 'À venda', x.ativo)}</div></div>`,
    salvar: async (f) => {
      const corpo = { ...f, preco: paraCentavos(f.preco), custo: paraCentavos(f.custo), promo: f.promo ? paraCentavos(f.promo) : null, estoque: f.estoque ? Number(f.estoque) : 0, validade: f.validade || null };
      await api(v ? `/variacoes/${v.id}` : `/produtos/${p.id}/variacoes`, corpo); recado('Salvo'); await mostrar();
    } });
}
async function itensKit(kitId, v) {
  const lista = (await api('/produtos')).filter((p) => !p.kit).flatMap((p) => p.variacoes.map((x) => [x.id, `${p.nome} ${x.nome}`.trim()]));
  const atuais = v.componentes || [];
  const linha = (c = {}) => h`<div class="linha" data-item>${h`<select name="v"><option value="">Escolha o produto</option>${lista.map(([id, n]) => h`<option value="${id}" ${id === c.variacao_id && 'selected'}>${n}</option>`)}</select>`}<input name="q" value="${c.qtd || 1}" inputmode="numeric" style="width:80px"></div>`;
  const { d } = janela({ titulo: 'O que vai no kit', botao: 'Salvar kit', corpo: h`<p class="fraco">Ao vender o kit, cada item sai do estoque.</p><div class="pilha" id="itens">${(atuais.length ? atuais : [{}]).map(linha)}</div><button type="button" class="bt mini leve" data-mais>Mais um item</button>`,
    salvar: async () => { const itens = [...d.querySelectorAll('[data-item]')].map((l) => ({ variacao_id: Number(l.querySelector('select').value), qtd: Number(l.querySelector('input').value) })).filter((x) => x.variacao_id); await api(`/variacoes/${kitId}/kit`, { itens }); recado('Kit salvo'); await mostrar(); } });
  d.querySelector('[data-mais]').addEventListener('click', () => d.querySelector('#itens').insertAdjacentHTML('beforeend', String(linha())));
}
function importar() {
  janela({ titulo: 'Importar da planilha', largo: true, botao: 'Importar', corpo: h`<p class="fraco">Copie as colunas da planilha e cole aqui, uma linha por sabor ou tamanho, nesta ordem:</p>
    <p class="copia">nome; marca; categoria; sabor ou tamanho; código de barras; preço; custo; estoque; validade; mínimo</p>
    <p class="fraco pequeno">Linhas com o mesmo nome e marca viram um produto só, com cada sabor dentro. Se uma linha tiver erro, nada é importado e o sistema mostra qual linha corrigir.</p>
    ${campo('texto', 'Linhas', '', { area: true, linhas: 10, max: 200000, largo: true })}`,
    salvar: async (f) => { const r = await api('/estoque/importar', { texto: f.texto }); recado(`${r.produtos} produtos e ${r.variacoes} sabores ou tamanhos importados`); await mostrar(); } });
}
