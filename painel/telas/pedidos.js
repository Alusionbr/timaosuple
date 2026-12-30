// Pedidos do site e vendas do balcão, com o caminho de cada pedido até a entrega.
import { h, por, api, reais, dataHora, acao, recado, janela, zap, campo, escolha, marca } from '../comum.js';
import { dono, mostrar, S } from '../painel.js';

const modalidade = v => ({uber:'Retirada por Uber do cliente','99':'Retirada por 99 do cliente',envio:'Envio · '+v.endereco,entrega:'Delivery próprio · '+v.bairro})[v.entrega] || 'Retirada na loja';
const PROXIMO = { pago: [['separado', 'Separado']], separado: [['enviado', 'Saiu para entrega'], ['retirado', 'Cliente retirou']], enviado: [['entregue', 'Entregue']] };
const FILTROS = [['abertos', 'Em aberto'], ['site', 'Todos do site'], ['balcao', 'Balcão'], ['aguardando', 'Esperando pagamento']];

export async function tela(el, [filtro = 'abertos']) {
  const q = filtro === 'balcao' ? '?canal=balcao' : filtro === 'aguardando' ? '?canal=site&situacao=aguardando' : '?canal=site';
  let lista = await api('/vendas' + q);
  if (filtro === 'abertos') lista = lista.filter((v) => ['pago', 'separado', 'enviado', 'aguardando'].includes(v.situacao));
  por(el, h`<div class="topo"><h1>Pedidos e vendas</h1></div>
    <nav class="abas">${FILTROS.map(([k, n]) => h`<a href="#/pedidos/${k}" class="${k === filtro ? 'ativo' : ''}">${n}</a>`)}</nav>
    <section class="folha">${lista.length ? h`<ul class="lista">${lista.map((v) => h`<li>
      <span class="selo ${v.situacao === 'pago' ? 'amarelo' : v.situacao === 'aguardando' ? '' : ['cancelado', 'expirado'].includes(v.situacao) ? 'vermelho' : 'verde'}">${v.rotulo}</span>
      <span class="cresce">Nº ${v.numero} · ${v.cliente || (v.canal === 'balcao' ? 'Balcão' : '')}${v.revisao?h` <span class="selo laranja">Conferir</span>`:''}${v.falta ? h` <span class="selo vermelho">sem estoque</span>` : ''}<br><small class="fraco">${dataHora(v.em)}${v.canal === 'site' ? ` · ${modalidade(v)}` : ` · ${v.vendedor || ''}`}</small></span>
      <span class="forte">${reais(v.total)}</span><button class="bt mini leve" data-a="abrir" data-id="${v.id}">Abrir</button></li>`)}</ul>` : h`<p class="vazio">Nada por aqui.</p>`}</section>`);
  acao(el, { abrir: (d) => abrir(d.id) });
}

async function abrir(id) {
  const v = await api('/vendas/' + id), site = v.canal === 'site';
  const msg = v.cliente ? `Oi, ${v.cliente.nome.split(' ')[0]}! Aqui é da Timão Suplementos. Seu pedido nº ${v.numero} ${v.situacao === 'pago' ? 'foi confirmado e já estamos separando' : v.situacao === 'separado' ? (['entrega','envio'].includes(v.entrega) ? 'está separado e sai para entrega em breve' : ['uber','99'].includes(v.entrega) ? 'está pronto. Já pode chamar a corrida e nos enviar a identificação do motorista' : 'está separado e pronto para retirar na loja') : v.situacao === 'enviado' ? 'saiu para entrega' : 'está registrado'}.` : '';
  const { d, fechar } = janela({ titulo: `${site ? 'Pedido' : 'Venda'} nº ${v.numero}`, largo: true, corpo: h`
    <p><span class="selo amarelo">${v.rotulo}</span> ${dataHora(v.em)} ${site ? h`· ${v.entrega === 'entrega' ? h`Delivery próprio · ${v.endereco}, ${v.bairro}` : modalidade(v)}` : h`· ${v.vendedor || ''} · ${S.info?.formas?.[v.forma] || v.forma}`}</p>
    ${v.revisao?h`<p class="atencao">${v.revisao}. O dono deve conferir o pagamento no banco e validar os dados do cliente antes de liberar.</p>`:''}
    ${v.cliente ? h`<p>${v.cliente.nome}${v.cliente.telefone ? h` · <a href="${zap(v.cliente.telefone, msg)}" target="_blank" rel="noopener">WhatsApp ${v.cliente.telefone}</a>` : ''}</p>` : ''}
    ${v.falta ? h`<p class="ruim">Este produto saiu sem estoque no sistema (vendido no site e no balcão ao mesmo tempo). Confira a prateleira.</p>` : ''}
    <table><thead><tr><th>Produto</th><th class="n">Qtd</th><th class="n">Preço</th><th class="n">Devolvido</th></tr></thead><tbody>
      ${v.itens.map((i) => h`<tr><td>${i.nome}</td><td class="n">${i.qtd}</td><td class="n">${reais(i.preco)}</td><td class="n">${i.devolvido || ''}</td></tr>`)}</tbody></table>
    <p class="linha"><span class="cresce fraco">Subtotal ${reais(v.subtotal)}${v.desconto ? ` · desconto ${reais(v.desconto)}` : ''}${v.frete ? ` · entrega ${reais(v.frete)}` : ''}</span><span class="total">${reais(v.total)}</span></p>
    ${v.obs ? h`<p class="fraco">${v.obs}</p>` : ''}
    ${v.trocas?.map(x=>h`<p>Troca · ${dataHora(x.em)} · ${x.anterior} → ${x.novo} · ${x.motivo}</p>`)}
    ${v.devolucoes.length ? h`<h3>Devoluções</h3><ul class="lista">${v.devolucoes.map((x) => h`<li>${dataHora(x.em)} · ${reais(x.valor)} · ${x.motivo}</li>`)}</ul>` : ''}`,
    extra: h`${v.revisao && dono() && v.situacao==='pago'?h`<button type="button" class="bt mini" data-liberar>Liberar após conferência</button>`:''}
      ${(v.revisao?[]:PROXIMO[v.situacao] || []).filter(([k])=>v.situacao!=='separado' || k===(['entrega','envio'].includes(v.entrega)?'enviado':'retirado')).map(([k, n]) => h`<button type="button" class="bt mini" data-sit="${k}">${n}</button>`)}
      ${site && !S.info.pagamento && v.situacao === 'aguardando' && dono() ? h`<button type="button" class="bt mini" data-confirmar>Pagamento conferido</button>` : ''}
      ${dono() && v.pago_em && (!site || ['retirado','entregue'].includes(v.situacao)) && v.itens.some(i=>i.qtd>i.devolvido) ? h`<button type="button" class="bt mini leve" data-trocar>Trocar</button>` : ''}
      ${v.pago_em && v.situacao !== 'cancelado' ? h`<button type="button" class="bt mini leve" data-devolver>Devolver</button>` : ''}
      ${site && ['aguardando', 'pago', 'separado', 'expirado'].includes(v.situacao) && (dono() || !v.pago_em) ? h`<button type="button" class="bt mini perigo" data-sit="cancelado">Cancelar</button>` : ''}` });
  d.querySelector('[data-liberar]')?.addEventListener('click',async()=>{
    if(!confirm('Pagamento e dados conferidos? Esta liberação ficará registrada.'))return;
    try{await api('/vendas/'+id+'/liberar',{});fechar();mostrar()}catch(e){recado(e.message,true)}
  });
  d.querySelectorAll('[data-sit]').forEach((b) => b.addEventListener('click', async () => {
    if (b.dataset.sit==='retirado' && ['uber','99'].includes(v.entrega) && !confirm('Conferiu o número do pedido e o motorista indicado pelo cliente?')) return;
    if (b.dataset.sit === 'cancelado' && !confirm('Cancelar este pedido? Se já foi pago, o produto volta ao estoque e o reembolso é feito no banco.')) return;
    try { await api(`/vendas/${id}/situacao`, { situacao: b.dataset.sit }); recado('Pedido atualizado'); fechar(); mostrar(); } catch (e) { recado(e.message, true); }
  }));
  d.querySelector('[data-confirmar]')?.addEventListener('click', async () => {
    if (!confirm('Confirme só depois de ver o dinheiro na conta da loja. Continuar?')) return;
    try { const r = await api(`/vendas/${id}/confirmar`, {}); recado(r.falta ? 'Pago, mas faltou estoque. Confira a prateleira.' : 'Pagamento confirmado'); fechar(); mostrar(); } catch (e) { recado(e.message, true); }
  });
  d.querySelector('[data-trocar]')?.addEventListener('click',async ()=>{
    const prods=await api('/produtos');
    const opcoes=prods.filter(p=>p.ativo).flatMap(p=>p.variacoes.filter(i=>i.ativo && i.disponivel>0).map(i=>[i.id,p.nome+' '+i.nome+' · '+reais(i.preco)]));
    fechar();
    janela({titulo:'Trocar uma unidade',botao:'Registrar troca',corpo:h`<p>Escolha um produto de mesmo valor. Separe a unidade recebida e só dê entrada após conferir o lacre e a validade. Para valores diferentes, faça uma devolução e uma nova venda.</p>
      ${escolha('item_id','Recebido do cliente',v.itens.filter(i=>i.qtd>i.devolvido).map(i=>[i.id,i.nome+' · '+reais(i.preco)]))}
      ${escolha('variacao_id','Entregar ao cliente',[['','Escolha um produto'],...opcoes])}
      ${campo('motivo','Motivo','',{req:true,max:180})}`,salvar:async dados=>{await api('/vendas/'+id+'/trocar',dados);recado('Troca registrada');mostrar();}});
  });
  d.querySelector('[data-devolver]')?.addEventListener('click', () => { fechar(); devolver(v); });
}

function devolver(v) {
  const abertos = v.itens.filter((i) => i.qtd > i.devolvido);
  janela({ titulo: `Devolver da venda nº ${v.numero}`, botao: 'Registrar devolução', corpo: h`<p class="fraco">Separe produtos abertos ou avariados. Só reponha itens lacrados e dentro da validade. ${v.canal === 'site' ? 'Faça o reembolso pelo banco.' : 'Se foi em dinheiro, o valor sai do seu caixa.'}</p>
    <div class="pilha">${marca('repor','Devolver ao estoque de venda',false)}${abertos.map((i) => campo(`q${i.id}`, `${i.nome} (até ${i.qtd - i.devolvido})`, '0', { numero: true }))}${campo('motivo', 'Motivo', '', { max: 200, dica: 'Sabor errado, embalagem aberta…' })}</div>`,
    salvar: async (f) => {
      const itens = abertos.map((i) => ({ item_id: i.id, qtd: Number(f[`q${i.id}`]) || 0 })).filter((x) => x.qtd > 0);
      const r = await api(`/vendas/${v.id}/devolver`, { itens, motivo: f.motivo, repor:f.repor }); recado(`Devolução de ${reais(r.valor)} registrada`); mostrar();
    } });
}
