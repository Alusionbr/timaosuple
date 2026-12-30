// Demonstração do painel: as telas leem dados de exemplo e nada é gravado.
import DADOS from './dados-demo.js';

let numero = 1100;
const espera = () => new Promise((r) => setTimeout(r, 150));
const copia = (v) => JSON.parse(JSON.stringify(v));
let aviso;
function avisar() {
  clearTimeout(aviso);
  aviso = setTimeout(() => {
    let el = document.querySelector('#recado'); if (!el) { el = document.createElement('div'); el.id = 'recado'; el.setAttribute('role', 'status'); document.body.append(el); }
    el.textContent = 'Demonstração: nada foi salvo.'; el.className = 'mostra'; clearTimeout(el._t); el._t = setTimeout(() => { el.className = ''; }, 2500);
  }, 3100);
}
const erro = (msg, status = 409) => Object.assign(new Error(msg), { status });

export async function api(caminho, corpo) {
  await espera();
  if (corpo === undefined) {
    const v = DADOS[caminho] ?? DADOS[caminho.split('?')[0]];
    if (v === undefined) throw erro('Esta parte não tem dados de exemplo na demonstração.', 404);
    return copia(v);
  }
  if (['/entrar', '/sair', '/primeiro-acesso'].includes(caminho)) return { ok: true };
  if (caminho === '/vitrine') return {demo:true};
  if (caminho === '/copia') throw erro('Na demonstração não há cópia de segurança para baixar.');
  if (caminho !== '/balcao/sincronizar') avisar();
  // A lista muda apenas em memória, até a aba ser recarregada. Nunca retenha a senha.
  const alteracao = caminho.match(/^\/(fornecedores|equipe)(?:\/(\d+))?$/);
  if (alteracao) {
    const lista = DADOS['/'+alteracao[1]];
    const id = Number(alteracao[2]) || Math.max(0,...lista.map(x=>x.id))+1;
    const item=lista.find(x=>x.id===id);
    const {senha, ...dados} = corpo;
    if(item) Object.assign(item,dados);
    else lista.push({id,ativo:1,papel:'vendedor',...dados});
    return {id};
  }
  if (caminho === '/vendas') {
    const total = (corpo.itens || []).reduce((t, x) => t + x.qtd * x.preco, 0) - (corpo.desconto || 0);
    return { id: 0, numero: ++numero, total, troco: corpo.recebido ? Math.max(0, corpo.recebido - total) : 0 };
  }
  if (/\/devolver$/.test(caminho)) return { valor: 0 };
  if (caminho === '/estoque/importar') return { produtos: 0, variacoes: 0 };
  if (caminho === '/imagens') return { nome: '' };
  if (caminho === '/balcao/sincronizar') return { resultados: (corpo.operacoes || []).map((o) => ({ id_local: o.id_local, repetida: true })) };
  return { ok: true, id: 0, falta: false };
}
