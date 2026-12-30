import { h, por, api, reais, br, hoje, somaDias, $, campo, escolha, janela, paraCentavos, recado, dataHora } from '../comum.js';
import { mostrar, S } from '../painel.js';

const abas=[['contas','Fluxo de caixa'],['comparar','Comparar preços'],['historico','Histórico'],['gateway','Pagamento online']];
const numero=(titulo,valor,classe='')=>h`<div class="cartao"><div class="rot">${titulo}</div><div class="num ${classe}">${reais(valor)}</div></div>`;
export async function tela(el,[aba='contas',de=somaDias(hoje(),-29),ate=hoje()]){
  por(el,h`<div class="topo"><h1>Financeiro</h1><a class="bt leve mini" href="#/relatorios">Relatório de vendas</a></div>
    <nav class="abas">${abas.map(([k,t])=>h`<a class="${k===aba?'ativo':''}" href="#/financeiro/${k}">${t}</a>`)}</nav><div id="gestao"></div>`);
  const g=$('#gestao',el);
  if(aba==='historico') return historico(g);
  if(aba==='comparar') return comparar(g);
  if(aba==='gateway') return gateway(g);
  const [contas,r,forns]=await Promise.all([api('/financeiro'),api('/relatorios?de='+encodeURIComponent(de)+'&ate='+encodeURIComponent(ate)),api('/fornecedores')]);
  const aberto=x=>x.estado==='aberta';
  const soma=(tipo,teste)=>contas.filter(x=>x.tipo===tipo && teste(x)).reduce((a,x)=>a+x.valor,0);
  const pago=x=>x.estado==='liquidada' && x.baixa>=de && x.baixa<=ate;
  const saidas=soma('pagar',pago), entradas=soma('receber',pago);
  const fornecedor=x=>forns.find(f=>f.id===x.fornecedor_id)?.nome;
  por(g,h`<section class="folha"><form class="linha" id="periodo">${campo('de','De',de,{tipo:'date'})}${campo('ate','Até',ate,{tipo:'date'})}<button class="bt leve">Aplicar</button></form>
    <p class="fraco">Vendas pagas pela data da venda, menos devoluções, mais recebimentos extras e menos contas pagas. Não inclui saldo inicial nem conciliação bancária.</p>
    <div class="cartoes">${numero('Vendas líquidas',r.total)}${numero('Outras entradas',entradas)}${numero('Saídas',saidas)}${numero('Movimento estimado',r.total+entradas-saidas)}</div>
    <p>Margem bruta dos produtos: ${reais(r.lucro_bruto)} · Custo vendido: ${reais(r.custo)}</p></section>
    <section class="folha"><div class="topo"><h2>Contas de todos os períodos</h2><button class="bt" id="nova">Novo lançamento</button></div>
    <div class="cartoes">${numero('A receber',soma('receber',aberto))}${numero('A pagar',soma('pagar',aberto))}${numero('Pagamentos em atraso',soma('pagar',x=>aberto(x)&&x.vencimento<hoje()))}</div>
    <div class="grade">${escolha('filtro','Mostrar',[['aberta','Em aberto'],['atraso','Vencidas'],['liquidada','Liquidadas'],['cancelada','Canceladas'],['','Todas']])}${campo('busca','Buscar conta ou fornecedor','')}</div>
    <ul class="lista" id="contas"></ul></section>`);
  $('#periodo',g).onsubmit=e=>{e.preventDefault();const f=e.target.elements;location.hash='/financeiro/contas/'+f.de.value+'/'+f.ate.value};
  $('#nova',g).onclick=()=>janela({titulo:'Novo lançamento',corpo:h`<p>Use para despesas e receitas extras. As vendas já entram automaticamente. Lance as compras de mercadoria aqui para controlar o pagamento.</p>
    ${escolha('tipo','Tipo',[['pagar','A pagar'],['receber','A receber']])}
    ${campo('descricao','Descrição','',{req:true})}${campo('valor','Valor em reais','',{dinheiro:true})}${campo('vencimento','Vencimento',hoje(),{tipo:'date'})}
    ${escolha('categoria','Categoria',['Mercadoria','Frete','Aluguel','Equipe','Impostos','Taxas do banco','Outros'].map(c=>[c,c]))}
    ${escolha('fornecedor_id','Fornecedor',[['','Sem fornecedor'],...forns.filter(f=>f.ativo).map(f=>[f.id,f.nome])])}`,
    salvar:async v=>{await api('/financeiro',{...v,valor:paraCentavos(v.valor),fornecedor_id:Number(v.fornecedor_id)||null});mostrar()}});
  const lista=$('#contas',g), busca=$('[name=busca]',g), filtro=$('[name=filtro]',g);
  function desenhar(){
    const linhas=contas.filter(x=>(!filtro.value || (filtro.value==='atraso'?aberto(x)&&x.vencimento<hoje():x.estado===filtro.value)) && [x.descricao,x.categoria,fornecedor(x)].join(' ').toLowerCase().includes(busca.value.toLowerCase()));
    por(lista,h`${linhas.map(x=>h`<li><span class="cresce"><b>${x.descricao}</b> · ${x.categoria}<br>${fornecedor(x)} <small class="${aberto(x)&&x.vencimento<hoje()?'ruim':'fraco'}">Vence em ${br(x.vencimento)} · ${x.estado} ${br(x.baixa)}</small></span>
    <strong>${x.tipo==='pagar'?'−':'+'} ${reais(x.valor)}</strong>${aberto(x)?h`<button class="bt mini" data-id="${x.id}" data-estado="liquidada">${x.tipo==='pagar'?'Paguei':'Recebi'}</button><button class="bt leve mini" data-id="${x.id}" data-estado="cancelada">Cancelar</button>`:''}</li>`)}
    ${!linhas.length?'Nenhum lançamento nesta seleção.':''}`);
  }
  busca.oninput=filtro.onchange=desenhar; desenhar();
  lista.onclick=async e=>{
    const {id,estado}=e.target.dataset;
    if(!id || !confirm('Marcar a conta como '+estado+'? Isso não movimenta dinheiro no banco.'))return;
    try{await api('/financeiro/'+id,{estado});mostrar()}catch(err){recado(err.message,true)}
  };
}

async function comparar(g){
  const [lotes,forns,produtos]=await Promise.all([api('/compras'),api('/fornecedores'),api('/produtos')]);
  const vars=produtos.filter(p=>!p.kit).flatMap(p=>p.variacoes.map(v=>[v.id,p.nome+' '+v.nome]));
  const opcoes=[...new Map([...lotes.map(l=>[l.variacao_id,l.produto+' '+l.variacao]),...vars])];
  por(g,h`<section class="folha"><h2>Qual fornecedor compensa?</h2>
    <p class="fraco">Compare a mesma variação. O custo por unidade inclui o frete dividido pela quantidade. As simulações duram até trocar de produto.</p>
    ${escolha('produto','Produto e variação',opcoes)}<p><a href="#/estoque/fornecedores">Cadastrar fornecedor</a></p>
    <div id="cotacoes"></div><div id="resultado"></div></section>`);
  const produto=$('[name=produto]',g),cot=$('#cotacoes',g);
  function iniciar(){
    por(cot,h`${forns.filter(f=>f.ativo).map(f=>{
      const l=lotes.find(i=>i.variacao_id===Number(produto.value)&&i.fornecedor_id===f.id);
      return h`<fieldset><legend>${f.nome}</legend><small>${l?'Última compra em '+dataHora(l.em)+' · '+reais(l.custo):'Sem compra nas últimas 500 entradas'}</small>
        <div class="grade">${campo('custo','Unitário (R$)',l?(l.custo/100).toFixed(2).replace('.',','):'',{dinheiro:true})}${campo('qtd','Unidades',1,{numero:true})}${campo('frete','Frete total (R$)','0',{dinheiro:true})}</div></fieldset>`;
    })}`);
    calcular();
  }
  function calcular(){
    const ranking=[...cot.querySelectorAll('fieldset')].flatMap(f=>{
      const valor=n=>$('[name='+n+']',f).value;
      const qtd=Number(valor('qtd')), custo=paraCentavos(valor('custo')),frete=paraCentavos(valor('frete'));
      return custo>0 && Number.isInteger(qtd)&&qtd>0&&frete>=0?[{nome:$('legend',f).textContent,preco:custo+frete/qtd,total:custo*qtd+frete}]:[];
    }).sort((a,b)=>a.preco-b.preco);
    por($('#resultado',g),h`<h3>Custo por unidade com frete</h3><ol>${ranking.map(x=>h`<li>${x.nome} · <b>${reais(x.preco)}</b> · pedido de ${reais(x.total)}</li>`)}</ol>
      ${ranking.length>1?'Diferença entre os dois menores custos: '+reais(ranking[1].preco-ranking[0].preco)+' por unidade.':'Preencha ao menos duas propostas para comparar.'}`);
  }
  produto.onchange=iniciar;cot.oninput=calcular;iniciar();
}

async function historico(g){
  por(g,h`<section class="folha"><h2>Histórico de operações</h2><p class="fraco">Valores monetários em centavos. Os números identificam os registros no sistema.</p><form class="linha"><input class="cresce" placeholder="Pessoa ou operação"><button class="bt">Buscar</button></form><ul class="lista"></ul><button class="bt leve" id="mais">Mais antigas</button></section>`);
  let antes='';
  async function carregar(){
    const registros=await api('/historico?q='+encodeURIComponent($('input',g).value)+'&antes='+antes);
    $('ul',g).insertAdjacentHTML('beforeend',String(h`${registros.map(x=>h`<li><span><b>${x.nome}</b> ${x.usuario_id?'#'+x.usuario_id:''} · ${dataHora(x.em)}<br>${x.evento}</span></li>`)}${registros.length?'':'Nenhum outro registro.'}`));
    antes=registros.at(-1)?.id;$('#mais',g).hidden=registros.length<100;
  }
  $('form',g).onsubmit=e=>{e.preventDefault();antes='';$('ul',g).replaceChildren();carregar()};
  $('#mais',g).onclick=carregar;await carregar();
}
async function gateway(g){
  const d=await api('/gateway');
  por(g,h`<section class="folha"><h2>Pagamento online</h2>
    <p>${d.provedor==='pagbank'?'PagBank':'Mercado Pago'} · ${d.configurado?'Credencial instalada':'Sem credencial'} · ${d.teste==null?'Confira o ambiente no provedor':d.teste?'Testes':'Produção'}</p>
    <p class="fraco">O banco de recebimento é escolhido na conta do provedor. Escolha o guia abaixo para configurar a integração com quem administra a Cloudflare.</p>
    ${escolha('provedor','Guia de configuração',[['pagbank','PagBank'],['mercadopago','Mercado Pago']],d.provedor)}
    <div id="guia"></div><p id="disponibilidade"></p><button class="bt" id="ativar">Ativar provedor</button> <a class="bt leve" href="#/ajustes">Configurar Pix e parcelas</a></section>`);
  const sel=$('select',g);
  $('#ativar',g).onclick=()=>{
    const provedor=sel.value;
    janela({titulo:'Ativar '+(provedor==='pagbank'?'PagBank':'Mercado Pago'),corpo:h`<p>Os próximos pedidos usarão o provedor escolhido. Confira o ambiente e confirme com a senha do dono da loja.</p>${campo('senha','Sua senha do painel','',{tipo:'password',auto:'current-password'})}`,salvar:async v=>{
      await api('/gateway',{provedor,senha:v.senha});
      S.info.pagamento=provedor==='pagbank'?'PagBank':'Mercado Pago';
      mostrar();
    }});
  };
  sel.onchange=()=>{
    const pronto=d.disponiveis?.includes(sel.value);
    $('#ativar',g).hidden=!pronto || sel.value===d.provedor;
    $('#disponibilidade',g).textContent=!pronto?'Instale a credencial no Worker para habilitar a ativação.':sel.value===d.provedor?'Provedor selecionado.':'Credencial instalada. Confira antes de ativar.';
    por($('#guia',g),h`<ol>
    <li>${sel.value==='pagbank'?h`Entre no <a href="https://developer.pagbank.com.br/" target="_blank" rel="noopener">portal PagBank</a>. Habilite Checkout e obtenha o token de testes.`:h`Crie uma aplicação de Checkout Pro no <a href="https://www.mercadopago.com.br/developers/" target="_blank" rel="noopener">Mercado Pago</a>. Use o Access Token de teste.`}</li>
    <li>No Worker da loja, abra Configurações → Variáveis e segredos. Salve o token como segredo ${sel.value==='pagbank'?'PAGBANK_TOKEN':'MERCADOPAGO_TOKEN'}. Não envie a credencial por mensagem.</li>
    <li>Depois de instalar a credencial, volte aqui e selecione o provedor. ${sel.value==='pagbank'?'Use PAGAMENTO_TESTE igual a 1 no sandbox.':'Use uma conta de teste.'} Configure SITE_URL com o endereço HTTPS do ambiente de testes.</li>
    <li>Confira o endereço de notificações atual: ${d.site||'SITE_URL'}/api/pagamento/aviso. Teste uma compra e confira a confirmação em Pedidos e no banco.</li>
    <li>Aguarde a conclusão dos pedidos pendentes antes de trocar de provedor. Só use credenciais de produção após homologar. No PagBank, altere PAGAMENTO_TESTE para 0 na produção.</li></ol>`);
  }; sel.onchange();
}
