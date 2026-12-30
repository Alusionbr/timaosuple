// Começo do dia: o que precisa de atenção agora.
import { h, por, api, reais, br, hora, plural, acao, recado } from '../comum.js';
import { dono, ir } from '../painel.js';

export async function tela(el) {
  const r = await api('/painel/hoje'), v = r.vendas_hoje;
  const aguardando = r.pedidos.filter((p) => p.situacao === 'aguardando'), separar = r.pedidos.filter((p) => p.situacao === 'pago'), emRota = r.pedidos.filter((p) => ['separado', 'enviado'].includes(p.situacao));
  por(el, h`<div class="topo"><h1>Hoje, ${br(r.dia)}</h1><a class="bt" href="#/vender">Nova venda</a></div>
    <div class="cartoes">
      ${v ? h`<div class="cartao"><div class="num">${reais(v.total)}</div><div class="rot">${plural(v.vendas, 'venda hoje', 'vendas hoje')}, balcão e site</div></div>
        <div class="cartao"><div class="num">${reais(v.ticket)}</div><div class="rot">Ticket médio</div></div>` : ''}
      <div class="cartao"><div class="num">${separar.length}</div><div class="rot">${separar.length === 1 ? 'Pedido pago para separar' : 'Pedidos pagos para separar'}</div></div>
      <div class="cartao"><div class="num">${r.caixa ? reais(r.caixa.esperado_agora) : '—'}</div><div class="rot">${r.caixa ? 'Dinheiro esperado no seu caixa' : 'Seu caixa está fechado'}</div></div>
    </div>
    ${r.faltas.length ? h`<section class="folha"><h2 class="ruim">Venda sem estoque no sistema</h2><p class="fraco">O mesmo produto saiu no site e no balcão sem internet. Confira a prateleira e acerte o estoque.</p>
      <ul class="lista">${r.faltas.map((f) => h`<li><span class="cresce">Venda ${f.numero} (${f.canal === 'site' ? 'site' : 'balcão'}), ${br(f.dia)}</span>${dono() ? h`<button class="bt mini leve" data-a="conferida" data-id="${f.id}">Já conferi</button>` : ''}</li>`)}</ul></section>` : ''}
    <div class="dupla">
      <section class="folha"><h2>Pedidos do site</h2>${r.pedidos.length ? h`<ul class="lista">${[...separar, ...emRota, ...aguardando].slice(0, 10).map((p) => h`<li><span class="selo ${p.situacao === 'pago' ? 'amarelo' : p.situacao === 'aguardando' ? '' : 'verde'}">${p.rotulo}</span><span class="cresce">Nº ${p.numero} · ${p.cliente || ''}</span><span class="forte">${reais(p.total)}</span></li>`)}</ul>
        <p><a href="#/pedidos">Ver todos os pedidos</a></p>` : h`<p class="vazio">Nenhum pedido aberto.</p>`}</section>
      <section class="folha"><h2>Estoque</h2>
        ${r.alertas.vencendo.length ? h`<h3>Vence em até 60 dias</h3><ul class="lista">${r.alertas.vencendo.slice(0, 8).map((x) => h`<li><span class="cresce">${x.nome}</span><span class="selo ${x.vencido ? 'vermelho' : 'laranja'}">${x.vencido ? 'Vencido' : 'Vence'} ${br(x.validade)}</span><span>${x.qtd} un.</span></li>`)}</ul>` : ''}
        ${r.alertas.baixo.length ? h`<h3>Acabando</h3><ul class="lista">${r.alertas.baixo.slice(0, 10).map((x) => h`<li><span class="cresce">${x.nome}</span><span class="${x.disponivel <= 0 ? 'ruim' : 'atencao'} forte">${x.disponivel <= 0 ? 'Zerado' : x.disponivel + ' un.'}</span></li>`)}</ul>` : ''}
        ${!r.alertas.vencendo.length && !r.alertas.baixo.length ? h`<p class="vazio">Nada acabando nem vencendo.</p>` : h`<p><a href="#/estoque">Abrir estoque</a></p>`}
        ${r.avise ? h`<p class="atencao">${plural(r.avise, 'cliente pediu', 'clientes pediram')} aviso quando um produto chegar. <a href="#/estoque/avise">Ver</a></p>` : ''}
      </section>
    </div>`);
  acao(el, { async conferida(d) { await api(`/vendas/${d.id}/conferida`, {}); recado('Marcado como conferido'); ir('hoje'); } });
  void hora;
}
