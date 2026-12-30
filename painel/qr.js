// Gera QR Code (modo byte, correção M) sem depender de nenhum serviço de fora.
import { cru } from './comum.js';
const ECC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], BLOCOS = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
const EXP = new Uint8Array(512), LOG = new Uint8Array(256);
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = EXP[i + 255] = x; LOG[x] = i; x = (x << 1) ^ (x & 128 ? 0x11d : 0); }
const mul = (a, b) => (a && b ? EXP[LOG[a] + LOG[b]] : 0);
function correcao(dados, n) {
  let g = [1]; for (let i = 0; i < n; i++) { const h = Array(g.length + 1).fill(0); g.forEach((c, j) => { h[j] ^= c; h[j + 1] ^= mul(c, EXP[i]); }); g = h; }
  const r = [...dados, ...Array(n).fill(0)]; for (let i = 0; i < dados.length; i++) { const f = r[i]; if (f) g.forEach((c, j) => { r[i + j] ^= mul(c, f); }); } return r.slice(dados.length);
}
const modulos = (v) => { let r = (16 * v + 128) * v + 64; if (v >= 2) { const a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; };
const alinhar = (v) => { if (v === 1) return []; const n = Math.floor(v / 7) + 2, passo = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, r = [6]; for (let p = v * 4 + 10; r.length < n; p -= passo) r.splice(1, 0, p); return r; };
export function matriz(texto) {
  const b = new TextEncoder().encode(texto); let v = 1, cap;
  for (; v <= 20; v++) { cap = Math.floor(modulos(v) / 8) - ECC[v - 1] * BLOCOS[v - 1]; if (b.length + (v < 10 ? 2 : 3) <= cap) break; }
  if (v > 20) throw new Error('Texto longo demais para o QR Code.');
  let bits = ''; const por = (n, t) => { bits += n.toString(2).padStart(t, '0'); };
  por(4, 4); por(b.length, v < 10 ? 8 : 16); b.forEach((x) => por(x, 8)); bits += '0'.repeat(Math.min(4, cap * 8 - bits.length)); bits += '0'.repeat((8 - (bits.length % 8)) % 8);
  const d = bits.match(/.{8}/g).map((x) => parseInt(x, 2)); for (let i = 0; d.length < cap; i++) d.push(i % 2 ? 17 : 236);
  const nb = BLOCOS[v - 1], ne = ECC[v - 1], tot = Math.floor(modulos(v) / 8), curto = Math.floor(tot / nb) - ne, longos = tot % nb, bl = []; let k = 0;
  for (let i = 0; i < nb; i++) { const dd = d.slice(k, k += curto + (i >= nb - longos ? 1 : 0)); bl.push([dd, correcao(dd, ne)]); }
  const fim = []; for (let i = 0; i <= curto; i++) bl.forEach(([x]) => { if (i < x.length) fim.push(x[i]); }); for (let i = 0; i < ne; i++) bl.forEach(([, e]) => fim.push(e[i]));
  const n = v * 4 + 17, m = Array.from({ length: n }, () => Array(n).fill(0)), f = Array.from({ length: n }, () => Array(n).fill(0)), set = (x, y, c) => { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = c ? 1 : 0; f[y][x] = 1; } };
  for (let i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const q = Math.max(Math.abs(x), Math.abs(y)); set(cx + x, cy + y, q !== 2 && q !== 4); }
  const al = alinhar(v), u = al.length - 1; al.forEach((x, i) => al.forEach((y, j) => { if ((i === 0 && j === 0) || (i === 0 && j === u) || (i === u && j === 0)) return; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) set(x + a, y + c, Math.max(Math.abs(a), Math.abs(c)) !== 1); }));
  const formato = (mk) => { let r = mk; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537); const z = ((mk << 10) | r) ^ 0x5412, bt = (i) => (z >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bt(i)); set(8, 7, bt(6)); set(8, 8, bt(7)); set(7, 8, bt(8)); for (let i = 9; i < 15; i++) set(14 - i, 8, bt(i)); for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bt(i)); for (let i = 8; i < 15; i++) set(8, n - 15 + i, bt(i)); set(8, n - 8, 1); };
  formato(0); if (v >= 7) { let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25); const z = (v << 12) | r; for (let i = 0; i < 18; i++) { const c = (z >>> i) & 1, a = n - 11 + (i % 3), q = Math.floor(i / 3); set(a, q, c); set(q, a, c); } }
  let i = 0; for (let dir = n - 1; dir >= 1; dir -= 2) { if (dir === 6) dir = 5; for (let w = 0; w < n; w++) for (let j = 0; j < 2; j++) { const x = dir - j, y = ((dir + 1) & 2) === 0 ? n - 1 - w : w; if (!f[y][x]) { if (i < fim.length * 8) m[y][x] = (fim[i >> 3] >>> (7 - (i & 7))) & 1; i++; } } }
  // Máscara fixa 0: a leitura funciona com qualquer uma, só mudam os desenhos repetidos.
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!f[y][x] && (x + y) % 2 === 0) m[y][x] ^= 1;
  return m;
}
export function qrSvg(texto, classe = 'qr') {
  const m = matriz(texto), n = m.length + 8; let d = ''; m.forEach((l, y) => l.forEach((c, x) => { if (c) d += `M${x + 4} ${y + 4}h1v1h-1z`; }));
  return cru(`<svg class="${classe}" viewBox="0 0 ${n} ${n}" role="img" aria-label="QR Code" shape-rendering="crispEdges"><rect width="${n}" height="${n}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`);
}
