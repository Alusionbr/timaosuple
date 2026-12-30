// Peças usadas por todas as telas do painel.
class Seguro { constructor(s) { this.s = s; } toString() { return this.s; } }
const esc = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const parte = (v) => (v === null || v === undefined || v === false || v === true ? '' : v instanceof Seguro ? v.s : Array.isArray(v) ? v.map(parte).join('') : esc(v));
// h`...` escapa tudo o que entra; só o que também veio de h`` passa como HTML.
export const h = (t, ...v) => new Seguro(t.reduce((s, x, i) => s + x + (i < v.length ? parte(v[i]) : ''), ''));
export const cru = (s) => new Seguro(s); // só para SVG montado aqui dentro
export const $ = (s, e = document) => e.querySelector(s);
export const $$ = (s, e = document) => [...e.querySelectorAll(s)];
export const por = (el, html) => { el.innerHTML = String(html); };

const FUSO = 'America/Sao_Paulo';
export const reais = (c) => ((c || 0) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
// "1.234,56", "1234,56", "1234.56" e "89" viram centavos inteiros.
export const paraCentavos = (s) => { const t = String(s ?? '').replace(/[^\d,.-]/g, ''); if (!t) return 0; const n = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : /\.\d{3}$/.test(t) ? t.replace(/\./g, '') : t; return Math.round(Number(n) * 100) || 0; };
export const deCentavos = (c) => ((c ?? null) === null ? '' : (c / 100).toFixed(2).replace('.', ','));
export const diaDe = (t) => new Intl.DateTimeFormat('en-CA', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(t));
export const hoje = () => diaDe(Date.now());
export const somaDias = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
export const br = (d) => (d ? d.split('-').reverse().join('/') : '');
export const hora = (t) => new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: '2-digit', minute: '2-digit' }).format(new Date(t));
export const dataHora = (t) => new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(new Date(t));
export const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

// Chamada ao sistema. Sem internet, o erro sai com status 0 para a tela decidir o que fazer.
export { api } from './demo.js';

export function recado(msg, erro = false) {
  let el = $('#recado'); if (!el) { el = document.createElement('div'); el.id = 'recado'; el.setAttribute('role', 'status'); document.body.append(el); }
  el.textContent = msg; el.className = erro ? 'erro mostra' : 'mostra'; clearTimeout(el._t); el._t = setTimeout(() => { el.className = ''; }, erro ? 6000 : 3000);
}
// Roda uma ação com o botão travado, para ninguém clicar duas vezes.
export async function agir(botao, fn) {
  if (botao?.disabled) return; if (botao) botao.disabled = true;
  try { return await fn(); } catch (e) { recado(e.message + (e.detalhes ? ' ' + e.detalhes.join(' ') : ''), true); } finally { if (botao) botao.disabled = false; }
}
export const acao = (raiz, mapa) => raiz.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b || !raiz.contains(b)) return; const f = mapa[b.dataset.a]; if (f) { e.preventDefault(); agir(b.tagName === 'BUTTON' ? b : null, () => f(b.dataset, b)); } });

// Campos de formulário.
export const campo = (nome, rotulo, valor = '', o = {}) => h`<label class="campo${o.largo ? ' largo' : ''}"><span>${rotulo}</span>${o.area
  ? h`<textarea name="${nome}" rows="${o.linhas || 3}" maxlength="${o.max || 3000}">${valor}</textarea>`
  : h`<input name="${nome}" value="${valor ?? ''}" type="${o.tipo || 'text'}" ${o.dinheiro && 'inputmode=decimal'} ${o.numero && 'inputmode=numeric'} maxlength="${o.max || 200}" ${o.dica ? h`placeholder="${o.dica}"` : ''} ${o.req && 'required'} ${o.foco && 'autofocus'} ${o.auto ? h`autocomplete="${o.auto}"` : ''}>`}${o.ajuda ? h`<small>${o.ajuda}</small>` : ''}</label>`;
export const escolha = (nome, rotulo, opcoes, atual) => h`<label class="campo"><span>${rotulo}</span><select name="${nome}">${opcoes.map(([v, t]) => h`<option value="${v}" ${String(v) === String(atual ?? '') && 'selected'}>${t}</option>`)}</select></label>`;
export const marca = (nome, rotulo, ligado) => h`<label class="marca"><input type="checkbox" name="${nome}" ${ligado && 'checked'}> ${rotulo}</label>`;
export function lerForm(f) {
  const o = {}; for (const el of f.elements) { if (!el.name) continue; o[el.name] = el.type === 'checkbox' ? el.checked : el.value; } return o;
}
// Janela por cima da tela, com o formulário dentro.
export function janela({ titulo, corpo, botao = 'Salvar', salvar, extra = '', largo = false }) {
  const d = document.createElement('dialog'); d.className = largo ? 'largo' : '';
  por(d, h`<form method="dialog" class="pilha" novalidate><header class="linha"><h2>${titulo}</h2><button type="button" class="bt leve fechar" aria-label="Fechar">×</button></header><div class="corpo">${corpo}</div>
    <footer class="linha">${extra}<span class="cresce"></span><button type="button" class="bt leve fechar">Cancelar</button>${salvar ? h`<button class="bt" value="ok">${botao}</button>` : ''}</footer></form>`);
  document.body.append(d); d.showModal();
  const fechar = () => { d.close(); d.remove(); };
  $$('.fechar', d).forEach((b) => b.addEventListener('click', fechar));
  d.addEventListener('cancel', fechar);
  const f = $('form', d);
  f.addEventListener('submit', (e) => { e.preventDefault(); const bt = $('button[value=ok]', d); agir(bt, async () => { await salvar(lerForm(f), d); fechar(); }); });
  return { d, f, fechar };
}
export const vazio = (txt) => h`<p class="vazio">${txt}</p>`;
export const zap = (fone, texto) => `https://wa.me/55${String(fone || '').replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;
