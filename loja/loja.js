const byId = (id) => document.getElementById(id);
const heroId = '24675254';
const products = new Map(catalogo.map((product) => [product.id, product]));
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const normalize = (value) => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const titleCase = (value) => value.toLocaleLowerCase('pt-BR').replace(/^./u, (first) => first.toLocaleUpperCase('pt-BR'));
const categoryNames = { 'PROTEÍNA': 'Proteínas', 'PRÉ TREINO': 'Pré-treinos', 'ENDURACE E HIDRATAÇÃO': 'Endurance e hidratação', 'THERMOGÊNICO': 'Termogênicos', 'HIPERCALÓRICO': 'Hipercalóricos' };
const categoryName = (category) => categoryNames[category] ?? titleCase(category);
const preferred = [heroId, '45262810', '45711511', '45265104'];
const sorted = [...preferred.map((id) => products.get(id)).filter(Boolean), ...catalogo.filter(({ id }) => !preferred.includes(id))];
const cartKey = 'timao-sacola-v1';
const cart = new Map();
let category = '';
let limit = 16;
let noticeTimer;

function create(tag, text, className) {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  if (className) element.className = className;
  return element;
}

function action(text, callback, className) {
  const button = create('button', text, className);
  button.type = 'button';
  button.addEventListener('click', callback);
  return button;
}

function photo(product, className) {
  if (!product.photo) return create('span', 'Foto indisponível', 'muted');
  const image = create('img', '', className);
  image.src = '../catalogo/' + product.photo;
  image.alt = product.name;
  image.loading = 'lazy';
  return image;
}

function tile(product) {
  const article = create('article', '', 'tile');
  const view = () => showProduct(product);
  const preview = action('', view, 'photo');
  preview.setAttribute('aria-label', 'Ver ' + product.name);
  preview.append(photo(product));
  const body = create('div', '', 'tile-body');
  const title = create('h3');
  title.append(action(product.name, view, 'product-link'));
  body.append(
    create('span', categoryName(product.category), 'muted'),
    title,
    create('p', money.format(product.price), 'price'),
    action('Adicionar à sacola', () => addProduct(product), 'add')
  );
  article.append(preview, body);
  return article;
}

const categories = [...new Set(catalogo.map((product) => product.category))]
  .sort((a, b) => categoryName(a).localeCompare(categoryName(b), 'pt-BR'));
const prominentCategories = ['CREATINA', 'PROTEÍNA', 'PRÉ TREINO'];
const orderedCategories = [...prominentCategories.filter((item) => categories.includes(item)), ...categories.filter((item) => !prominentCategories.includes(item))];

for (const value of ['', ...orderedCategories]) {
  const button = action(value ? categoryName(value) : 'Todas', () => {
    category = value;
    limit = 16;
    render();
  });
  button.dataset.category = value;
  byId('categorias').append(button);
}

function render() {
  const words = normalize(byId('query').value.trim()).split(/\s+/);
  const matches = sorted.filter((product) => {
    const searchable = normalize(product.name + ' ' + categoryName(product.category));
    return (!category || product.category === category) && words.every((word) => searchable.includes(word));
  });
  const grid = byId('produtos');
  grid.replaceChildren(...matches.slice(0, limit).map(tile));
  if (!matches.length) grid.append(create('p', 'Nenhum produto encontrado.'));
  byId('resultado').textContent = matches.length === 1 ? '1 produto' : matches.length + ' produtos';
  byId('mais').hidden = matches.length <= limit;
  for (const button of byId('categorias').children) {
    button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }
}

function panel(title, ...content) {
  byId('painel-titulo').textContent = title;
  byId('painel-conteudo').replaceChildren(...content);
  if (!byId('painel').open) byId('painel').showModal();
}

function showProduct(product) {
  panel(product.name,
    photo(product, 'detail-image'),
    create('p', categoryName(product.category), 'muted'),
    create('p', money.format(product.price), 'price'),
    action('Adicionar à sacola', () => {
      if (addProduct(product)) byId('painel').close();
    }, 'add')
  );
}

function refreshCount() {
  byId('quantidade').textContent = [...cart.values()].reduce((sum, quantity) => sum + quantity, 0);
}

function saveCart() {
  try {
    localStorage.setItem(cartKey, JSON.stringify([...cart]));
  } catch {
    // A sacola continua disponível durante a visita.
  }
  refreshCount();
}

function restoreCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(cartKey) ?? '[]');
    if (!Array.isArray(saved)) return;
    for (const entry of saved) {
      if (!Array.isArray(entry)) continue;
      const [id, quantity] = entry;
      if (products.has(id) && Number.isInteger(quantity) && quantity > 0) {
        cart.set(id, Math.min(quantity, products.get(id).stock));
      }
    }
  } catch {
    // Ignora dados antigos ou indisponíveis.
  }
}

function announce(message) {
  byId('aviso').textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { byId('aviso').textContent = ''; }, 3200);
}

function addProduct(product) {
  const current = cart.get(product.id) ?? 0;
  if (current >= product.stock) {
    announce('Você já colocou toda a quantidade disponível na sacola.');
    return false;
  }
  cart.set(product.id, current + 1);
  saveCart();
  announce('Produto adicionado à sacola.');
  return true;
}

function showCart(focusId) {
  const list = create('div');
  let total = 0;
  for (const [id, quantity] of cart) {
    const product = products.get(id);
    total += Math.round(product.price * 100) * quantity;
    const row = create('div', '', 'item');
    const controls = create('div');
    const minus = action('−', () => {
      if (quantity === 1) cart.delete(id);
      else cart.set(id, quantity - 1);
      saveCart();
      showCart(quantity > 1 ? 'menos-' + id : 'fechar');
    });
    minus.id = 'menos-' + id;
    minus.setAttribute('aria-label', 'Diminuir quantidade de ' + product.name);
    const plus = action('+', () => {
      addProduct(product);
      showCart('mais-' + id);
    });
    plus.id = 'mais-' + id;
    plus.setAttribute('aria-label', 'Aumentar quantidade de ' + product.name);
    controls.append(minus, create('span', String(quantity)), plus);
    row.append(create('span', product.name + ' · ' + money.format(product.price)), controls);
    list.append(row);
  }
  if (cart.size) panel('Sua sacola', list, create('p', 'Subtotal ' + money.format(total / 100), 'total'), create('p', 'Pagamento e entrega em integração.', 'muted'));
  else panel('Sua sacola', create('p', 'Sua sacola está vazia.'));
  if (focusId) byId(focusId)?.focus();
}

byId('query').addEventListener('input', () => {
  category = '';
  limit = 16;
  render();
});
byId('busca').addEventListener('submit', (event) => {
  event.preventDefault();
  byId('catalogo').scrollIntoView();
});
byId('mais').addEventListener('click', () => {
  const firstNew = limit;
  limit += 16;
  render();
  byId('produtos').children[firstNew]?.querySelector('button')?.focus();
});
byId('abrir-sacola').addEventListener('click', () => showCart());
byId('fechar').addEventListener('click', () => byId('painel').close());
byId('produto-hero').addEventListener('click', () => showProduct(products.get(heroId)));
restoreCart();
refreshCount();
render();
