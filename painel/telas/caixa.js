// Caixa do dia por pessoa: abre com o troco, registra retiradas e fecha com o dinheiro contado.
import { h, por, api, reais, hora, acao, recado, janela, campo, paraCentavos } from '../comum.js';
import { S, balcao, dono, mostrar, sincronizar } from '../painel.js';

const FORMA = { dinheiro: 'Dinheiro', pix: 'Pix', debito: 'Débito', credito: 'Crédito', site: 'Site' };
export async function tela(el) {
  if (S.offline) return semInternet(el);
  const c = await api('/caixa'), t = c.meu;
  por(el, h`<div class="topo"><h1>Caixa do dia</h1></div>
    <section class="folha">${t ? h`<h2>Seu caixa, aberto às ${hora(t.aberto_em)}</h2>
      <div class="cartoes"><div class="cartao"><div class="num">${reais(t.esperado_agora)}</div><div class="rot">Dinheiro que deve ter na gaveta</div></div>
      ${t.formas.map((f) => h`<div class="cartao"><div class="num">${reais(f.total)}</div><div class="rot">${FORMA[f.forma] || f.forma} (${f.n})</div></div>`)}</div>
      ${t.movimentos.length ? h`<ul class="lista">${t.movimentos.map((m) => h`<li><span class="cresce">${m.tipo === 'retirada' ? 'Retirada' : 'Reforço'} · ${m.descricao}</span><span>${hora(m.em)}</span><span class="forte">${reais(m.valor)}</span></li>`)}</ul>` : ''}
      <div class="linha"><button class="bt leve" data-a="mov" data-t="retirada">Retirada</button><button class="bt leve" data-a="mov" data-t="reforco">Reforço de troco</button><span class="cresce"></span><button class="bt" data-a="fechar">Fechar caixa</button></div>`
      : h`<h2>Seu caixa está fechado</h2><p class="fraco">Abra com o dinheiro de troco que está na gaveta.</p><button class="bt" data-a="abrir">Abrir caixa</button>`}</section>
    ${dono() && c.todos?.length ? h`<section class="folha"><h2>Caixas de hoje</h2><ul class="lista">${c.todos.map((x) => h`<li><span class="cresce">${x.quem} · ${hora(x.aberto_em)}${x.fechado_em ? ` a ${hora(x.fechado_em)}` : ' (aberto)'}</span>
      ${x.fechado_em ? h`<span class="${x.contado - x.esperado === 0 ? 'ok' : 'ruim'} forte">${x.contado - x.esperado === 0 ? 'Bateu' : `Diferença ${reais(x.contado - x.esperado)}`}</span>` : h`<span>${reais(x.esperado_agora)} esperado</span>${x.usuario_id !== S.eu.id ? h`<button class="bt mini leve" data-a="fecharOutro" data-id="${x.id}">Fechar</button>` : ''}`}</li>`)}</ul></section>` : ''}`);
  acao(el, {
    abrir: () => janela({ titulo: 'Abrir caixa', botao: 'Abrir', corpo: campo('troco', 'Troco na gaveta', '', { dinheiro: true, dica: '0,00' }), salvar: async (f) => { await api('/caixa/abrir', { troco: paraCentavos(f.troco) }); recado('Caixa aberto'); mostrar(); } }),
    mov: (d) => janela({ titulo: d.t === 'retirada' ? 'Retirada de dinheiro' : 'Reforço de troco', botao: 'Registrar', corpo: h`${campo('valor', 'Valor', '', { dinheiro: true, req: true })}${campo('descricao', 'Para quê', '', { dica: d.t === 'retirada' ? 'Depósito, pagamento do motoboy…' : '' })}`, salvar: async (f) => { await api('/caixa/movimento', { tipo: d.t, valor: paraCentavos(f.valor), descricao: f.descricao }); recado('Registrado'); mostrar(); } }),
    fechar: () => janela({ titulo: 'Fechar caixa', botao: 'Fechar', corpo: h`<p class="fraco">Conte o dinheiro da gaveta, sem olhar o valor esperado.</p>${campo('contado', 'Dinheiro contado', '', { dinheiro: true, req: true })}`, salvar: async (f) => { const r = await api('/caixa/fechar', { contado: paraCentavos(f.contado) }); recado(r.diferenca === 0 ? 'Caixa fechado. Bateu certinho.' : `Caixa fechado com diferença de ${reais(r.diferenca)}.`, r.diferenca !== 0); mostrar(); } }),
    fecharOutro: (d) => janela({ titulo: 'Fechar o caixa de outra pessoa', botao: 'Fechar', corpo: campo('contado', 'Dinheiro contado', '', { dinheiro: true, req: true }), salvar: async (f) => { await api(`/caixa/${d.id}/fechar`, { contado: paraCentavos(f.contado) }); mostrar(); } }),
  });
}
// Sem internet, as operações de caixa entram na fila do aparelho.
function semInternet(el) {
  const fila = balcao.pendentes(S.eu);
  por(el, h`<div class="topo"><h1>Caixa sem internet</h1></div><section class="folha"><p>As operações abaixo ficam neste aparelho e vão para o sistema quando a internet voltar. Lá o caixa é conferido certinho.</p>
    <div class="linha"><button class="bt leve" data-a="op" data-t="abrir">Abrir caixa</button><button class="bt leve" data-a="op" data-t="retirada">Retirada</button><button class="bt" data-a="op" data-t="fechar">Fechar caixa</button><button class="bt leve" data-a="enviar">Tentar enviar</button></div>
    <h3>Guardado neste aparelho (${fila.length})</h3><ul class="lista">${fila.map((o) => h`<li><span class="cresce">${{ abrir: 'Abriu caixa', venda: 'Venda', movimento: 'Retirada', fechar: 'Fechou caixa' }[o.tipo]} · ${hora(o.em)}</span>${o.tipo === 'venda' ? h`<span class="forte">${reais(o.itens.reduce((s, i) => s + i.preco * i.qtd, 0) - (o.desconto || 0))}</span>` : ''}</li>`)}</ul></section>`);
  acao(el, {
    enviar: () => sincronizar(true),
    op: (d) => janela({ titulo: { abrir: 'Abrir caixa', retirada: 'Retirada', fechar: 'Fechar caixa' }[d.t], botao: 'Guardar', corpo: d.t === 'abrir' ? campo('valor', 'Troco na gaveta', '', { dinheiro: true }) : d.t === 'fechar' ? campo('valor', 'Dinheiro contado', '', { dinheiro: true, req: true }) : h`${campo('valor', 'Valor', '', { dinheiro: true, req: true })}${campo('descricao', 'Para quê', '')}`,
      salvar: async (f) => { const v = paraCentavos(f.valor); balcao.adicionar(S.eu, d.t === 'abrir' ? { tipo: 'abrir', troco: v } : d.t === 'fechar' ? { tipo: 'fechar', contado: v } : { tipo: 'movimento', mov: 'retirada', valor: v, descricao: f.descricao }); recado('Guardado neste aparelho'); mostrar(); } }),
  });
}
