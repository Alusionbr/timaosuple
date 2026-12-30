# Timão Suplementos – guia de continuidade

Leia este arquivo inteiro antes de mudar qualquer coisa neste repositório. Ele diz o que existe, onde fica, como testar e o que falta.

## O que existe

| Parte | Onde fica | Endereço |
| --- | --- | --- |
| Página da prévia | `index.html` (branch `main`) | https://alusionbr.github.io/timaosuple/ |
| Loja de demonstração, com duas direções visuais | `loja/` (branch `main`) | https://alusionbr.github.io/timaosuple/loja/ |
| Painel da loja em demonstração | `painel/` (branch `main`) | https://alusionbr.github.io/timaosuple/painel/ |
| Sistema de verdade: loja do site, balcão, painel, estoque e vendas | `sistema/` (branch `sistema-da-loja`) | ainda não publicado |

A branch `main` é publicada sozinha pelo GitHub Pages: tudo o que entra nela vai para o ar. O sistema fica só na branch `sistema-da-loja`. Juntar essa branch com a `main` e publicar o sistema dependem da autorização do José.

### Loja de demonstração (`loja/`)

Início, catálogo com filtros e busca, página do produto, sacola e compra em três passos. Não processa pedido nem pagamento. Os produtos, preços e fotos vêm da vitrine atual da loja (30/12/2026). `?dir=a` abre a direção Arena e `?dir=b` a Vitrine clara.

### Painel em demonstração (`painel/`)

São as mesmas telas do sistema de verdade (Hoje, Vender, Pedidos, Produtos, Estoque, Caixa, Vitrine, Números e Ajustes), copiadas de `sistema/publico/painel/` com três mudanças:

- `comum.js` não chama o servidor: a função `api` vem de `demo.js`, que responde com os dados de `dados-demo.js` e não grava nada.
- Os caminhos são relativos (`./logo.svg`, `../catalogo/fotos/`, `../loja/`) e não há o arquivo que guarda o painel no aparelho.
- `index.html` mostra a faixa "Demonstração com dados de exemplo".

Os dados de exemplo são inventados. Em **Vitrine**, edite o topo e confira as visualizações de celular e computador. Em **Ajustes → Equipe** há criação de vendedores. Em **Estoque** há fornecedores e compras por lote. Trocas de mesmo valor ficam nos detalhes da venda.

A loja usa o mesmo código do sistema, com `data-demo` e `loja/catalogo.json` para simular o atendimento. A direção principal é Arena. A marca original continua em `logo.svg`. A arte de capa é separada. Favoritos e sacola ficam no navegador.

Para atualizar a demonstração, na branch sistema-da-loja, dentro de sistema/, use `node scripts/demonstracao-painel.js` e `node scripts/previa.js`. Confira as alterações em loja/ e painel/ na raiz antes de transferir somente os arquivos públicos para main. Preserve os caminhos relativos, o aviso da demonstração e o isolamento do servidor.

### Financeiro e entregas

Acesse [Financeiro](https://alusionbr.github.io/timaosuple/painel/#/financeiro) para simular pagamentos, recebimentos e propostas de fornecedores. O histórico e os números da demonstração são fictícios. As alterações da demonstração não chegam ao servidor. Uber e 99 são retiradas contratadas pelo comprador. O envio usa tarifa fixa. Habilite essas opções em Ajustes após confirmar a operação com a loja.

### Sistema (`sistema/`, branch `sistema-da-loja`)

O guia completo está em `sistema/LEIA-ME.md`. Em resumo:

- Um sistema só para o site e para o balcão da loja física, com o mesmo estoque. O que se vende de um lado sai do outro na hora.
- Produtos com sabores e tamanhos, kits, estoque por lote e validade (sai primeiro o que vence antes), caixa do dia por pessoa, devoluções, vitrine do site editável e ordem pelos mais procurados.
- Pagamento online pelo PagBank, com Mercado Pago pronto como alternativa. A troca é só de configuração.
- O balcão continua vendendo sem internet depois de entrar uma vez, com PIN no aparelho, e manda as vendas quando a conexão volta.
- Node puro com `node:sqlite`, sem dependências. Roda no computador (`npm start`) e na Cloudflare (`nuvem/`).
- 31 testes automáticos: `npm test`, dentro de `sistema/`.

## Como testar

- Prévia e painel de demonstração: na raiz do repositório, `python3 -m http.server 8080` e abra http://localhost:8080/ , /loja/ e /painel/. Confira também no tamanho de celular.
- Sistema: dentro de `sistema/`, `npm test` e `npm start`.

## Regras

- Antes de trabalhar, confira os documentos da pasta da Timão no Drive de trabalho do José: comentários, histórico de versões e quem mudou o quê.
- Commits em nome de Alusionbr. Nada no site, no código, nos commits ou nos links pode indicar como o trabalho foi feito: o desenvolvedor é o José.
- Este repositório é público. Nunca coloque senha, chave, token ou dado de cliente em arquivo. Chaves só nas contas (Cloudflare, PagBank).
- Tudo em português do Brasil.
- Mensagem de WhatsApp nunca é enviada sozinha: o sistema prepara e a pessoa aperta enviar.
- Publicar o sistema, juntar com a `main`, criar contas no nome da loja, ligar pagamento real e ativar o domínio esperam o sim do José.

## O que falta, nesta ordem

1. Mostrar ao cliente a prévia da loja e o painel em demonstração, e trazer as respostas dele: direção visual, chave Pix, desconto no Pix, parcelas, bairros e taxas de entrega, horário de corte, quem pode dar desconto e se a loja emite nota fiscal.
2. Contar o estoque real e importar pela planilha (modelo no `sistema/LEIA-ME.md`).
3. Ligar o PagBank da loja em ambiente de testes e fazer uma compra de teste.
4. Vincular o domínio já adquirido, timaosuplementos.com.br, ao Worker da loja após aprovação e publicar o sistema.
5. Usar uma semana em paralelo ao sistema atual da loja.

Fora deste pacote: tablets nos pontos físicos, emissão de nota fiscal, programa de pontos, área do cliente e mensagens automáticas.
