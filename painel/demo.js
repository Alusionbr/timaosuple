// Demonstração do painel: as telas leem dados de exemplo e nada é gravado.
import DADOS from './dados-demo.js';

const dia=n=>new Date(Date.now()+n*86400000).toISOString().slice(0,10);
DADOS['/financeiro']=['Compra de whey','Recebimento extra','Motoboy'].map((descricao,i)=>({id:i+1,descricao,tipo:i===1?'receber':'pagar',valor:[84000,15000,6800][i],vencimento:dia(i*4-2),estado:i===2?'liquidada':'aberta',baixa:i===2?dia(-1):null,categoria:['Mercadoria','Outros','Frete'][i]}));
DADOS['/gateway']={provedor:'pagbank',teste:true,configurado:false,site:'https://timaosuplementos.com.br'};
DADOS['/historico']=['estoque › entrada · quantidade 6','venda nº 1080','vitrine'].map((evento,i)=>({id:3-i,evento,nome:i===1?'Lucas':'Dono da loja',em:Date.now()-i*3600000}));
Object.assign(DADOS['/ajustes'],{corrida:true,envio:true,tarifa_envio:2400});
DADOS['/fornecedores'].push({id:2,nome:'Atacado Exemplo',ativo:1});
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
    if(caminho.startsWith('/historico?')){
      const q=new URLSearchParams(caminho.split('?')[1]).get('q').toLowerCase();
      return DADOS['/historico'].filter(x=>(x.nome+x.evento).toLowerCase().includes(q));
    }
    const v = DADOS[caminho] ?? DADOS[caminho.split('?')[0]];
    if (v === undefined) throw erro('Esta parte não tem dados de exemplo na demonstração.', 404);
    return copia(v);
  }
  if (['/entrar', '/sair', '/primeiro-acesso'].includes(caminho)) return { ok: true };
  if(caminho.startsWith('/financeiro')){
    const id=Number(caminho.split('/')[2]);
    if(id)Object.assign(DADOS['/financeiro'].find(x=>x.id===id),{estado:corpo.estado,baixa:dia(0)});
    else DADOS['/financeiro'].push({...corpo,id:++numero,estado:'aberta'});
    DADOS['/historico'].unshift({id:++numero,nome:'Dono da loja',evento:'Financeiro · '+(corpo.estado||'nova conta'),em:Date.now()});
    return {demo:true};
  }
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
