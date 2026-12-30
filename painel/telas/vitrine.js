// O começo do site: título, produto em destaque, ordem dos blocos, banners e a ordem dos mais procurados.
import { h, por, api, br, acao, recado, janela, campo, marca, $ } from '../comum.js';
import { mostrar, S } from '../painel.js';

export async function tela(el) {
  const v = await api('/vitrine'), nomes = S.info.blocos;
  const prods = v.produtos.filter((p) => p.ativo);
  por(el, h`<div class="topo"><h1>Vitrine do site</h1><a class="bt leve" href="../loja/" target="_blank" rel="noopener">Ver o site</a></div>
    <div class="dupla">
      <section class="folha"><h2>Topo da página</h2><form class="pilha" id="topo">
        ${campo('titulo', 'Frase grande', v.titulo, { max: 90 })}${campo('frase', 'Frase de apoio', v.frase, { max: 200 })}
        <label class="campo"><span>Produto em destaque ao lado do capacete</span><select name="destaque"><option value="">Escolha automática (o mais procurado)</option>${prods.map((p) => h`<option value="${p.id}" ${p.id === v.destaque && 'selected'}>${p.nome}</option>`)}</select></label>
        <h3>Blocos da página inicial, na ordem</h3><ul class="lista" id="blocos">${[...v.blocos, ...Object.keys(nomes).filter((k) => !v.blocos.includes(k))].map((k) => h`<li data-k="${k}">${marca('b_' + k, nomes[k], v.blocos.includes(k))}<span class="cresce"></span><button type="button" class="bt mini leve" data-sobe>↑</button><button type="button" class="bt mini leve" data-desce>↓</button></li>`)}</ul>
        <button class="bt">Salvar topo</button></form></section>
      <section class="folha"><div class="linha"><h2 class="cresce">Banners</h2><button class="bt mini" data-a="banner">Novo banner</button></div>
        ${v.banners.length ? h`<ul class="lista">${v.banners.map((b) => h`<li><span class="cresce"><b>${b.titulo}</b><br><small class="fraco">${b.inicio ? br(b.inicio) : 'já'} a ${b.fim ? br(b.fim) : 'sem fim'}${b.ativo ? '' : ' · desligado'}</small></span><button class="bt mini leve" data-a="banner" data-id="${b.id}">Editar</button></li>`)}</ul>` : h`<p class="vazio">Sem banners. O topo mostra a frase grande e o capacete.</p>`}</section>
    </div>
    <section class="folha"><h2>Ordem dos produtos no site</h2><p class="fraco">A ordem muda sozinha: vendas dos últimos 30 dias valem 5 pontos, cada vez que alguém põe no carrinho vale 2 e cada visita vale 1 (últimos 7 dias). Sem estoque vai para o fim. Você pode fixar um produto no topo ou tirar ele da ordem automática.</p>
      <div class="rolar"><table><thead><tr><th>Produto</th><th class="n">Pontos</th><th class="n">Vendas 30 dias</th><th class="n">Carrinho 7 dias</th><th class="n">Visitas 7 dias</th><th>Fixar no topo</th><th>Fora da ordem</th></tr></thead><tbody>
      ${prods.slice(0, 80).map((p) => h`<tr><td>${p.nome}</td><td class="n forte">${p.nota}</td><td class="n">${p.vendas30}</td><td class="n">${p.carrinho7}</td><td class="n">${p.vistas7}</td>
        <td><select data-fixo="${p.id}"><option value="0">Não</option>${[1, 2, 3, 4, 5, 6].map((n) => h`<option value="${n}" ${p.fixo === n && 'selected'}>${n}º</option>`)}</select></td><td><input type="checkbox" data-fora="${p.id}" ${p.fora_da_ordem && 'checked'}></td></tr>`)}</tbody></table></div></section>`);
  const f = $('#topo', el), ul = $('#blocos', el);
  ul.addEventListener('click', (e) => { const li = e.target.closest('li'); if (e.target.matches('[data-sobe]') && li.previousElementSibling) li.previousElementSibling.before(li); if (e.target.matches('[data-desce]') && li.nextElementSibling) li.nextElementSibling.after(li); });
  f.addEventListener('submit', async (e) => { e.preventDefault(); try { await api('/vitrine', { titulo: f.elements.titulo.value, frase: f.elements.frase.value, destaque: f.elements.destaque.value || null, blocos: [...ul.children].filter((li) => li.querySelector('input').checked).map((li) => li.dataset.k) }); recado('Topo do site salvo'); } catch (er) { recado(er.message, true); } });
  const ordem = async (id) => { try { await api('/vitrine/ordem', { produto_id: Number(id), fixo: Number(el.querySelector(`[data-fixo="${id}"]`).value), fora_da_ordem: el.querySelector(`[data-fora="${id}"]`).checked }); recado('Ordem salva'); } catch (er) { recado(er.message, true); } };
  el.querySelectorAll('[data-fixo]').forEach((s) => s.addEventListener('change', () => ordem(s.dataset.fixo)));
  el.querySelectorAll('[data-fora]').forEach((s) => s.addEventListener('change', () => ordem(s.dataset.fora)));
  acao(el, { banner: (d) => banner(v.banners.find((b) => b.id === Number(d.id))) });
}
function banner(b) {
  const x = b || { titulo: '', frase: '', botao: '', link: '#catalogo', imagem: '', inicio: '', fim: '', ordem: 0, ativo: 1 };
  const { d, fechar } = janela({ titulo: b ? 'Editar banner' : 'Novo banner', corpo: h`<div class="grade">${campo('titulo', 'Título', x.titulo, { req: true, max: 80, largo: true, dica: 'Semana da creatina' })}${campo('frase', 'Frase', x.frase, { max: 160, largo: true })}
    ${campo('botao', 'Texto do botão', x.botao, { max: 30, dica: 'Ver ofertas' })}${campo('link', 'Para onde o botão leva', x.link, { max: 200, dica: '#catalogo ou #p-123' })}
    ${campo('inicio', 'Começa em', x.inicio || '', { tipo: 'date' })}${campo('fim', 'Termina em', x.fim || '', { tipo: 'date' })}${campo('ordem', 'Ordem', x.ordem, { numero: true })}<div>${marca('ativo', 'Ligado', x.ativo)}</div></div>`,
    extra: b ? h`<button type="button" class="bt perigo mini" data-apagar>Apagar</button>` : '',
    salvar: async (f) => { await api(b ? `/banners/${b.id}` : '/banners', { ...f, inicio: f.inicio || null, fim: f.fim || null }); recado('Banner salvo'); mostrar(); } });
  d.querySelector('[data-apagar]')?.addEventListener('click', async () => { if (!confirm('Apagar este banner?')) return; await api(`/banners/${b.id}/apagar`, {}); fechar(); mostrar(); });
}
