// Loja online da Timão, ligada ao sistema: produtos, estoque, preços e pedidos vêm do mesmo lugar do balcão.


const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const R = (c) => brl.format((c || 0) / 100);
const norm = (s) => String(s).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/wey/g, 'whey').replace(/creatin(a|e)?/g, 'creatin');
const OBJ = { massa: 'Ganhar massa', emagrecer: 'Emagrecer', energia: 'Energia e treino', saude: 'Saúde e bem-estar' };

let D = null, PROD = [], BY = new Map(), VAR = new Map();
const demo = document.body.hasAttribute('data-demo');
const previa = parent !== window && new URLSearchParams(location.search).has('previa');
const favoritos = new Set();
try { for (const id of JSON.parse(localStorage.getItem('timao-favoritos') || '[]')) favoritos.add(id); } catch {}
const sac = new Map(); // variação → quantidade
const st = { cat: '', marcas: new Set(), faixa: '', ordem: 'procurados', q: '', passo: 1, receber: 'retirada', bairro: '', pagar: 'pix', dados: {}, objetivo: '' };
const qd = new URLSearchParams(location.search).get('dir'); if (qd === 'a' || qd === 'b') document.body.dataset.dir = qd;

async function api(c, corpo) {
  if (demo) {
    if (c === '/loja') return (await fetch('./catalogo.json')).json();
    throw new Error('Demonstração. Nenhum dado foi enviado.');
  }
  const r = await fetch('/api' + c, corpo === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
  const j = await r.json().catch(() => null); if (!r.ok) throw new Error(j?.erro || 'Não deu certo agora. Tente de novo.'); return j;
}
// ---------- cliques: o que o cliente abre e põe na sacola ajuda a ordenar a loja ----------
let cliques = [];
const clicar = (id, tipo = 'vistas') => { cliques.push({ id, tipo }); if (cliques.length >= 20) enviarCliques(); };
function enviarCliques() { if (demo || previa || !cliques.length) return; const lista = cliques.splice(0); fetch('/api/cliques', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lista }), keepalive: true }).catch(() => {}); }
setInterval(enviarCliques, 8000); addEventListener('pagehide', enviarCliques);

// ---------- peças ----------
const fotoUrl = (f) => demo && f ? '../catalogo/' + f : (f ? (f.startsWith('/') ? f : '/' + f) : '');
const foto = (p, v, cls = '') => { const f = fotoUrl(v?.foto || p.foto); return f ? `<img class="${cls}" src="${esc(f)}" alt="${esc(p.nome)}" loading="lazy">` : '<span class="sem-foto">Foto em breve</span>'; };
const menor = (p) => p.variacoes.reduce((m, v) => (v.preco < m.preco ? v : m), p.variacoes[0]);
const temEstoque = (p) => p.variacoes.some((v) => v.disponivel > 0);
const pixDe = (c) => (D.loja.pix_desconto ? Math.round(c * (1 - D.loja.pix_desconto / 100)) : c);
const parc = (c) => { const n = Math.min(D.loja.parcelas_sem_juros || 1, Math.floor(c / 3000) || 1); return n > 1 ? `ou ${n}x de ${R(Math.ceil(c / n))} sem juros` : 'à vista no cartão'; };
const card = (p, tag = '') => { const v = menor(p), varios = p.variacoes.length > 1, sem = !temEstoque(p); return `<article class="card">
 <button class="favorito" type="button" data-fav="${p.id}" aria-label="Favoritar ${esc(p.nome)}" aria-pressed="${favoritos.has(p.id)}"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21 3.6 13A5.8 5.8 0 0 1 12 5a5.8 5.8 0 0 1 8.4 8Z"/></svg></button>
 <a class="ph" href="#p-${p.id}">${tag ? `<span class="tag">${tag}</span>` : v.promo ? '<span class="tag">Oferta</span>' : ''}${foto(p, p.variacoes[0])}</a>
 <div class="bd"><span class="br">${esc(p.marca || p.categoria)}</span><a class="nm" href="#p-${p.id}">${esc(p.nome)}</a>
 <span class="pr">${varios ? 'a partir de ' : ''}${R(v.preco)}${v.promo ? `<span class="de">${R(v.normal)}</span>` : ''}</span>${D.loja.pix_desconto ? `<span class="px">${R(pixDe(v.preco))} no Pix</span>` : `<span class="px">${parc(v.preco)}</span>`}
 ${sem ? '<a class="add" href="#p-' + p.id + '">Avise-me quando chegar</a>' : varios ? `<a class="add" href="#p-${p.id}">Escolher ${p.variacoes.length} opções</a>` : `<button class="add" type="button" data-add="${v.id}">Adicionar à sacola</button>`}</div></article>`; };
const ico = {
  pix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l9 9-9 9-9-9z"/><path d="M8 12l4-4 4 4-4 4z"/></svg>',
  loja: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>',
  moto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M8.5 17h6l3-7h-5"/><path d="M14 6h3"/></svg>',
  cartao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>',
};
const cats = () => [...new Set(PROD.map((p) => p.categoria).filter(Boolean))];
function nav() {
 const ordem = ['Creatina','Proteínas','Pré-treino','Hipercalóricos','Termogênicos','Vitaminas e minerais'];
 const lista = [...new Set([...ordem.filter(c=>cats().includes(c)), ...cats()])];
 $('#navcats').innerHTML = '<a href="#catalogo" data-cat=""><i aria-hidden="true"></i>Todas as categorias</a>' +
   lista.map(c=>`<a href="#catalogo" data-cat="${esc(c)}" class="${st.cat === c && location.hash === '#catalogo' ? 'on' : ''}">${esc(c)}</a>`).join('');
}
// ---------- páginas ----------
function inicio() {
  const V = D.vitrine, h = BY.get(V.destaque) || PROD.find(temEstoque) || PROD[0];
  const titulo = V.titulo || 'Supere seus limites.';
  const partes = titulo.match(/^(.+?[.!?]|Supere seus)\s+(.+)$/i);
  const L = D.loja;
  const blocos = { ofertas, mais: maisProcurados, lancamentos, kits, marcas };
  return `<section class="hero"><div class="wrap hgrid">
   <div class="chamada"><div class="assinatura"><i></i> Timão Suplementos</div>
   <h1 class="${titulo.length > 32 ? 'longo' : ''}">${esc(partes?.[1] || titulo)}${partes ? `<span>${esc(partes[2])}</span>` : ''}</h1>
   <p class="sub">${esc(V.frase || 'Suplementos para cada fase do seu treino. Retire na loja ou receba em Campo Grande e região.')}</p>
   <div class="ctas"><a class="b1" href="#catalogo" data-cat="">Ver produtos <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></a><a class="b2" href="#objetivo">Monte seu kit</a></div></div>
   <div class="helm-stage" aria-hidden="true"><div class="helm"><div class="shape base"></div><div class="shape rim"></div></div></div>
  </div></section>
  <section class="vant"><div class="wrap">
   <div>${ico.moto}<span>${L.entrega ? 'Entrega local' : 'Loja física'}<small>Campo Grande, RJ</small></span></div>
   <div>${ico.loja}<span>${L.retirada ? 'Retire na loja' : 'Atendimento'}<small>${L.retirada ? 'Sem pagar frete' : 'Tire suas dúvidas'}</small></span></div>
   <div>${ico.pix}<span>${L.pix_desconto ? L.pix_desconto+'% de desconto' : 'Pagamento via Pix'}<small>À vista no Pix</small></span></div>
   <div>${ico.cartao}<span>${L.parcelas>1 ? 'Até '+L.parcelas+'x no cartão' : 'Cartão de crédito'}<small>Pagamento online</small></span></div>
  </div></section>
  ${h ? `<a class="destaque wrap" href="#p-${h.id}">${foto(h,h.variacoes[0])}<b>Destaque</b><strong>${esc(h.nome)}</strong><span>${R(menor(h).preco)} →</span></a>` : ''}
  ${D.banners.length ? `<section class="sec"><div class="wrap banners">${D.banners.map((b) => `<div class="banner"><div><h2>${esc(b.titulo)}</h2>${b.frase ? `<p>${esc(b.frase)}</p>` : ''}</div>${b.botao ? `<a href="${esc(b.link || '#catalogo')}">${esc(b.botao)}</a>` : ''}</div>`).join('')}</div></section>` : ''}
 ${V.blocos.map((k, i) => (blocos[k] ? blocos[k](i % 2 ? 'alt' : '').replace('<section ', '<section data-bloco="'+k+'" ') : '')).join('')}`;
}
const sec = (cls, titulo, link, corpo) => `<section class="sec ${cls}"><div class="wrap"><div class="shead"><h2>${titulo}</h2>${link}</div>${corpo}</div></section>`;
const ofertas = (c) => { const l = PROD.filter((p) => p.variacoes.some((v) => v.promo) && temEstoque(p)).slice(0, 8); return l.length ? sec(c, 'Ofertas', '<a href="#catalogo">Ver tudo</a>', `<div class="grid">${l.map((p) => card(p, 'Oferta')).join('')}</div>`) : ''; };
const maisProcurados = (c) => sec(c, 'Mais procurados', '<div class="navs"><button type="button" data-rolar="-1" aria-label="Anteriores">‹</button><button type="button" data-rolar="1" aria-label="Próximos">›</button></div>', `<div class="row" id="vend">${PROD.filter(temEstoque).slice(0, 12).map((p) => card(p, 'Top')).join('')}</div>`);
const lancamentos = (c) => { const l = PROD.filter((p) => p.lancamento).slice(0, 8); return l.length ? sec(c, 'Chegaram agora', '', `<div class="grid">${l.map((p) => card(p, 'Novo')).join('')}</div>`) : ''; };
const kits = (c) => { const l = PROD.filter((p) => p.kit && temEstoque(p)).slice(0, 4); return l.length ? sec(c, 'Kits com preço fechado', '', `<div class="grid">${l.map((p) => card(p, 'Kit')).join('')}</div>`) : ''; };
const marcas = (c) => sec(c, 'Marcas que você encontra aqui', '', `<div class="marcas">${[...new Set(PROD.map((p) => p.marca).filter(Boolean))].map((b) => `<span>${esc(b)}</span>`).join('')}</div>`);

function objetivo() {
  const l = st.objetivo ? PROD.filter((p) => p.objetivo === st.objetivo && temEstoque(p)) : [];
  return `<section class="sec"><div class="wrap"><h1 style="font-size:clamp(32px,4vw,46px)">Monte seu kit</h1><p class="muted">Escolha o seu objetivo e veja o que a loja recomenda. Na dúvida, fale com a gente no WhatsApp.</p>
  <div class="objetivos">${Object.entries(OBJ).map(([k, n]) => `<button type="button" data-obj="${k}" aria-pressed="${st.objetivo === k}">${n}</button>`).join('')}</div>
  ${st.objetivo ? (l.length ? `<div class="grid" style="margin-top:20px">${l.map((p) => card(p)).join('')}</div>` : '<p class="muted" style="margin-top:16px">A loja ainda está montando as sugestões para esse objetivo.</p>') : ''}</div></section>`;
}
function lista() {
  const ms = [...new Set(PROD.map((p) => p.marca).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
  const faixas = [['', 'Qualquer preço'], ['0-5000', 'Até R$ 50'], ['5000-10000', 'R$ 50 a R$ 100'], ['10000-999999', 'Acima de R$ 100']];
  return `<section class="sec"><div class="wrap"><div class="crumb"><a href="#inicio">Início</a> › ${esc(st.cat || 'Todos os produtos')}</div>
 <div class="cat-l"><aside class="filtros" aria-label="Filtros">
  <h4>Categoria</h4>${['', ...cats()].map((c) => `<label><input type="radio" name="fc" value="${esc(c)}" ${st.cat === c ? 'checked' : ''}> ${esc(c || 'Todas')}</label>`).join('')}
  <h4>Marca</h4>${ms.map((b) => `<label><input type="checkbox" name="fm" value="${esc(b)}" ${st.marcas.has(b) ? 'checked' : ''}> ${esc(b)}</label>`).join('')}
  <h4>Preço</h4>${faixas.map(([v, t]) => `<label><input type="radio" name="ff" value="${v}" ${st.faixa === v ? 'checked' : ''}> ${t}</label>`).join('')}
 </aside><div><div class="tbar"><h1 style="font-size:clamp(32px,4vw,46px)">${esc(st.q ? `Busca: ${st.q}` : st.cat || 'Todos os produtos')}</h1>
  <label>Ordenar <select id="ordem">${[['procurados', 'Mais procurados'], ['menor', 'Menor preço'], ['maior', 'Maior preço'], ['az', 'Nome A a Z']].map(([v, t]) => `<option value="${v}" ${st.ordem === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <p class="muted" id="cont"></p><div class="grid" id="lista"></div></div></div></div></section>`;
}
function filtrar() {
  const ws = norm(st.q).split(/\s+/).filter(Boolean);
  let ps = PROD.filter((p) => (!st.cat || p.categoria === st.cat) && (!st.marcas.size || st.marcas.has(p.marca)) && ws.every((w) => norm(`${p.nome} ${p.marca} ${p.categoria} ${p.variacoes.map((v) => v.nome).join(' ')}`).includes(w)));
  if (st.faixa) { const [a, b] = st.faixa.split('-').map(Number); ps = ps.filter((p) => menor(p).preco >= a && menor(p).preco < b); }
  const pos = new Map(PROD.map((p, i) => [p.id, i]));
  ps.sort({ procurados: (a, b) => pos.get(a.id) - pos.get(b.id), menor: (a, b) => menor(a).preco - menor(b).preco, maior: (a, b) => menor(b).preco - menor(a).preco, az: (a, b) => a.nome.localeCompare(b.nome, 'pt-BR') }[st.ordem]);
  $('#lista').innerHTML = ps.map((p) => card(p)).join('') || '<p>Nenhum produto encontrado. Tente outra palavra.</p>';
  $('#cont').textContent = ps.length === 1 ? '1 produto' : `${ps.length} produtos`;
}
let escolhida = null, qn = 1;
function produto(id) {
  const p = BY.get(Number(id)); if (!p) return `<section class="sec"><div class="wrap"><p>Produto não encontrado. <a href="#catalogo">Ver todos</a></p></div></section>`;
  clicar(p.id);
  const v = p.variacoes.find((x) => x.id === escolhida) || p.variacoes.find((x) => x.disponivel > 0) || p.variacoes[0]; escolhida = v.id;
  const junto = PROD.filter((x) => x.categoria === p.categoria && x.id !== p.id && temEstoque(x)).slice(0, 4);
  const nutri = p.nutricional ? `<ul>${p.nutricional.split('\n').filter(Boolean).map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : '<p class="muted">Consulte o rótulo ou fale com a loja.</p>';
  return `<section class="sec"><div class="wrap">
 <div class="crumb"><a href="#inicio">Início</a> › <a href="#catalogo" data-cat="${esc(p.categoria)}">${esc(p.categoria)}</a> › ${esc(p.nome)}</div>
 <div class="pp"><div class="pimg">${foto(p, v)}</div>
 <div class="pinfo"><h1>${esc(p.nome)}</h1><div class="br">${esc(p.marca || '')}${p.marca ? ' · ' : ''}${esc(p.categoria)}</div>
  ${p.variacoes.length > 1 ? `<div class="vars" role="group" aria-label="Opções">${p.variacoes.map((x) => `<button type="button" data-var="${x.id}" aria-pressed="${x.id === v.id}" ${x.disponivel > 0 ? '' : 'title="Sem estoque"'}>${esc(x.nome || 'Único')}${x.disponivel > 0 ? '' : ' · esgotado'}</button>`).join('')}</div>` : ''}
  <div class="preco"><span class="big">${R(v.preco)}${v.promo ? `<span class="de">${R(v.normal)}</span>` : ''}</span>${D.loja.pix_desconto ? `<span class="pix">${R(pixDe(v.preco))} no Pix (${D.loja.pix_desconto}% de desconto)</span>` : ''}<span class="muted">${parc(v.preco)}</span></div>
  ${v.disponivel > 0 ? `<div class="estq">${v.disponivel <= 3 ? `Últimas ${v.disponivel} unidades` : 'Em estoque'}${D.loja.retirada ? ' · retire na loja' : ''}</div>
  <div class="qbuy"><div class="qty"><button type="button" id="menos" aria-label="Diminuir">−</button><span id="qn">${qn}</span><button type="button" id="mais" aria-label="Aumentar">+</button></div>
   <button class="b1" type="button" id="comprar" data-id="${v.id}">Adicionar à sacola</button></div>`
   : `<p class="esgotado">Esgotado no momento</p><form class="avise" id="avise" data-id="${v.id}"><b>Avise-me quando chegar</b><input name="nome" placeholder="Seu nome" required><input name="telefone" inputmode="tel" placeholder="WhatsApp com DDD" required><button class="b1">Quero ser avisado</button></form>`}
  ${D.loja.entrega && D.bairros.length ? `<div class="frete"><b>Delivery próprio</b><span class="muted">${D.bairros.map((b) => `${esc(b.nome)} ${R(b.taxa)}`).join(' · ')}</span>${D.loja.frete_gratis ? `<span class="muted">Entrega grátis acima de ${R(D.loja.frete_gratis)}.</span>` : ''}</div>` : ''}
  <div class="tabs"><details open><summary>Descrição</summary>${p.descricao ? `<p>${esc(p.descricao).replace(/\n/g, '<br>')}</p>` : '<p class="muted">Fale com a loja para saber mais sobre este produto.</p>'}</details>
   ${p.modo_uso ? `<details><summary>Modo de uso</summary><p>${esc(p.modo_uso).replace(/\n/g, '<br>')}</p></details>` : ''}
   <details><summary>Informação nutricional</summary>${nutri}</details>
   <details><summary>Entrega e retirada</summary><p class="muted">${D.loja.retirada ? 'Retirada na loja depois da confirmação do pagamento. ' : ''}${D.loja.entrega ? `Entrega em Campo Grande e região no mesmo dia para pedidos pagos até ${esc(D.loja.corte_entrega || 'o horário da loja')}.` : ''}</p></details></div>
 </div></div>
 ${junto.length ? `<div class="shead" style="margin-top:44px"><h2>Combina com</h2></div><div class="grid">${junto.map((x) => card(x)).join('')}</div>` : ''}
 </div></section>`;
}

// ---------- sacola ----------
const linha = (vid) => VAR.get(vid);
const subtotal = () => [...sac].reduce((s, [vid, q]) => s + (linha(vid)?.v.preco || 0) * q, 0);
function limparSacola() { for (const [vid, q] of sac) { const l = linha(vid); if (!l || l.v.disponivel <= 0) sac.delete(vid); else if (q > l.v.disponivel) sac.set(vid, l.v.disponivel); } }
function salvar() { try { localStorage.setItem('timao-sacola', JSON.stringify([...sac])); } catch {} $('#qtd').textContent = [...sac.values()].reduce((a, b) => a + b, 0); desenharSacola(); }
function add(vid, q = 1) {
  const l = linha(Number(vid)); if (!l) return;
  const n = (sac.get(l.v.id) || 0) + q;
  if (n > l.v.disponivel) { aviso(`Só temos ${l.v.disponivel} em estoque`); sac.set(l.v.id, l.v.disponivel); } else { sac.set(l.v.id, n); aviso('Adicionado à sacola'); }
  clicar(l.p.id, 'carrinho'); salvar();
}
function desenharSacola() {
  const its = [...sac].filter(([vid]) => linha(vid));
  $('#its').innerHTML = its.length ? its.map(([vid, q]) => { const { p, v } = linha(vid); return `<div class="it">${foto(p, v)}<div><div class="nm">${esc(p.nome)}${v.nome ? ` · ${esc(v.nome)}` : ''}</div><b>${R(v.preco * q)}</b></div>
  <div class="qty"><button type="button" data-q="${vid}" data-d="-1" aria-label="Diminuir">−</button><span>${q}</span><button type="button" data-q="${vid}" data-d="1" aria-label="Aumentar">+</button></div></div>`; }).join('') : '<p class="muted" style="padding:20px 0">Sua sacola está vazia.</p>';
  const t = subtotal(), fg = D.loja.frete_gratis, falta = fg ? Math.max(0, fg - t) : 0;
  $('#sacrod').innerHTML = its.length ? `${fg && D.loja.entrega ? `<div class="muted">${falta ? `Faltam ${R(falta)} para a entrega grátis` : 'Você ganhou entrega grátis'}</div><div class="barra-frete"><i style="width:${Math.min(100, (t / fg) * 100)}%"></i></div>` : ''}
  <div class="lin"><span>Subtotal</span><b>${R(t)}</b></div>${D.loja.pix_desconto ? `<div class="lin"><span>No Pix</span><b>${R(pixDe(t))}</b></div>` : ''}
  <a class="b1" href="#finalizar" data-fechar style="justify-content:center">Finalizar compra</a>` : '';
}

// ---------- finalizar ----------
function finalizar() {
  if (!sac.size) return `<section class="sec"><div class="wrap"><h1>Sua sacola está vazia</h1><p><a class="b1" href="#catalogo">Escolher produtos</a></p></div></section>`;
  const passos = ['Seus dados', 'Receber', 'Pagar'].map((n, i) => `<span class="${st.passo >= i + 1 ? 'on' : ''}"><b>${i + 1}</b>${n}</span>`).join('');
  const d = st.dados, t = subtotal(), taxa = st.receber==='envio'?D.loja.tarifa_envio:st.receber === 'entrega' ? ((D.loja.frete_gratis && t >= D.loja.frete_gratis) ? 0 : (D.bairros.find((b) => b.nome === st.bairro)?.taxa || 0)) : 0, desc = st.pagar === 'pix' ? t - pixDe(t) : 0;
  let corpo = '';
  if (st.passo === 1) corpo = `<form class="box" id="p1"><h3>Seus dados</h3><p class="muted">Sem cadastro: só o necessário para avisar sobre o pedido.</p>
  <div class="f"><label for="nome">Nome completo</label><input id="nome" name="nome" autocomplete="name" value="${esc(d.nome)}" required></div>
  <div class="f"><label for="tel">WhatsApp</label><input id="tel" name="telefone" inputmode="tel" autocomplete="tel" placeholder="(21) 9 0000-0000" value="${esc(d.telefone)}" required></div>
  <div class="f"><label for="mail">E-mail (opcional)</label><input id="mail" name="email" type="email" autocomplete="email" value="${esc(d.email)}"></div>
  <input name="site" tabindex="-1" autocomplete="off" style="position:absolute;left:-9999px" aria-hidden="true">
  <p class="aviso">Seus dados servem só para este pedido e para a loja falar com você sobre ele.</p><button class="b1">Continuar</button></form>`;
  if (st.passo === 2) corpo = `<form class="box" id="p2"><h3>Como quer receber?</h3><div class="ops">
  ${D.loja.retirada ? `<button type="button" class="op" data-receber="retirada" aria-pressed="${st.receber === 'retirada'}"><b>Retirar na loja</b><span class="muted">Grátis${D.loja.endereco ? ` · ${esc(D.loja.endereco)}` : ''}</span></button>` : ''}
  ${D.loja.entrega && D.bairros.length ? `<button type="button" class="op" data-receber="entrega" aria-pressed="${st.receber === 'entrega'}"><b>Delivery próprio</b><span class="muted">Campo Grande e região</span></button>` : ''}
  ${D.loja.corrida?['uber','99'].map(k=>`<button type="button" class="op" data-receber="${k}" aria-pressed="${st.receber===k}"><b>Vou chamar ${k==='uber'?'Uber':'99'}</b><span class="muted">Corrida paga por mim no aplicativo</span></button>`).join(''):''}
  ${D.loja.envio?`<button type="button" class="op" data-receber="envio" aria-pressed="${st.receber==='envio'}"><b>Envio</b><span class="muted">Frete fixo · ${R(D.loja.tarifa_envio)}</span></button>`:''}</div>
  ${['uber','99'].includes(st.receber)?`<p>Aguarde a loja confirmar que o pedido está pronto antes de chamar a corrida. Informe o motorista à loja. Retirada em ${esc(D.loja.endereco)}.</p>`:''}
  ${st.receber==='envio'?`<div class="f"><label for="cep">CEP</label><input id="cep" name="cep" value="${esc(d.cep)}" required pattern="[0-9]{5}-?[0-9]{3}" placeholder="00000-000"></div><div class="f"><label for="end">Rua, número, complemento, bairro, cidade e UF</label><input id="end" name="endereco" value="${esc(d.endereco)}" minlength="10" required></div>`:''}
  ${st.receber === 'entrega' ? `<div class="f"><label for="bairro2">Bairro</label><select id="bairro2" name="bairro">${D.bairros.map((b) => `<option ${st.bairro === b.nome ? 'selected' : ''} value="${esc(b.nome)}">${esc(b.nome)} · ${R(b.taxa)}</option>`).join('')}</select></div>
  <div class="f"><label for="end">Rua, número e complemento</label><input id="end" name="endereco" autocomplete="street-address" value="${esc(d.endereco)}" required></div>` : `<p class="muted">${esc(D.loja.horario || '')}</p>`}
  <div class="ctas"><button class="b2" type="button" data-passo="1">Voltar</button><button class="b1">Ir para o pagamento</button></div></form>`;
  if (st.passo === 3) corpo = `<div class="box"><h3>Pagamento</h3><div class="ops">
  <button type="button" class="op" data-pagar="pix" aria-pressed="${st.pagar === 'pix'}"><b>Pix</b><span class="muted">${D.loja.pix_desconto ? `${D.loja.pix_desconto}% de desconto · ` : ''}confirma rápido</span></button>
  <button type="button" class="op" data-pagar="cartao" aria-pressed="${st.pagar === 'cartao'}"><b>Cartão de crédito</b><span class="muted">${parc(t + taxa)}</span></button></div>
  <p class="muted">Os produtos ficam reservados por 15 minutos enquanto você paga.${st.pagar === 'cartao' ? ' Os dados do cartão são digitados na página segura do banco. A loja não vê nem guarda o número do cartão.' : ''}</p>
  <p class="erro-campo" id="erro"></p>
  <div class="ctas"><button class="b2" type="button" data-passo="2">Voltar</button><button class="b1" type="button" id="confirmar">${demo ? 'Simular pedido' : 'Confirmar pedido'}</button></div></div>`;
  const resumo = `<aside class="box"><h3>Resumo</h3>${[...sac].filter(([vid]) => linha(vid)).map(([vid, q]) => { const { p, v } = linha(vid); return `<div class="lin"><span>${q}× ${esc(p.nome)}${v.nome ? ` · ${esc(v.nome)}` : ''}</span><b>${R(v.preco * q)}</b></div>`; }).join('')}
  <div class="lin"><span>Entrega</span><b>${['uber','99'].includes(st.receber)?'Corrida por sua conta':st.receber === 'retirada' ? 'Retirada grátis' : taxa ? R(taxa) : 'Grátis'}</b></div>
  ${desc ? `<div class="lin"><span>Desconto no Pix</span><b>−${R(desc)}</b></div>` : ''}<div class="lin t"><span>Total</span><span>${R(t + taxa - desc)}</span></div></aside>`;
  return `<section class="sec"><div class="wrap"><h1 style="font-size:clamp(34px,4vw,48px);margin-bottom:16px">Finalizar compra</h1><div class="passos">${passos}</div><div class="ck">${corpo}${resumo}</div></div></section>`;
}
async function confirmar(bt) {
  if (demo) {
    scrollTo(0,0); sac.clear(); salvar(); st.passo=1; st.dados={};
    $('#app').innerHTML=sec('', 'Simulação concluída', '<a href="#inicio">Voltar à loja</a>', '<p>Nenhum pedido ou pagamento foi enviado.</p>');
    return;
  }
  bt.disabled = true; $('#erro').textContent = '';
  try {
    const r = await api('/pedido', { itens: [...sac].map(([variacao_id, qtd]) => ({ variacao_id, qtd })), cliente: { nome: st.dados.nome, telefone: st.dados.telefone, email: st.dados.email }, entrega: st.receber, cep:st.receber==='envio'?st.dados.cep:undefined, bairro: st.bairro, endereco: ['entrega','envio'].includes(st.receber)?st.dados.endereco:undefined, pagar: st.pagar, site: st.dados.site });
    if (r.aviso) { aviso(r.aviso); }
    if (!r.token) throw new Error('Não deu certo. Tente de novo.');
    try { localStorage.setItem('timao-ultimo-pedido', JSON.stringify(r)); } catch {}
    sac.clear(); salvar(); st.passo = 1;
    if (r.link) { location.href = r.link; return; }
    location.hash = 'pedido-' + r.token;
  } catch (e) { $('#erro').textContent = e.message; bt.disabled = false; await carregar(); }
}
// Acompanhamento do pedido: o cliente volta aqui depois de pagar.
let acompanhar = null;
async function pedido(token) {
  clearInterval(acompanhar);
  let p; try { p = await api('/pedido/' + encodeURIComponent(token)); } catch (e) { return `<section class="sec"><div class="wrap"><p>${esc(e.message)}</p></div></section>`; }
  let ult = {}; try { ult = JSON.parse(localStorage.getItem('timao-ultimo-pedido') || '{}'); } catch {}
  const pixAqui = !p.pago && p.situacao === 'aguardando' && ult.token === token && ult.pix;
  const qrSvg = pixAqui ? (await import('../painel/qr.js')).qrSvg : null;
  if (!p.pago && p.situacao === 'aguardando') acompanhar = setInterval(async () => { try { const n = await api('/pedido/' + encodeURIComponent(token)); if (n.situacao !== 'aguardando') { clearInterval(acompanhar); render(); } } catch {} }, 6000);
  const zap = D.loja.whatsapp ? `https://wa.me/55${D.loja.whatsapp}?text=${encodeURIComponent(`Oi! Fiz o pedido nº ${p.numero} no site.`)}` : '';
  return `<section class="sec"><div class="wrap"><div class="ck"><div class="box ${p.pago ? 'ok' : ''}">
   <h3>Pedido nº ${p.numero}</h3><p><span class="estado">${esc(p.rotulo)}</span></p>
   ${p.pago ? `<p>Pagamento confirmado. ${['envio','entrega'].includes(p.entrega) ? 'Seu pedido vai ser separado e sai para entrega.' : 'Seu pedido vai ser separado para retirada na loja.'}</p>` : ''}
   ${pixAqui ? `<div class="qrbox"><p>Pague ${R(p.total)} no Pix lendo o QR Code ou copiando o código.</p>${qrSvg(ult.pix)}<p class="copia" id="pixcod">${esc(ult.pix)}</p><button class="b2" type="button" data-copiar>Copiar código Pix</button>
     <p class="muted">Os produtos ficam reservados até ${p.expira ? new Date(p.expira).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) : '15 minutos'}. A loja confirma o pagamento e você vê aqui.</p></div>` : ''}
   ${!p.pago && p.situacao === 'aguardando' && !pixAqui ? (ult.token === token && ult.aviso ? `<p role="alert">${esc(ult.aviso)}</p>` : '<p>Estamos esperando a confirmação do pagamento. Esta página atualiza sozinha.</p>') : ''}
   ${p.situacao === 'expirado' ? '<p>O prazo para pagar terminou e a reserva foi liberada. Se você já pagou, fale com a loja.</p>' : ''}
   ${zap ? `<p><a class="b2" href="${zap}" target="_blank" rel="noopener">Falar com a loja no WhatsApp</a></p>` : ''}<p><a class="b1" href="#inicio">Voltar à loja</a></p></div>
   <aside class="box"><h3>Resumo</h3>${p.itens.map((i) => `<div class="lin"><span>${i.qtd}× ${esc(i.nome)}</span><b>${R(i.preco * i.qtd)}</b></div>`).join('')}
   ${p.desconto ? `<div class="lin"><span>Desconto no Pix</span><b>−${R(p.desconto)}</b></div>` : ''}<div class="lin"><span>Entrega</span><b>${['envio','entrega'].includes(p.entrega) ? (p.frete ? R(p.frete) : 'Grátis') : ['uber','99'].includes(p.entrega)?'Corrida por sua conta':'Retirada'}</b></div><div class="lin t"><span>Total</span><span>${R(p.total)}</span></div></aside></div></div></section>`;
}
function ajuda() {
  const L = D.loja;
  return `<section class="sec"><div class="wrap" style="max-width:760px"><h1>Entrega, retirada e trocas</h1>
  ${L.retirada ? `<h3>Retirada na loja</h3><p>${esc(L.endereco || 'Campo Grande, Rio de Janeiro')}. ${esc(L.horario || '')}</p>` : ''}
  ${L.entrega ? `<h3>Entrega</h3><p>Bairros atendidos: ${D.bairros.map((b) => `${esc(b.nome)} (${R(b.taxa)})`).join(', ') || 'consulte a loja'}.${L.frete_gratis ? ` Entrega grátis acima de ${R(L.frete_gratis)}.` : ''}</p>` : ''}
  <h3>Trocas e devoluções</h3><p>Pelo Código de Defesa do Consumidor, compras feitas pela internet podem ser desistidas em até 7 dias depois do recebimento. Fale com a loja para combinar a troca ou a devolução.</p>
  ${L.whatsapp ? `<p><a class="b1" href="https://wa.me/55${esc(L.whatsapp)}" target="_blank" rel="noopener">Falar no WhatsApp</a></p>` : ''}</div></section>`;
}

function render() {
  if (!D) return;
  clearInterval(acompanhar);
  const h = location.hash.slice(1) || 'inicio'; let html;
  if (h === 'favoritos') html = sec('', 'Meus favoritos', '<a href="#catalogo" data-cat="">Ver catálogo</a>', `<div class="grid">${PROD.filter(p=>favoritos.has(p.id)).map(p=>card(p)).join('') || '<p>Toque no coração de um produto para guardá-lo neste aparelho.</p>'}</div>`);
  else if (h.startsWith('p-')) html = produto(h.slice(2));
  else if (h === 'catalogo') html = lista();
  else if (h === 'finalizar') html = finalizar();
  else if (h === 'objetivo') html = objetivo();
  else if (h === 'ajuda') html = ajuda();
  else if (h.startsWith('pedido-')) { pedido(h.slice(7)).then((x) => { $('#app').innerHTML = x; }); nav(); return; }
  else html = inicio();
  $('#app').innerHTML = html;
  if (h === 'catalogo') filtrar();
  nav();
}
function aviso(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => el.classList.remove('on'), 1800); }
function abrir(v) { $('#sacola').classList.toggle('on', v); $('#sacola').setAttribute('aria-hidden', String(!v)); }

document.addEventListener('click', async (e) => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if (d.fav) {
    const id = Number(d.fav);
    if (favoritos.has(id)) favoritos.delete(id); else favoritos.add(id);
    try { localStorage.setItem('timao-favoritos', JSON.stringify([...favoritos])); } catch {}
    document.querySelectorAll(`[data-fav="${id}"]`).forEach(el=>el.setAttribute('aria-pressed',favoritos.has(id)));
    if(location.hash==='#favoritos') render();
  }
  if ('cat' in d) { st.marcas.clear(); st.faixa=''; $('#q').value=''; st.cat = d.cat; st.q = ''; if (location.hash === '#catalogo') render(); }
  if (d.add) add(d.add);
  if (d.var) { escolhida = Number(d.var); qn = 1; render(); }
  if (d.obj) { st.objetivo = d.obj; render(); }
  if (d.q) { const vid = Number(d.q), n = (sac.get(vid) || 0) + Number(d.d), l = linha(vid); if (n > 0) sac.set(vid, Math.min(n, l?.v.disponivel || n)); else sac.delete(vid); salvar(); if (location.hash === '#finalizar') render(); }
  if (d.rolar) { const r = $('#vend'); r?.scrollBy({ left: Number(d.rolar) * r.clientWidth * 0.8, behavior: 'smooth' }); }
  if ('fechar' in d) abrir(false);
  if (t.id === 'abrir') abrir(true);
  if (t.id === 'mais' || t.id === 'menos') { qn = Math.max(1, qn + (t.id === 'mais' ? 1 : -1)); $('#qn').textContent = qn; }
  if (t.id === 'comprar') { add(d.id, qn); qn = 1; abrir(true); }
  if (d.passo) { st.passo = Number(d.passo); render(); scrollTo(0, 0); }
  if (d.receber) { Object.assign(st.dados,Object.fromEntries(new FormData($('#p2')))); st.receber = d.receber; if (!st.bairro && D.bairros[0]) st.bairro = D.bairros[0].nome; render(); }
  if (d.pagar) { st.pagar = d.pagar; render(); }
  if (t.id === 'confirmar') confirmar(t);
  if ('copiar' in d) { try { await navigator.clipboard.writeText($('#pixcod').textContent); aviso('Código Pix copiado'); } catch { aviso('Selecione o código e copie'); } }
});
document.addEventListener('submit', async (e) => {
  const f = e.target; e.preventDefault();
  if (f.id === 'p1') { Object.assign(st.dados, Object.fromEntries(new FormData(f))); if (String(st.dados.telefone).replace(/\D/g, '').length < 10) return aviso('Coloque o WhatsApp com DDD'); st.passo = 2; if(!st.bairro && D.bairros.length) st.bairro=D.bairros[0].nome;
    st.receber = D.loja.retirada?'retirada':D.loja.entrega&&D.bairros.length?'entrega':D.loja.corrida?'uber':D.loja.envio?'envio':'';
    if(!st.receber){st.passo=1;return aviso('Consulte a loja sobre formas de entrega.')} render(); scrollTo(0, 0); }
  if (f.id === 'p2') { Object.assign(st.dados, Object.fromEntries(new FormData(f))); if (f.elements.bairro) st.bairro = f.elements.bairro.value; st.passo = 3; render(); scrollTo(0, 0); }
  if (f.id === 'avise') { try { await api('/avise', { variacao_id: Number(f.dataset.id), nome: f.elements.nome.value, telefone: f.elements.telefone.value }); f.outerHTML = '<p class="estq">Pronto! A loja avisa você no WhatsApp quando chegar.</p>'; } catch (er) { aviso(er.message); } }
  if (f.id === 'busca') { st.marcas.clear(); st.faixa=''; st.q = $('#q').value.trim(); st.cat = ''; if (location.hash === '#catalogo') render(); else location.hash = 'catalogo'; }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.name === 'fc') { st.cat = t.value; filtrar(); }
  if (t.name === 'fm') { t.checked ? st.marcas.add(t.value) : st.marcas.delete(t.value); filtrar(); }
  if (t.name === 'ff') { st.faixa = t.value; filtrar(); }
  if (t.id === 'ordem') { st.ordem = t.value; filtrar(); }
  if (t.id === 'bairro2') { st.bairro = t.value; Object.assign(st.dados, { endereco: $('#end')?.value || st.dados.endereco }); render(); }
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });
addEventListener('hashchange', () => { if (!location.hash.startsWith('#p-')) escolhida = null; render(); if (!location.hash.startsWith('#finalizar')) scrollTo(0, 0); });

async function carregar() {
  D = await api('/loja'); PROD = D.produtos; BY = new Map(PROD.map((p) => [p.id, p]));
  VAR = new Map(PROD.flatMap((p) => p.variacoes.map((v) => [v.id, { p, v }])));
  if (!previa) { limparSacola(); salvar(); }
  if (demo) Object.assign(D.loja,{envio:true,tarifa_envio:2400,corrida:true});
  if (demo && !previa) $('#aviso-loja').textContent = 'Demonstração  •  Compras simuladas  •  Use dados fictícios';
  const L = D.loja;
  $('#rod-end').textContent = [L.endereco, L.bairro, L.cidade].filter(Boolean).join(' · ') || 'Campo Grande · Rio de Janeiro';
  if (L.whatsapp) $('#rod-zap').href = `https://wa.me/55${L.whatsapp}`;
  $('#rod-fim').textContent = `${L.nome}${L.horario ? ' · ' + L.horario : ''}`;
}
try { for (const [vid, q] of JSON.parse(localStorage.getItem('timao-sacola') || '[]')) sac.set(Number(vid), q); } catch {}
// Só a janela do painel, na própria origem, pode enviar o rascunho.
let rascunho;
if (previa) {
  document.body.inert = true;
  addEventListener('message', e => {
    if (e.origin !== location.origin || e.source !== parent || e.data?.tipo !== 'vitrine') return;
    rascunho = e.data;
    if (D) espelhar();
  });
}
function espelhar() {
  if (!rascunho) return;
  D.vitrine = rascunho.vitrine;
  render();
  const alvo = [...document.querySelectorAll('[data-bloco]')].find(el=>el.dataset.bloco===rascunho.foco)
    || (rascunho.foco==='destaque' && $('.destaque'));
  if (alvo) alvo.scrollIntoView({block:'center',behavior:'instant'});
  else scrollTo({top:0,behavior:'instant'});
}
carregar().then(()=>{render(); if(previa) espelhar();}).catch((e) => { $('#app').innerHTML = `<section class="sec"><div class="wrap"><p>${esc(e.message)}</p><p><a class="b1" href="">Tentar de novo</a></p></div></section>`; });
// Preço e estoque atualizam a cada 2 minutos, sem mexer na página que o cliente está vendo.
if (!previa) setInterval(() => carregar().catch(() => {}), 120000);
