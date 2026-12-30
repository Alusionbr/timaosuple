# Timão Suplementos

Prévia da nova loja virtual da Timão Suplementos, em Campo Grande, Rio de Janeiro.

- [Página da prévia](https://alusionbr.github.io/timaosuple/)
- [Painel da loja (demonstração)](https://alusionbr.github.io/timaosuple/painel/), com dados de exemplo e sem gravar nada
- [Loja de demonstração](https://alusionbr.github.io/timaosuple/loja/), com duas direções visuais: [A · Arena](https://alusionbr.github.io/timaosuple/loja/?dir=a) e [B · Vitrine clara](https://alusionbr.github.io/timaosuple/loja/?dir=b)

A loja de demonstração tem início, catálogo com filtros e busca, página de produto, sacola e finalização de compra em três passos. Ela não processa pedidos nem pagamentos. Descontos no Pix, parcelamento, bairros e taxas de entrega e o kit são exemplos para definir com a loja.

O catálogo usa uma cópia dos dados públicos da vitrine atual da loja (preços e fotos de 30/12/2026), com nomes padronizados. O painel de demonstração mostra as telas do sistema da loja (hoje, vender no balcão, pedidos, produtos, estoque com validade, caixa, vitrine, números e ajustes) com vendas, clientes e estoque inventados. O sistema de verdade fica na branch sistema-da-loja.

Quem for continuar o trabalho começa por [CONTINUIDADE.md](CONTINUIDADE.md).

## Estrutura
- `CONTINUIDADE.md`: o que existe, como testar, regras e o que falta.
- `index.html`: página da prévia.
- `painel/`: painel de demonstração (`demo.js` responde com os dados de exemplo de `dados-demo.js`).
- `loja/`: loja de demonstração (`index.html`, `estilo.css`, `app.js`, `dados.js`, `logo.svg`, `capacete.svg`).
- `catalogo/fotos/`: fotos dos produtos usadas pela loja.
- `marca/`: logomarca e estudo de animação do capacete.
- `apresentacao/`: material de apresentação anterior.
