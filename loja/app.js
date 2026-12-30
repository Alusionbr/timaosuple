{
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const R = (v) => brl.format(v);
const PIX = 0.05; // exemplo de desconto no Pix
const BY = new Map(PRODUTOS.map((p) => [p.id, p]));
const CATS = ['Creatina', 'Proteínas', 'Pré-treino', 'Hipercalóricos', 'Termogênicos', 'Vitaminas e minerais', 'Endurance e hidratação', 'Saúde e vitalidade', 'Pasta de amendoim', 'Snacks e acessórios', 'Exclusivos Timão'];
const VEND = ['24675254', '45262810', '45711511', '46078003', '26707836', '45263133', '10232233', '38316890', '43959454'];
const NOVOS = ['46266934', '46077874', '46077965', '46267039', '46158970', '46159036', '46012192', '46077907'];
const BAIRROS = [['Campo Grande', 7], ['Santíssimo', 10], ['Cosmos', 10], ['Inhoaíba', 10], ['Senador Vasconcelos', 12], ['Guaratiba', 15], ['Bangu', 15]];
const FRETE_GRATIS = 199;
const sac = new Map();
const st = { cat: '', marcas: new Set(), faixa: '', ordem: 'vendidos', q: '', passo: 1, receber: 'retirar', bairro: 'Campo Grande', pagar: 'pix', tab: { itens: new Map(), tela: 'loja' } };
try { for (const [id, q] of JSON.parse(localStorage.getItem('timao-proto-sacola') || '[]')) if (BY.has(id)) sac.set(id, q); } catch {}
try { const d = localStorage.getItem('timao-proto-dir'); if (d) document.body.dataset.dir = d; } catch {}
const qd = new URLSearchParams(location.search).get('dir'); if (qd === 'a' || qd === 'b') document.body.dataset.dir = qd;

const foto = (p, cls = '') => p.f ? `<img class="${cls}" src="../catalogo/fotos/${esc(p.f)}" alt="${esc(p.n)}" loading="lazy">` : '<span class="sem-foto">Foto a enviar</span>';
const pix = (v) => v * (1 - PIX);
const parc = (v) => v >= 100 ? `ou 3x de ${R(v / 3)} sem juros` : 'à vista no cartão';
const card = (p, tag = '') => `<article class="card">
 <a class="ph" href="#p-${p.id}">${tag ? `<span class="tag">${tag}</span>` : ''}${foto(p)}</a>
 <div class="bd"><span class="br">${esc(p.b || p.c)}</span><a class="nm" href="#p-${p.id}">${esc(p.n)}</a>
 <span class="pr">${R(p.p)}</span><span class="px">${R(pix(p.p))} no Pix</span>
 <button class="add" type="button" data-add="${p.id}">Adicionar à sacola</button></div></article>`;
const ico = {
 pix: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l9 9-9 9-9-9z"/><path d="M8 12l4-4 4 4-4 4z"/></svg>',
 loja: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l2-5h14l2 5"/><path d="M4 9v11h16V9"/><path d="M9 20v-6h6v6"/></svg>',
 moto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="5.5" cy="17" r="3"/><circle cx="18.5" cy="17" r="3"/><path d="M8.5 17h6l3-7h-5"/><path d="M14 6h3"/></svg>',
 cartao: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>'
};

function nav() {
 $('#navcats').innerHTML = ['Todos', ...CATS].map((c) => `<a href="#catalogo" data-cat="${c === 'Todos' ? '' : esc(c)}" class="${(st.cat || 'Todos') === c && location.hash === '#catalogo' ? 'on' : ''}">${esc(c)}</a>`).join('');
}

function inicio() {
 const h = BY.get('24675254');
 const tiles = [['Creatina', '46078003'], ['Proteínas', '45262810'], ['Pré-treino', '45263133'], ['Hipercalóricos', '10232233'], ['Termogênicos', '46077965'], ['Vitaminas e minerais', '38316890']];
 return `
 <section class="hero"><div class="wrap hgrid">
  <div><h1>Seu treino.<span>Seus resultados.</span></h1>
   <p class="sub">Creatinas, proteínas e pré-treinos das melhores marcas, com Pix na hora e retirada em Campo Grande.</p>
   <div class="ctas"><a class="b1" href="#catalogo">Ver produtos</a><a class="b2" href="#catalogo" data-cat="Creatina">Creatinas</a></div>
   <a class="hprod" href="#p-${h.id}">${foto(h)}<span><small>Destaque · ${esc(h.b)}</small><strong>${esc(h.n)}</strong><span class="pr">${R(h.p)}</span></span></a></div>
  <div class="helm-stage"><div class="helm" aria-hidden="true"><div class="shape base"></div><div class="shape rim"></div></div></div>
 </div></section>
 <section class="vant"><div class="wrap">
  <div>${ico.pix}Pix com confirmação na hora</div><div>${ico.loja}Retire hoje na loja</div>
  <div>${ico.moto}Entrega em Campo Grande e região</div><div>${ico.cartao}Parcele no cartão</div>
 </div></section>
 <section class="sec"><div class="wrap">
  <div class="shead"><h2>Mais vendidos</h2><div class="navs"><button type="button" data-rolar="-1" aria-label="Anteriores">‹</button><button type="button" data-rolar="1" aria-label="Próximos">›</button></div></div>
  <div class="row" id="vend">${VEND.map((id) => card(BY.get(id), 'Top')).join('')}</div>
 </div></section>
 <section class="sec alt"><div class="wrap">
  <div class="shead"><h2>Compre por objetivo</h2><a href="#catalogo">Ver todas as categorias</a></div>
  <div class="tiles">${tiles.map(([c, id]) => `<a class="tile" href="#catalogo" data-cat="${esc(c)}"><h3>${esc(c)}</h3><span class="ct">${PRODUTOS.filter((p) => p.c === c).length} produtos</span>${foto(BY.get(id))}</a>`).join('')}</div>
 </div></section>
 <section class="sec"><div class="wrap">${kit()}</div></section>
 <section class="sec alt"><div class="wrap">
  <div class="shead"><h2>Chegaram agora</h2><a href="#catalogo">Ver lançamentos</a></div>
  <div class="grid">${NOVOS.map((id) => card(BY.get(id), 'Novo')).join('')}</div>
 </div></section>
 <section class="sec"><div class="wrap">
  <div class="shead"><h2>Marcas que você encontra aqui</h2></div>
  <div class="marcas">${[...new Set(PRODUTOS.map((p) => p.b).filter(Boolean))].map((b) => `<span>${esc(b)}</span>`).join('')}</div>
 </div></section>
 <section class="sec alt"><div class="wrap pontos">
  <div><h2>Compre agora, receba hoje</h2><p class="muted">Pague no Pix ou no cartão e escolha como prefere receber.</p>
   <ol><li><span><b>Retire na loja</b><br><span class="muted">Pronto para retirada logo depois da confirmação do pagamento.</span></span></li><li><span><b>Receba em casa</b><br><span class="muted">Entrega em Campo Grande e bairros vizinhos, no mesmo dia.</span></span></li><li><span><b>Fale com a loja</b><br><span class="muted">Tire dúvidas sobre o produto pelo WhatsApp antes de comprar.</span></span></li></ol>
   <p style="margin-top:18px"><a class="b1" href="#catalogo">Escolher produtos</a></p></div>
  <div class="helm-stage" style="height:340px" aria-hidden="true"><div class="helm" style="inset:0"><div class="shape base"></div><div class="shape rim"></div></div></div>
 </div></section>`;
}

function kit() {
 const ids = ['24675254', '45262810', '43959454'];
 const ps = ids.map((id) => BY.get(id));
 const tot = ps.reduce((s, p) => s + p.p, 0);
 return `<div class="kit"><div class="imgs">${ps.map((p) => foto(p)).join('')}</div>
 <div><h2>Kit Força Timão</h2><ul>${ps.map((p) => `<li>${esc(p.n)}</li>`).join('')}</ul>
 <div class="tot">${R(tot * 0.9)} <small style="font-size:18px;text-decoration:line-through;opacity:.6">${R(tot)}</small></div>
 <p class="note">Kit e desconto de exemplo, para o cliente definir.</p>
 <div class="ctas" style="margin-top:12px"><button class="b1" type="button" data-kit="${ids.join(',')}">Levar o kit</button></div></div></div>`;
}

function lista() {
 const marcas = [...new Set(PRODUTOS.map((p) => p.b).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
 const faixas = [['', 'Qualquer preço'], ['0-50', 'Até R$ 50'], ['50-100', 'R$ 50 a R$ 100'], ['100-999', 'Acima de R$ 100']];
 return `<section class="sec"><div class="wrap">
 <div class="crumb"><a href="#inicio">Início</a> › ${esc(st.cat || 'Todos os produtos')}</div>
 <div class="cat-l"><aside class="filtros" aria-label="Filtros">
  <h4>Categoria</h4>${['', ...CATS].map((c) => `<label><input type="radio" name="fc" value="${esc(c)}" ${st.cat === c ? 'checked' : ''}> ${esc(c || 'Todas')}</label>`).join('')}
  <h4>Marca</h4>${marcas.map((b) => `<label><input type="checkbox" name="fm" value="${esc(b)}" ${st.marcas.has(b) ? 'checked' : ''}> ${esc(b)}</label>`).join('')}
  <h4>Preço</h4>${faixas.map(([v, t]) => `<label><input type="radio" name="ff" value="${v}" ${st.faixa === v ? 'checked' : ''}> ${t}</label>`).join('')}
 </aside>
 <div><div class="tbar"><h1 style="font-size:clamp(32px,4vw,46px)">${esc(st.q ? `Busca: ${st.q}` : st.cat || 'Todos os produtos')}</h1>
  <label>Ordenar <select id="ordem">${[['vendidos', 'Mais vendidos'], ['menor', 'Menor preço'], ['maior', 'Maior preço'], ['az', 'Nome A a Z']].map(([v, t]) => `<option value="${v}" ${st.ordem === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
  <p class="muted" id="cont"></p><div class="grid" id="lista"></div></div>
 </div></div></section>`;
}

const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/wey/g, 'whey').replace(/creatin(a|e)?/g, 'creatin');
function filtrar() {
 const ws = norm(st.q).split(/\s+/).filter(Boolean);
 let ps = PRODUTOS.filter((p) => (!st.cat || p.c === st.cat) && (!st.marcas.size || st.marcas.has(p.b)) && ws.every((w) => norm(`${p.n} ${p.b} ${p.c}`).includes(w)));
 if (st.faixa) { const [a, b] = st.faixa.split('-').map(Number); ps = ps.filter((p) => p.p >= a && p.p < b); }
 const rank = (p) => { const i = VEND.indexOf(p.id); return i < 0 ? 99 : i; };
 ps.sort({ vendidos: (a, b) => rank(a) - rank(b), menor: (a, b) => a.p - b.p, maior: (a, b) => b.p - a.p, az: (a, b) => a.n.localeCompare(b.n, 'pt-BR') }[st.ordem]);
 $('#lista').innerHTML = ps.map((p) => card(p)).join('') || '<p>Nenhum produto encontrado. Tente outra palavra.</p>';
 $('#cont').textContent = ps.length === 1 ? '1 produto' : `${ps.length} produtos`;
}

function produto(id) {
 const p = BY.get(id) || BY.get('24675254');
 const junto = PRODUTOS.filter((x) => x.c === p.c && x.id !== p.id).slice(0, 4);
 return `<section class="sec"><div class="wrap">
 <div class="crumb"><a href="#inicio">Início</a> › <a href="#catalogo" data-cat="${esc(p.c)}">${esc(p.c)}</a> › ${esc(p.n)}</div>
 <div class="pp"><div class="pimg">${foto(p)}</div>
 <div class="pinfo"><h1>${esc(p.n)}</h1><div class="br">${esc(p.b || 'Marca a confirmar')} · ${esc(p.c)}</div>
  <div class="preco"><span class="big">${R(p.p)}</span><span class="pix">${R(pix(p.p))} no Pix (5% de desconto)</span><span class="muted">${parc(p.p)}</span></div>
  <div class="estq">Em estoque · retire hoje na loja</div>
  <div class="qbuy"><div class="qty"><button type="button" id="menos" aria-label="Diminuir">−</button><span id="qn">1</span><button type="button" id="mais" aria-label="Aumentar">+</button></div>
   <button class="b1" type="button" id="comprar" data-id="${p.id}">Adicionar à sacola</button></div>
  <div class="frete"><b>Receber em casa</b><label class="f"><span class="muted">Escolha o bairro</span><select id="bairro">${BAIRROS.map(([b, v]) => `<option value="${esc(b)}">${esc(b)} · ${R(v)}</option>`).join('')}</select></label>
   <span class="muted">Frete grátis acima de ${R(FRETE_GRATIS)}. Bairros e valores de exemplo.</span></div>
  <div class="tabs"><details open><summary>Descrição</summary><p class="muted">Descrição do fabricante a preencher com o cliente.</p></details>
   <details><summary>Informação nutricional</summary><p class="muted">Tabela copiada do rótulo do produto, a preencher.</p></details>
   <details><summary>Entrega e retirada</summary><p class="muted">Retirada na loja em Campo Grande após a confirmação do pagamento. Entrega local no mesmo dia para pedidos confirmados até o horário combinado com a loja.</p></details></div>
 </div></div>
 ${junto.length ? `<div class="shead" style="margin-top:44px"><h2>Combina com</h2></div><div class="grid">${junto.map((x) => card(x)).join('')}</div>` : ''}
 </div></section>`;
}

const tot = () => [...sac].reduce((s, [id, q]) => s + BY.get(id).p * q, 0);
const taxa = () => st.receber === 'retirar' || tot() >= FRETE_GRATIS ? 0 : (BAIRROS.find(([b]) => b === st.bairro) || BAIRROS[0])[1];
function salvar() { try { localStorage.setItem('timao-proto-sacola', JSON.stringify([...sac])); } catch {} $('#qtd').textContent = [...sac.values()].reduce((a, b) => a + b, 0); desenharSacola(); }
function add(id, q = 1) { sac.set(id, (sac.get(id) || 0) + q); salvar(); aviso('Adicionado à sacola'); }
function desenharSacola() {
 const its = [...sac];
 $('#its').innerHTML = its.length ? its.map(([id, q]) => { const p = BY.get(id); return `<div class="it">${foto(p)}<div><div class="nm">${esc(p.n)}</div><b>${R(p.p * q)}</b></div>
  <div class="qty"><button type="button" data-q="${id}" data-d="-1" aria-label="Diminuir">−</button><span>${q}</span><button type="button" data-q="${id}" data-d="1" aria-label="Aumentar">+</button></div></div>`; }).join('') : '<p class="muted" style="padding:20px 0">Sua sacola está vazia.</p>';
 const t = tot(), falta = Math.max(0, FRETE_GRATIS - t);
 $('#sacrod').innerHTML = its.length ? `<div class="muted">${falta ? `Faltam ${R(falta)} para o frete grátis` : 'Você ganhou frete grátis'}</div><div class="barra-frete"><i style="width:${Math.min(100, t / FRETE_GRATIS * 100)}%"></i></div>
  <div class="lin"><span>Subtotal</span><b>${R(t)}</b></div><div class="lin"><span>No Pix</span><b>${R(pix(t))}</b></div>
  <a class="b1" href="#finalizar" data-fechar style="justify-content:center">Finalizar compra</a>` : '';
}

function finalizar() {
 if (!sac.size) { sac.set('24675254', 1); sac.set('45262810', 1); salvar(); }
 const t = tot(), f = taxa(), desc = st.pagar === 'pix' ? t * PIX : 0;
 const passos = ['Seus dados', 'Receber', 'Pagar'].map((n, i) => `<span class="${st.passo >= i + 1 ? 'on' : ''}"><b>${i + 1}</b>${n}</span>`).join('');
 let corpo = '';
 if (st.passo === 1) corpo = `<div class="box"><h3>Seus dados</h3><p class="muted">Sem cadastro: só o necessário para avisar sobre o pedido.</p>
  <div class="f"><label for="nome">Nome completo</label><input id="nome" autocomplete="name"></div>
  <div class="f"><label for="tel">WhatsApp</label><input id="tel" inputmode="tel" autocomplete="tel" placeholder="(21) 9 0000-0000"></div>
  <div class="f"><label for="mail">E-mail</label><input id="mail" type="email" autocomplete="email"></div>
  <label style="display:flex;gap:8px;font-size:14px"><input type="checkbox" id="lgpd" checked style="width:18px;height:18px"> Aceito receber avisos do pedido. Seus dados seguem a política de privacidade.</label>
  <button class="b1" type="button" data-passo="2">Continuar</button></div>`;
 if (st.passo === 2) corpo = `<div class="box"><h3>Como quer receber?</h3><div class="ops">
  <button type="button" class="op" data-receber="retirar" aria-pressed="${st.receber === 'retirar'}"><b>Retirar na loja</b><span class="muted">Grátis · pronto em até 1 hora</span></button>
  <button type="button" class="op" data-receber="entregar" aria-pressed="${st.receber === 'entregar'}"><b>Receber em casa</b><span class="muted">Hoje, em Campo Grande e região</span></button></div>
  ${st.receber === 'entregar' ? `<div class="f"><label for="cep">CEP</label><input id="cep" inputmode="numeric" placeholder="00000-000"></div>
  <div class="f"><label for="bairro2">Bairro</label><select id="bairro2">${BAIRROS.map(([b, v]) => `<option ${st.bairro === b ? 'selected' : ''} value="${esc(b)}">${esc(b)} · ${R(v)}</option>`).join('')}</select></div>
  <div class="f"><label for="end">Rua, número e complemento</label><input id="end" autocomplete="street-address"></div>` : '<p class="muted">Endereço da loja e horário aparecem aqui.</p>'}
  <div class="ctas"><button class="b2" type="button" data-passo="1">Voltar</button><button class="b1" type="button" data-passo="3">Ir para o pagamento</button></div></div>`;
 if (st.passo === 3) corpo = `<div class="box"><h3>Pagamento</h3><div class="ops">
  <button type="button" class="op" data-pagar="pix" aria-pressed="${st.pagar === 'pix'}"><b>Pix</b><span class="muted">5% de desconto · confirma na hora</span></button>
  <button type="button" class="op" data-pagar="cartao" aria-pressed="${st.pagar === 'cartao'}"><b>Cartão de crédito</b><span class="muted">${parc(t)}</span></button></div>
  ${st.pagar === 'pix' ? '<div class="qr">O QR Code do Pix aparece aqui depois de confirmar, com o código copia e cola.</div><p class="muted">Os produtos ficam reservados por 15 minutos enquanto você paga.</p>' : '<p class="muted">Os dados do cartão são digitados no formulário seguro do Mercado Pago. A loja não guarda o número do cartão.</p>'}
  <div class="ctas"><button class="b2" type="button" data-passo="2">Voltar</button><button class="b1" type="button" data-passo="4">Confirmar pedido</button></div></div>`;
 if (st.passo === 4) corpo = `<div class="box ok"><div class="sel"></div><h3>Pedido TS-1024 recebido</h3><p>Você recebe a confirmação no WhatsApp e no e-mail assim que o pagamento for aprovado.</p><p class="aviso">Tela de demonstração: nenhum pagamento foi feito.</p><a class="b1" href="#inicio" data-reset>Voltar à loja</a></div>`;
 const resumo = `<aside class="box"><h3>Resumo</h3>${[...sac].map(([id, q]) => { const p = BY.get(id); return `<div class="lin"><span>${q}× ${esc(p.n)}</span><b>${R(p.p * q)}</b></div>`; }).join('')}
  <div class="lin"><span>Entrega</span><b>${st.receber === 'retirar' ? 'Retirada grátis' : f ? R(f) : 'Grátis'}</b></div>
  ${desc ? `<div class="lin"><span>Desconto no Pix</span><b>−${R(desc)}</b></div>` : ''}
  <div class="lin t"><span>Total</span><span>${R(t + f - desc)}</span></div></aside>`;
 return `<section class="sec"><div class="wrap"><h1 style="font-size:clamp(34px,4vw,48px);margin-bottom:16px">Finalizar compra</h1><div class="passos">${passos}</div><div class="ck">${corpo}${resumo}</div></div></section>`;
}

function render() {
 const h = location.hash.slice(1) || 'inicio';
 let html;
 if (h.startsWith('p-')) html = produto(h.slice(2));
 else if (h === 'catalogo') html = lista();
 else if (h === 'finalizar') html = finalizar();
  else html = inicio();
 $('#app').innerHTML = html;
 if (h === 'catalogo') filtrar();
 nav();
}

function aviso(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => el.classList.remove('on'), 1800); }
function abrir(v) { $('#sacola').classList.toggle('on', v); $('#sacola').setAttribute('aria-hidden', String(!v)); }
let qn = 1;

document.addEventListener('click', (e) => {
 const t = e.target.closest('button,a');
 if (!t) return;
 const d = t.dataset;
 if (d.dir) { document.body.dataset.dir = d.dir; document.querySelectorAll('.proto [data-dir]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dir === d.dir))); try { localStorage.setItem('timao-proto-dir', d.dir); } catch {} }
 if ('cat' in d) { st.cat = d.cat; st.q = ''; if (location.hash === '#catalogo') render(); }
 if (d.add) add(d.add);
 if (d.kit) { d.kit.split(',').forEach((id) => add(id)); abrir(true); }
 if (d.q) { const n = (sac.get(d.q) || 0) + Number(d.d); n > 0 ? sac.set(d.q, n) : sac.delete(d.q); salvar(); if (location.hash === '#finalizar') render(); }
 if (d.rolar) { const r = $('#vend'); r.scrollBy({ left: Number(d.rolar) * r.clientWidth * 0.8, behavior: 'smooth' }); }
 if ('fechar' in d) abrir(false);
 if (t.id === 'abrir') abrir(true);
 if (t.id === 'mais' || t.id === 'menos') { qn = Math.max(1, qn + (t.id === 'mais' ? 1 : -1)); $('#qn').textContent = qn; }
 if (t.id === 'comprar') { add(d.id, qn); qn = 1; abrir(true); }
 if (d.passo) { st.passo = Number(d.passo); render(); scrollTo(0, 0); }
 if (d.receber) { st.receber = d.receber; render(); }
 if (d.pagar) { st.pagar = d.pagar; render(); }
 if ('reset' in d) { st.passo = 1; sac.clear(); salvar(); }
 if (d.tadd) { st.tab.itens.set(d.tadd, (st.tab.itens.get(d.tadd) || 0) + 1); render(); }
 if (d.tpag) { st.tab.tela = d.tpag === 'novo' ? 'loja' : d.tpag; if (d.tpag === 'novo') st.tab.itens.clear(); render(); }
 if ('entregue' in d) { aviso('Retirada registrada e estoque do ponto atualizado'); st.tab.tela = 'loja'; st.tab.itens.clear(); render(); }
});
document.addEventListener('change', (e) => {
 const t = e.target;
 if (t.name === 'fc') { st.cat = t.value; filtrar(); }
 if (t.name === 'fm') { t.checked ? st.marcas.add(t.value) : st.marcas.delete(t.value); filtrar(); }
 if (t.name === 'ff') { st.faixa = t.value; filtrar(); }
 if (t.id === 'ordem') { st.ordem = t.value; filtrar(); }
 if (t.id === 'bairro2') { st.bairro = t.value; render(); }
});
$('#busca').addEventListener('submit', (e) => { e.preventDefault(); st.q = $('#q').value.trim(); st.cat = ''; if (location.hash === '#catalogo') render(); else location.hash = 'catalogo'; });
addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false); });
addEventListener('hashchange', () => { render(); if (!location.hash.startsWith('#finalizar')) scrollTo(0, 0); });
document.querySelectorAll('.proto [data-dir]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.dir === document.body.dataset.dir)));
salvar();
render();
}
