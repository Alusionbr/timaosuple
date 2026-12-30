// O começo do site: título, produto em destaque, ordem dos blocos, banners e a ordem dos mais procurados.
import { h, por, api, br, acao, recado, janela, campo, marca, $ } from '../comum.js';
import { mostrar, S } from '../painel.js';

export async function tela(el) {
  const v = await api('/vitrine'), nomes = S.info.blocos;
  const prods = v.produtos.filter((p) => p.ativo);
  por(el, h`<div class="topo"><h1>Vitrine do site</h1><a class="bt leve" href="../loja/" target="_blank" rel="noopener">Ver o site</a></div>
    <div class="editor">
      <section class="folha"><div class="linha"><h2 class="cresce">Topo da página</h2><button type="button" class="bt leve mini pular" id="ver-previa">Ver prévia ↓</button></div><form class="pilha" id="topo">
        ${campo('titulo', 'Frase grande', v.titulo, { max: 90 })}${campo('frase', 'Frase de apoio', v.frase, { max: 200 })}
        <label class="campo"><span>Produto abaixo das vantagens</span><select name="destaque"><option value="">Escolha automática (o mais procurado)</option>${prods.map((p) => h`<option value="${p.id}" ${p.id === v.destaque && 'selected'}>${p.nome}</option>`)}</select></label>
        <h3>Seções da loja</h3><p class="fraco">Marque para exibir. Use as setas para mudar a ordem. Se faltar produto em uma seção, ela ficará oculta.</p><ul class="lista" id="blocos">${[...v.blocos, ...Object.keys(nomes).filter((k) => !v.blocos.includes(k))].map((k) => h`<li data-k="${k}">${marca('b_' + k, nomes[k], v.blocos.includes(k))}<span class="cresce"></span><button type="button" class="bt mini leve" data-sobe aria-label="Subir ${nomes[k]}">↑</button><button type="button" class="bt mini leve" data-desce aria-label="Descer ${nomes[k]}">↓</button></li>`)}</ul>
        <button class="bt">Salvar vitrine</button></form></section>
      <section class="folha espelho">
        <div class="linha"><h2 class="cresce">Prévia ao vivo</h2>
        <button type="button" class="bt mini leve" data-tela="390" aria-pressed="true">Celular</button>
        <button type="button" class="bt mini leve" data-tela="1280" aria-pressed="false">Computador</button></div>
        <p class="fraco" id="estado-previa" role="status">Edite o topo e confira aqui antes de salvar.</p>
        <div class="moldura"><iframe title="Prévia da página inicial" src="../loja/?previa=1"></iframe></div>
        <button type="button" class="bt mini leve" id="voltar-topo">Ver o topo</button>
      </section>
    </div><div>
      <section class="folha"><div class="linha"><h2 class="cresce">Banners</h2><button class="bt mini" data-a="banner">Novo banner</button></div>
        ${v.banners.length ? h`<ul class="lista">${v.banners.map((b) => h`<li><span class="cresce"><b>${b.titulo}</b><br><small class="fraco">${b.inicio ? br(b.inicio) : 'já'} a ${b.fim ? br(b.fim) : 'sem fim'}${b.ativo ? '' : ' · desligado'}</small></span><button class="bt mini leve" data-a="banner" data-id="${b.id}">Editar</button></li>`)}</ul>` : h`<p class="vazio">Sem banners. O topo mostra a frase grande e o capacete.</p>`}</section>
    </div>
    <section class="folha"><h2>Ordem dos produtos no site</h2><p>As posições abaixo são salvas assim que você as altera.</p><p class="fraco">A ordem muda sozinha: vendas dos últimos 30 dias valem 5 pontos, cada vez que alguém põe no carrinho vale 2 e cada visita vale 1 (últimos 7 dias). Sem estoque vai para o fim. Você pode fixar um produto no topo ou tirar ele da ordem automática.</p>
      <div class="rolar"><table><thead><tr><th>Produto</th><th class="n">Pontos</th><th class="n">Vendas 30 dias</th><th class="n">Carrinho 7 dias</th><th class="n">Visitas 7 dias</th><th>Fixar no topo</th><th>Fora da ordem</th></tr></thead><tbody>
      ${prods.map((p) => h`<tr><td>${p.nome}</td><td class="n forte">${p.nota}</td><td class="n">${p.vendas30}</td><td class="n">${p.carrinho7}</td><td class="n">${p.vistas7}</td>
        <td><select data-fixo="${p.id}"><option value="0">Não</option>${[1, 2, 3, 4, 5, 6].map((n) => h`<option value="${n}" ${p.fixo === n && 'selected'}>${n}º</option>`)}</select></td><td><input type="checkbox" data-fora="${p.id}" ${p.fora_da_ordem && 'checked'}></td></tr>`)}</tbody></table></div></section>`);
  const f = $('#topo', el), ul = $('#blocos', el);
  ul.addEventListener('click', (e) => { const li = e.target.closest('li'); if (e.target.matches('[data-sobe]') && li.previousElementSibling) li.previousElementSibling.before(li); if (e.target.matches('[data-desce]') && li.nextElementSibling) li.nextElementSibling.after(li); });
  const quadro = $('iframe', el), moldura = $('.moldura', el);
  $('#ver-previa',el).onclick=()=>$('.espelho',el).scrollIntoView({block:'center'});
  let largura = 390;
  function ajustar() {
    const escala = Math.min(1, moldura.clientWidth / largura);
    quadro.style.width = largura + 'px';
    quadro.style.height = Math.ceil(moldura.clientHeight / escala) + 'px';
    quadro.style.transform = 'scale(' + escala + ')';
  }
  const tamanho = new ResizeObserver(() => {
    if (!quadro.isConnected) return tamanho.disconnect();
    ajustar();
  });
  tamanho.observe(moldura);
  function atualizar(foco = '') {
    const vitrine = {
      titulo: f.elements.titulo.value.trim(), frase: f.elements.frase.value.trim(),
      destaque: Number(f.elements.destaque.value) || null,
      blocos: [...ul.children].filter(li => $('input', li).checked).map(li => li.dataset.k)
    };
    quadro.contentWindow?.postMessage({tipo:'vitrine', vitrine, foco}, location.origin);
    return vitrine;
  }
  quadro.addEventListener('load', () => atualizar());
  atualizar();
  el.querySelectorAll('[data-tela]').forEach(bt => bt.onclick = () => {
    largura = Number(bt.dataset.tela);
    el.querySelectorAll('[data-tela]').forEach(b => b.setAttribute('aria-pressed', b === bt));
    ajustar(); atualizar();
  });
  $('#voltar-topo', el).onclick = () => atualizar();
  const estado = $('#estado-previa', el);
  function editar(e) {
    estado.textContent = 'Rascunho. Clique em Salvar vitrine para aplicar.';
    atualizar(e.target.closest('li')?.dataset.k || e.target.name);
  }
  f.addEventListener('input', editar);
  ul.addEventListener('click', e => { if(e.target.matches('button')) editar(e); });
  f.addEventListener('submit', async (e) => { e.preventDefault(); try { const r = await api('/vitrine', atualizar()); estado.textContent = r.demo ? 'Demonstração. Nada foi publicado.' : 'Vitrine salva.'; recado(estado.textContent); } catch (er) { recado(er.message, true); } });
  const ordem = async (id) => { try { await api('/vitrine/ordem', { produto_id: Number(id), fixo: Number(el.querySelector(`[data-fixo="${id}"]`).value), fora_da_ordem: el.querySelector(`[data-fora="${id}"]`).checked }); recado('Ordem salva'); quadro.src = quadro.src; } catch (er) { recado(er.message, true); } };
  el.querySelectorAll('[data-fixo]').forEach((s) => s.addEventListener('change', () => ordem(s.dataset.fixo)));
  el.querySelectorAll('[data-fora]').forEach((s) => s.addEventListener('change', () => ordem(s.dataset.fora)));
  acao(el, { banner: (d) => banner(v.banners.find((b) => b.id === Number(d.id))) });
}
function banner(b) {
  const x = b || { titulo: '', frase: '', botao: '', link: '#catalogo', imagem: '', inicio: '', fim: '', ordem: 0, ativo: 1 };
  const { d, fechar } = janela({ titulo: b ? 'Editar banner' : 'Novo banner', corpo: h`<p>Na loja, os banners ficam logo abaixo do produto em destaque, antes das seções. O de menor número aparece primeiro.</p>
    <div class="amostra-banner"><div><strong></strong><div></div></div><span></span></div>
    <div class="grade">${campo('titulo', 'Título', x.titulo, { req: true, max: 80, largo: true, dica: 'Semana da creatina' })}${campo('frase', 'Frase', x.frase, { max: 160, largo: true })}
    ${campo('botao', 'Texto do botão', x.botao, { max: 30, dica: 'Ver ofertas' })}${campo('link', 'Para onde o botão leva', x.link, { max: 200, dica: '#catalogo ou #p-123' })}
    ${campo('inicio', 'Começa em', x.inicio || '', { tipo: 'date' })}${campo('fim', 'Termina em', x.fim || '', { tipo: 'date' })}${campo('ordem', 'Ordem', x.ordem, { numero: true })}<div>${marca('ativo', 'Ligado', x.ativo)}</div></div>`,
    extra: b ? h`<button type="button" class="bt perigo mini" data-apagar>Apagar</button>` : '',
    salvar: async (f) => { await api(b ? `/banners/${b.id}` : '/banners', { ...f, inicio: f.inicio || null, fim: f.fim || null }); recado('Banner salvo'); mostrar(); } });
  function amostra() {
    const campos = $('form',d).elements;
    $('.amostra-banner strong',d).textContent = campos.titulo.value || 'Título do banner';
    $('.amostra-banner div div',d).textContent = campos.frase.value;
    $('.amostra-banner span',d).textContent = campos.botao.value;
  }
  d.addEventListener('input',amostra); amostra();
  d.querySelector('[data-apagar]')?.addEventListener('click', async () => { if (!confirm('Apagar este banner?')) return; await api(`/banners/${b.id}/apagar`, {}); fechar(); mostrar(); });
}
