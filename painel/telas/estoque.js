// Estoque único da loja e do site: entrada com validade, contagem, perdas e avisos.
import { h, por, api, br, marca, reais, dataHora, acao, recado, janela, campo, escolha, paraCentavos, $, zap } from '../comum.js';
import { dono, mostrar } from '../painel.js';

const ABAS = [['tudo', 'Estoque'], ['alertas', 'Acabando e vencendo'], ['fornecedores','Fornecedores'], ['compras','Compras e lotes'], ['avise', 'Avise-me']];
const MOTIVO = { troca:'Troca', compra: 'Entrada', venda: 'Venda no balcão', site: 'Venda no site', devolucao: 'Devolução', perda: 'Perda', vencido: 'Vencido', ajuste: 'Contagem', cancelado: 'Pedido cancelado' };

export async function tela(el, [aba = 'tudo']) {
  const abas = h`<nav class="abas">${ABAS.filter(([k]) => ['tudo','alertas'].includes(k) || dono()).map(([k, n]) => h`<a href="#/estoque/${k}" class="${k === aba ? 'ativo' : ''}">${n}</a>`)}</nav>`;
  if (aba === 'fornecedores' && dono()) {
    const lista = await api('/fornecedores');
    por(el,h`<div class="topo"><h1>Estoque</h1><button class="bt" data-a="fornecedor">Novo fornecedor</button></div>${abas}
      <section class="folha"><p class="fraco">Cadastre quem fornece os produtos. Na entrada de mercadoria, selecione o fornecedor para consultar as compras por lote.</p>
      <ul class="lista">${lista.map(x=>h`<li><span class="cresce"><b>${x.nome}</b> ${x.ativo?'':'· pausado'}<br>${[x.contato,x.telefone,x.email].filter(Boolean).join(' · ')}<br><small>${x.obs}</small></span><button class="bt leve mini" data-a="fornecedor" data-id="${x.id}">Editar</button></li>`)}</ul></section>`);
    acao(el,{fornecedor: d=>{
      const x = lista.find(i=>i.id===Number(d.id)) || {ativo:1};
      janela({titulo:x.id?'Editar fornecedor':'Novo fornecedor',corpo:h`<div class="grade">
        ${campo('nome','Fornecedor',x.nome||'',{req:true,max:100})}${campo('documento','CNPJ',x.documento||'',{max:20})}
        ${campo('contato','Pessoa de contato',x.contato||'')}${campo('telefone','Telefone',x.telefone||'')}
        ${campo('email','E-mail',x.email||'',{tipo:'email'})}${campo('obs','Condições e observações',x.obs||'',{max:300})}
        ${marca('ativo','Disponível para novas compras',x.ativo)}</div>`,salvar:async dados=>{
          await api(x.id?'/fornecedores/'+x.id:'/fornecedores',dados); mostrar();
        }});
    }});
    return;
  } else if (aba==='compras' && dono()) {
    const lista = await api('/compras');
    por(el,h`<div class="topo"><h1>Estoque</h1><button class="bt" data-a="entrada">Entrada de mercadoria</button></div>${abas}
      <section class="folha"><h2>Últimas 500 entradas</h2><input id="filtro" placeholder="Buscar fornecedor, nota, produto ou lote"><div class="rolar" id="compras"></div></section>`);
    function filtrar(q='') {
      const itens=lista.filter(x=>[x.produto,x.variacao,x.fornecedor,x.nota,x.codigo_lote].join(' ').toLowerCase().includes(q.toLowerCase()));
      por($('#compras',el),h`<table><thead><tr><th>Entrada</th><th>Produto</th><th>Fornecedor e nota</th><th>Lote</th><th>Validade</th><th>Restam / entrada</th><th>Custo total</th></tr></thead>
      <tbody>${itens.map(x=>h`<tr><td>${dataHora(x.em)}</td><td>${x.produto} ${x.variacao}</td><td>${x.fornecedor||'—'} ${x.nota}</td><td>${x.codigo_lote||'—'}</td><td>${br(x.validade)||'—'}</td><td>${x.restante} / ${x.entrou}</td><td>${reais(x.entrou*x.custo)}</td></tr>`)}</tbody></table>`);
    }
    filtrar(); $('#filtro',el).oninput=e=>filtrar(e.target.value);
  } else if (aba === 'alertas') {
    const a = await api('/estoque/alertas');
    por(el, h`<div class="topo"><h1>Estoque</h1></div>${abas}<div class="dupla">
      <section class="folha"><h2>Vence em até 60 dias</h2>${a.vencendo.length ? h`<ul class="lista">${a.vencendo.map((x) => h`<li><span class="cresce">${x.nome}</span><span class="selo ${x.vencido ? 'vermelho' : 'laranja'}">${br(x.validade)}</span><span>${x.qtd} un.</span>${dono() ? h`<button class="bt mini leve" data-a="baixa" data-id="${x.variacao_id}" data-nome="${x.nome}">Dar baixa</button>` : ''}</li>`)}</ul><p class="fraco pequeno">Dica: o que vence logo pode entrar em promoção na Vitrine.</p>` : h`<p class="vazio">Nada vencendo.</p>`}</section>
      <section class="folha"><h2>Acabando</h2>${a.baixo.length ? h`<ul class="lista">${a.baixo.map((x) => h`<li><span class="cresce">${x.nome}</span><span class="${x.disponivel <= 0 ? 'ruim' : 'atencao'} forte">${x.disponivel} un.</span><span class="fraco pequeno">mínimo ${x.minimo}</span>${dono() ? h`<button class="bt mini" data-a="entrada" data-id="${x.variacao_id}" data-nome="${x.nome}">Entrada</button>` : ''}</li>`)}</ul>` : h`<p class="vazio">Nada acabando.</p>`}</section></div>`);
  } else if (aba === 'avise') {
    const l = await api('/avise');
    por(el, h`<div class="topo"><h1>Estoque</h1></div>${abas}<section class="folha"><p class="fraco">Clientes que pediram aviso quando o produto chegar. O sistema prepara a mensagem e você aperta enviar.</p>
      ${l.length ? h`<ul class="lista">${l.map((x) => h`<li><span class="cresce">${x.nome} · ${x.pn} ${x.vn}</span><a class="bt mini leve" target="_blank" rel="noopener" href="${zap(x.telefone, `Oi, ${x.nome.split(' ')[0]}! Chegou o ${x.pn} ${x.vn} que você pediu na Timão Suplementos.`)}">Mandar WhatsApp</a><button class="bt mini leve" data-a="avisado" data-id="${x.id}">Já avisei</button></li>`)}</ul>` : h`<p class="vazio">Ninguém esperando.</p>`}</section>`);
  } else {
    const lista = (await api('/produtos')).filter((p) => !p.kit).flatMap((p) => p.variacoes.map((v) => ({ ...v, nome: `${p.nome} ${v.nome}`.trim(), marca: p.marca })));
    por(el, h`<div class="topo"><h1>Estoque</h1>${dono() ? h`<button class="bt" data-a="entrada">Entrada de mercadoria</button>` : ''}</div>${abas}
      <section class="folha"><input id="filtro" placeholder="Buscar produto ou código" autocomplete="off"><div class="rolar" id="t"></div></section>`);
    const desenhar = (t = '') => { const s = t.toLowerCase(); por($('#t', el), h`<table><thead><tr><th>Produto</th><th class="n">No sistema</th><th class="n">Livre para vender</th><th>Vence</th><th></th></tr></thead><tbody>
      ${lista.filter((v) => !s || `${v.nome} ${v.marca} ${v.codigo}`.toLowerCase().includes(s)).map((v) => h`<tr><td>${v.nome}<br><small class="fraco">${v.codigo || ''}</small></td><td class="n">${v.saldo}</td><td class="n ${v.disponivel <= v.minimo ? 'atencao' : ''}">${v.disponivel}</td><td>${v.vence ? br(v.vence) : ''}</td>
        <td class="linha"><button class="bt mini leve" data-a="historico" data-id="${v.id}" data-nome="${v.nome}">Histórico</button>${dono() ? h`<button class="bt mini leve" data-a="contar" data-id="${v.id}" data-nome="${v.nome}" data-saldo="${v.saldo}">Contar</button>` : ''}</td></tr>`)}</tbody></table>`); };
    $('#filtro', el).addEventListener('input', (e) => desenhar(e.target.value)); desenhar();
  }
  acao(el, {
    entrada: (d) => entrada(d.id, d.nome),
    baixa: (d) => janela({ titulo: `Baixa de ${d.nome}`, botao: 'Dar baixa', corpo: h`${campo('qtd', 'Quantidade', '1', { numero: true })}${escolha('motivo', 'Motivo', [['vencido', 'Vencido'], ['perda', 'Perda ou avaria']], 'vencido')}${campo('obs', 'Observação', '')}`, salvar: async (f) => { await api('/estoque/baixa', { ...f, variacao_id: Number(d.id), qtd: Number(f.qtd) }); recado('Baixa registrada'); mostrar(); } }),
    contar: (d) => janela({ titulo: `Contagem de ${d.nome}`, botao: 'Acertar estoque', corpo: h`<p class="fraco">O sistema diz ${d.saldo}. Conte na prateleira e escreva quanto tem de verdade.</p>${campo('contado', 'Quantidade contada', d.saldo, { numero: true })}${campo('obs', 'Observação', '')}`, salvar: async (f) => { const r = await api('/estoque/contagem', { variacao_id: Number(d.id), contado: Number(f.contado), obs: f.obs }); recado(r.diferenca ? `Acertado: ${r.diferenca > 0 ? '+' : ''}${r.diferenca}` : 'Estava certo'); mostrar(); } }),
    historico: async (d) => { const l = await api(`/estoque/${d.id}/historico`); janela({ titulo: d.nome, largo: true, corpo: h`<table><thead><tr><th>Quando</th><th>O quê</th><th class="n">Qtd</th><th>Quem</th><th>Ref.</th></tr></thead><tbody>${l.map((m) => h`<tr><td>${dataHora(m.em)}</td><td>${MOTIVO[m.motivo] || m.motivo}</td><td class="n ${m.qtd < 0 ? 'ruim' : 'ok'}">${m.qtd > 0 ? '+' : ''}${m.qtd}</td><td>${m.quem || ''}</td><td>${m.ref}</td></tr>`)}</tbody></table>` }); },
    async avisado(d) { await api(`/avise/${d.id}/feito`, {}); mostrar(); },
  });
}

async function entrada(vid, nome) {
  const fornecedores = (await api('/fornecedores')).filter(x=>x.ativo);
  let opcoes = null;
  if (!vid) opcoes = (await api('/produtos')).filter((p) => !p.kit).flatMap((p) => p.variacoes.map((v) => [v.id, `${p.nome} ${v.nome}`.trim()]));
  janela({ titulo: nome ? `Entrada de ${nome}` : 'Entrada de mercadoria', botao: 'Dar entrada', corpo: h`<div class="grade">
    ${opcoes ? h`<label class="campo largo"><span>Produto</span><input list="prods" name="produto" placeholder="Digite para buscar" required><datalist id="prods">${opcoes.map(([id, n]) => h`<option value="${n}" data-id="${id}">`)}</datalist></label>` : ''}
    ${campo('qtd', 'Quantidade', '', { numero: true, req: true })}${campo('validade', 'Validade do lote', '', { tipo: 'date' })}${campo('custo', 'Custo de cada (se mudou)', '', { dinheiro: true })}${escolha('fornecedor_id','Fornecedor',[['','Sem fornecedor'],...fornecedores.map(x=>[x.id,x.nome])],'')}${campo('codigo_lote','Código do lote','',{max:40})}${campo('nota', 'Nota fiscal', '', { max: 60 })}</div>`,
    salvar: async (f) => {
      const id = vid ? Number(vid) : (opcoes.find(([, n]) => n === f.produto) || [])[0];
      if (!id) throw new Error('Escolha um produto da lista.');
      await api('/estoque/entrada', { variacao_id: id, qtd: Number(f.qtd), validade: f.validade || null, custo: f.custo ? paraCentavos(f.custo) : null, nota: f.nota, fornecedor_id:Number(f.fornecedor_id)||null, codigo_lote:f.codigo_lote }); recado('Entrada registrada'); mostrar();
    } });
}
