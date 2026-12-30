// Números da loja, balcão e site juntos.
import { h, por, api, reais, br, hoje, somaDias, $ } from '../comum.js';

const FORMA = { dinheiro: 'Dinheiro', pix: 'Pix', debito: 'Débito', credito: 'Crédito', site: 'Pago no site' };
export async function tela(el, [de = somaDias(hoje(), -29), ate = hoje()]) {
  const [r, parados] = await Promise.all([api(`/relatorios?de=${de}&ate=${ate}`), api('/relatorios/parados')]);
  const canal = (k) => r.canais.find((c) => c.canal === k) || { total: 0, vendas: 0 };
  const maxDia = Math.max(1, ...Object.values(r.dias.reduce((m, d) => ((m[d.dia] = (m[d.dia] || 0) + d.total), m), {})));
  const porDia = Object.entries(r.dias.reduce((m, d) => { (m[d.dia] ||= { balcao: 0, site: 0 })[d.canal] = d.total; return m; }, {}));
  por(el, h`<div class="topo"><h1>Números</h1><form class="linha" id="per"><input type="date" name="de" value="${de}" style="width:auto"><span>a</span><input type="date" name="ate" value="${ate}" style="width:auto"><button class="bt mini">Ver</button></form></div>
    <div class="cartoes">
      <div class="cartao"><div class="num">${reais(r.total)}</div><div class="rot">Vendido de ${br(r.de)} a ${br(r.ate)}${r.devolucoes ? `, já tirando ${reais(r.devolucoes)} de devoluções` : ''}</div></div>
      <div class="cartao"><div class="num">${reais(r.lucro_bruto)}</div><div class="rot">Lucro bruto (preço menos custo dos produtos)</div></div>
      <div class="cartao"><div class="num">${reais(canal('balcao').total)}</div><div class="rot">Balcão, ${canal('balcao').vendas} vendas</div></div>
      <div class="cartao"><div class="num">${reais(canal('site').total)}</div><div class="rot">Site, ${canal('site').vendas} pedidos</div></div>
      <div class="cartao"><div class="num">${reais(r.ticket)}</div><div class="rot">Ticket médio</div></div>
      <div class="cartao"><div class="num">${reais(r.valor_estoque)}</div><div class="rot">Estoque na prateleira, pelo custo</div></div>
    </div>
    <section class="folha"><h2>Vendas por dia</h2>${porDia.length ? h`<ul class="lista">${porDia.map(([d, v]) => h`<li><span style="width:90px">${br(d)}</span><span class="cresce"><span class="barra"><i style="width:${Math.round(((v.balcao + v.site) / maxDia) * 100)}%"></i></span></span><span class="pequeno fraco">balcão ${reais(v.balcao)} · site ${reais(v.site)}</span></li>`)}</ul>` : h`<p class="vazio">Sem vendas no período.</p>`}</section>
    <div class="dupla">
      <section class="folha"><h2>Mais vendidos</h2><table><thead><tr><th>Produto</th><th class="n">Qtd</th><th class="n">Vendido</th><th class="n">Lucro</th></tr></thead><tbody>${r.mais_vendidos.map((x) => h`<tr><td>${x.nome}</td><td class="n">${x.qtd}</td><td class="n">${reais(x.receita)}</td><td class="n">${reais(x.lucro)}</td></tr>`)}</tbody></table></section>
      <section class="folha"><h2>Formas de pagamento</h2><ul class="lista">${r.formas.map((f) => h`<li><span class="cresce">${FORMA[f.forma] || f.forma}</span><span>${f.n}</span><span class="forte">${reais(f.total)}</span></li>`)}</ul>
        <h2>Vendedores (balcão)</h2><ul class="lista">${r.vendedores.map((v) => h`<li><span class="cresce">${v.nome}</span><span>${v.vendas}</span><span class="forte">${reais(v.total)}</span></li>`)}</ul></section>
    </div>
    <section class="folha"><h2>Parados há 60 dias</h2><p class="fraco">Produtos com estoque que não venderam nada. Bons para promoção ou kit.</p>${parados.length ? h`<table><thead><tr><th>Produto</th><th class="n">Estoque</th><th class="n">Dinheiro parado</th></tr></thead><tbody>${parados.slice(0, 30).map((x) => h`<tr><td>${x.nome}</td><td class="n">${x.saldo}</td><td class="n">${reais(x.parado)}</td></tr>`)}</tbody></table>` : h`<p class="vazio">Nada parado.</p>`}</section>`);
  $('#per', el).addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; location.hash = `/relatorios/${f.elements.de.value}/${f.elements.ate.value}`; });
}
