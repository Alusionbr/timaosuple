// Balcão sem internet. Roda no navegador (e nos testes): guarda o catálogo, as vendas feitas offline
// e o PIN de quem pode vender sem conexão. Quando a internet volta, manda tudo para o sistema.
// guardar: { ler(chave), gravar(chave, valor) }  ·  enviar(operacoes) -> resposta do sistema ou erro de rede
export const PRAZO_OFFLINE = 72 * 36e5; // depois de 3 dias sem falar com o sistema, só entra com internet

const aleatorio = (n) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, '0')).join(''); };
async function derivar(pin, sal) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(sal), iterations: 150000, hash: 'SHA-256' }, k, 256);
  return [...new Uint8Array(bits)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

export function criarBalcao({ guardar, enviar, agora = () => Date.now() }) {
  const ler = (k, padrao) => { const v = guardar.ler(k); return v == null ? padrao : v; };
  const fila = () => ler('fila', []), gravarFila = (f) => guardar.gravar('fila', f);

  // ---------- acesso sem internet ----------
  // O PIN é criado com internet, logo depois de entrar. No aparelho fica só a conta feita com ele, nunca o PIN.
  async function definirPin(usuario, pin) {
    if (!/^\d{4,8}$/.test(String(pin))) throw new Error('O PIN precisa ter de 4 a 8 números.');
    const sal = aleatorio(16);
    guardar.gravar('acesso', { usuario, sal, conta: await derivar(pin, sal), contato: agora(), erros: 0 });
  }
  const acesso = () => ler('acesso', null);
  // Toda vez que o sistema responde, o prazo recomeça.
  function contato(usuario) { const a = acesso(); if (a && a.usuario.id === usuario.id) guardar.gravar('acesso', { ...a, usuario, contato: agora() }); }
  async function entrarSemInternet(pin) {
    const a = acesso();
    if (!a) throw new Error('Este aparelho ainda não tem PIN. Entre com internet uma vez.');
    if (agora() - a.contato > PRAZO_OFFLINE) throw new Error('Faz mais de 3 dias sem internet neste aparelho. Entre com a senha quando a conexão voltar.');
    if (a.erros >= 5) throw new Error('PIN errado muitas vezes. Entre com a senha quando a internet voltar.');
    if ((await derivar(pin, a.sal)) !== a.conta) { guardar.gravar('acesso', { ...a, erros: a.erros + 1 }); throw new Error('PIN não confere.'); }
    guardar.gravar('acesso', { ...a, erros: 0 }); return a.usuario;
  }
  const esquecerAcesso = () => guardar.gravar('acesso', null);

  // ---------- catálogo no aparelho ----------
  function guardarCatalogo(c) { guardar.gravar('catalogo', { em: agora(), itens: c.itens || c, loja: c.loja || ler('catalogo', {}).loja }); }
  const catalogo = () => ler('catalogo', { em: 0, itens: [] });
  // Busca igual à do sistema: código de barras exato ou todas as palavras no nome.
  function buscar(termo) {
    const t = String(termo || '').trim(); if (!t) return [];
    const itens = catalogo().itens, exato = itens.filter((x) => x.codigo && x.codigo === t);
    if (exato.length) return exato;
    const tira = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), pal = tira(t).split(/\s+/);
    return itens.filter((x) => { const alvo = tira(`${x.nome} ${x.marca || ''}`); return pal.every((w) => alvo.includes(w)); }).slice(0, 20);
  }

  // ---------- fila ----------
  function adicionar(usuario, op) {
    const o = { ...op, id_local: `${ler('aparelho', null) || novoAparelho()}-${agora().toString(36)}-${aleatorio(3)}`, usuario_id: usuario.id, em: agora() };
    gravarFila([...fila(), o]);
    // O estoque do aparelho já desconta o que saiu, para o vendedor ver o que sobrou.
    if (o.tipo === 'venda') { const c = catalogo(); for (const it of o.itens) { const x = c.itens.find((i) => i.id === it.variacao_id); if (x) x.disponivel -= it.qtd; } guardar.gravar('catalogo', c); }
    return o;
  }
  function novoAparelho() { const a = 'ap' + aleatorio(4); guardar.gravar('aparelho', a); return a; }
  // Manda o que está na fila. Sem internet, nada se perde: tenta de novo depois.
  async function sincronizar(usuario) {
    const minhas = fila().filter((o) => o.usuario_id === usuario.id);
    if (!minhas.length && !navegadorOnline()) return { enviadas: 0, offline: true };
    let r;
    try { r = await enviar(minhas); } catch (e) { if (e && e.status && e.status !== 0) throw e; return { enviadas: 0, offline: true, pendentes: minhas.length }; }
    const res = new Map(r.resultados.map((x) => [x.id_local, x])), recusadas = [];
    const resto = fila().filter((o) => {
      const x = res.get(o.id_local); if (!x) return true;
      if (x.erro && x.pendente) return true;                 // o sistema pede para conferir: continua guardada
      if (x.erro) { recusadas.push({ ...o, erro: x.erro }); return true; } // de outra pessoa: espera ela entrar
      return false;
    });
    gravarFila(resto); if (r.catalogo) guardarCatalogo({ itens: r.catalogo });
    contato(usuario);
    const avisos = [...res.values()].filter((x) => x.falta).map((x) => x.numero);
    const conferir = [...res.values()].filter((x) => x.erro && x.pendente);
    return { enviadas: minhas.length - conferir.length - recusadas.length, conferir, recusadas, faltas: avisos, caixa: r.caixa };
  }
  const navegadorOnline = () => (typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  const pendentes = (usuario) => fila().filter((o) => !usuario || o.usuario_id === usuario.id);
  // Venda que o sistema não aceitou (preço mudou, desconto acima do limite) sai da fila só quando alguém decide.
  function descartar(idLocal) { gravarFila(fila().filter((o) => o.id_local !== idLocal)); }

  return { definirPin, acesso, contato, entrarSemInternet, esquecerAcesso, guardarCatalogo, catalogo, buscar, adicionar, sincronizar, pendentes, descartar };
}

// Guarda no próprio navegador.
export const guardaDoNavegador = (prefixo = 'timao-balcao') => ({
  ler: (k) => { try { return JSON.parse(localStorage.getItem(`${prefixo}:${k}`)); } catch { return null; } },
  gravar: (k, v) => localStorage.setItem(`${prefixo}:${k}`, JSON.stringify(v)),
});
