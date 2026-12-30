// Dados da loja, Pix, parcelas, entrega por bairro, equipe, senha e cópia de segurança.
import { h, por, api, reais, acao, recado, janela, campo, marca, lerForm, paraCentavos, deCentavos, $ } from '../comum.js';
import { S, dono, balcao, mostrar } from '../painel.js';

export async function tela(el) {
  if (!dono()) return pessoal(el);
  const [a, bairros, equipe] = await Promise.all([api('/ajustes'), api('/bairros'), api('/equipe')]);
  por(el, h`<div class="topo"><h1>Ajustes</h1></div>
    <form class="folha pilha" id="loja"><h2>Loja</h2><div class="grade">
      ${campo('nome', 'Nome', a.nome)}${campo('whatsapp', 'WhatsApp (com DDD)', a.whatsapp, { tipo: 'tel' })}${campo('telefone', 'Telefone', a.telefone, { tipo: 'tel' })}${campo('horario', 'Horário', a.horario, { dica: 'Seg a sex 9h às 19h' })}
      ${campo('endereco', 'Endereço', a.endereco, { largo: true })}${campo('instagram', 'Instagram', a.instagram, { dica: '@timaosuplementos' })}${campo('google', 'Link das avaliações no Google', a.google)}</div>
      <div class="linha"><h2 class="cresce">Pagamento</h2><a href="#/financeiro/gateway">Configurar o provedor →</a></div><div class="grade">${campo('pix_chave', 'Chave Pix da loja (balcão e site sem PagBank)', a.pix_chave)}${campo('pix_nome', 'Nome no Pix', a.pix_nome, { max: 25 })}
      ${campo('pix_desconto', 'Desconto no Pix (%)', a.pix_desconto, { numero: true })}${campo('parcelas', 'Parcelas no cartão (até)', a.parcelas, { numero: true })}${campo('parcelas_sem_juros', 'Sem juros (até)', a.parcelas_sem_juros, { numero: true })}</div>
      <p class="fraco pequeno">${S.info.pagamento ? `Pagamento online ligado: ${S.info.pagamento}.` : 'Pagamento online ainda não ligado. Os pedidos do site mostram o Pix da loja e você confirma em Pedidos depois de ver o dinheiro na conta.'}</p>
      <h2>Conferência de pedidos</h2>
      ${campo('limite_revisao','Exigir aprovação do dono a partir de (R$)',deCentavos(a.limite_revisao||0),{dinheiro:true})}
      <small>Zero desliga o limite por valor. Três ou mais pedidos em dez minutos no mesmo telefone também exigem conferência antes da separação.</small>
      <h2>Entrega</h2><div class="grade">${campo('frete_gratis', 'Entrega grátis a partir de', deCentavos(a.frete_gratis), { dinheiro: true })}${campo('corte_entrega', 'Pedido até que horas chega no mesmo dia', a.corte_entrega, { tipo: 'time' })}
      <div class="pilha">${marca('retirada', 'Retirada na loja', a.retirada)}${marca('entrega', 'Delivery próprio por bairro', a.entrega)}${marca('corrida','Cliente chama Uber ou 99',a.corrida)}${marca('envio','Envio com tarifa única',a.envio)}${campo('tarifa_envio','Frete de envio (R$)',deCentavos(a.tarifa_envio),{dinheiro:true})}<small>O frete grátis por valor mínimo vale só para delivery próprio. Ative envio apenas se a tarifa cobrir todos os destinos.</small></div></div>
      <button class="bt">Salvar ajustes da loja</button></form>
    <div class="dupla">
      <section class="folha"><div class="linha"><h2 class="cresce">Bairros atendidos</h2><button class="bt mini" data-a="bairro">Novo bairro</button></div>
        <ul class="lista">${bairros.map((b) => h`<li><span class="cresce">${b.nome}${b.ativo ? '' : ' (pausado)'}</span><span>${reais(b.taxa)}</span><button class="bt mini leve" data-a="bairro" data-id="${b.id}">Editar</button></li>`)}</ul></section>
      <section class="folha"><div class="linha"><h2 class="cresce">Equipe</h2><button class="bt mini" data-a="pessoa">Criar vendedor</button></div><p class="fraco">Cada vendedor entra com seu e-mail e senha. Defina o desconto permitido. Para suspender o acesso, toque em Editar e desmarque Tem acesso.</p>
        <ul class="lista">${equipe.map((u) => h`<li><span class="cresce">${u.nome}<br><small class="fraco">${u.email} · ${u.papel === 'dono' ? 'dono' : `vendedor, desconto até ${u.desconto_max}%`}${u.ativo ? '' : ' · sem acesso'}</small></span>${u.papel !== 'dono' ? h`<button class="bt mini leve" data-a="pessoa" data-id="${u.id}">Editar</button>` : ''}</li>`)}</ul></section>
    </div>
    <section class="folha"><h2>Cópia de segurança</h2><p class="fraco">Baixa um arquivo com tudo: produtos, estoque, vendas, clientes e fotos. Guarde fora do computador da loja, toda semana.</p><button class="bt leve" data-a="copia">Baixar cópia completa</button></section>`);
  pessoalBlocos(el);
  const f = $('#loja', el);
  f.addEventListener('submit', async (e) => { e.preventDefault(); const v = lerForm(f); try { await api('/ajustes', { ...v, limite_revisao:paraCentavos(v.limite_revisao), tarifa_envio:paraCentavos(v.tarifa_envio), frete_gratis: paraCentavos(v.frete_gratis), pix_desconto: Number(v.pix_desconto), parcelas: Number(v.parcelas), parcelas_sem_juros: Number(v.parcelas_sem_juros) }); recado('Ajustes salvos'); } catch (er) { recado(er.message, true); } });
  acao(el, {
    bairro: (d) => { const b = bairros.find((x) => x.id === Number(d.id)) || { nome: '', taxa: 0, ativo: 1 }; janela({ titulo: d.id ? b.nome : 'Novo bairro', corpo: h`${campo('nome', 'Bairro', b.nome, { req: true })}${campo('taxa', 'Taxa de entrega', deCentavos(b.taxa), { dinheiro: true })}${marca('ativo', 'Atendendo', b.ativo)}`, salvar: async (v) => { await api('/bairros', { id: d.id || undefined, nome: v.nome, taxa: paraCentavos(v.taxa), ativo: v.ativo }); mostrar(); } }); },
    pessoa: (d) => { const u = equipe.find((x) => x.id === Number(d.id)); janela({ titulo: u ? u.nome : 'Dar acesso a um vendedor', corpo: h`${u ? '' : campo('email', 'E-mail', '', { tipo: 'email', req: true })}${campo('nome', 'Nome', u?.nome || '', { req: true })}${campo('desconto_max', 'Desconto máximo que pode dar (%)', u?.desconto_max ?? 5, { numero: true })}${campo('senha', u ? 'Nova senha (vazio para manter)' : 'Senha inicial', '', { tipo: 'password', auto: 'new-password' })}${u ? marca('ativo', 'Tem acesso', u.ativo) : ''}`,
      salvar: async (v) => { await api(u ? `/equipe/${u.id}` : '/equipe', { ...v, desconto_max: Number(v.desconto_max) }); recado('Salvo'); mostrar(); } }); },
    copia: () => janela({ titulo: 'Baixar cópia completa', botao: 'Baixar', corpo: campo('senha', 'Confirme sua senha', '', { tipo: 'password', req: true, auto: 'current-password' }), salvar: async (v) => {
      const c = await api('/copia', v), url = URL.createObjectURL(new Blob([JSON.stringify(c)], { type: 'application/json' })), a2 = document.createElement('a');
      a2.href = url; a2.download = `timao-copia-${new Date().toISOString().slice(0, 10)}.json`; a2.click(); setTimeout(() => URL.revokeObjectURL(url), 5000); } }),
  });
}
function pessoal(el) { por(el, h`<div class="topo"><h1>Ajustes</h1></div>`); pessoalBlocos(el); }
function pessoalBlocos(el) {
  el.insertAdjacentHTML('beforeend', String(h`<section class="folha" id="pessoal"><h2>Sua conta e este aparelho</h2><div class="linha"><button class="bt leve" data-senha>Trocar minha senha</button><button class="bt leve" data-esquecer>${balcao.acesso() ? 'Tirar o PIN deste aparelho' : 'Este aparelho não tem PIN'}</button></div></section>`));
  $('#pessoal [data-senha]', el).addEventListener('click', () => janela({ titulo: 'Trocar senha', corpo: h`${campo('atual', 'Senha atual', '', { tipo: 'password', auto: 'current-password' })}${campo('nova', 'Nova senha', '', { tipo: 'password', auto: 'new-password' })}`, salvar: async (v) => { await api('/minha-senha', v); recado('Senha trocada. Entre de novo.'); location.reload(); } }));
  $('#pessoal [data-esquecer]', el).addEventListener('click', () => { if (balcao.acesso() && confirm('Tirar o PIN? Sem ele, este aparelho não vende sem internet.')) { balcao.esquecerAcesso(); recado('PIN removido'); mostrar(); } });
}
