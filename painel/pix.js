// Pix "copia e cola" estático (padrão EMV do Banco Central), com o valor do pedido.
const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
const limpo = (s, n) => String(s).normalize('NFD').replace(/[^\x20-\x7e]/g, '').slice(0, n);

export function crc16(s) {
  let c = 0xffff;
  for (const ch of s) {
    c ^= ch.charCodeAt(0) << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, '0');
}
export function pixCopiaECola({ chave, nome, cidade = 'RIO DE JANEIRO', valor, id = '***' }) {
  const corpo = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', String(chave).trim()))
    + campo('52', '0000') + campo('53', '986') + (valor ? campo('54', (valor / 100).toFixed(2)) : '')
    + campo('58', 'BR') + campo('59', limpo(nome, 25)) + campo('60', limpo(cidade, 15)) + campo('62', campo('05', id)) + '6304';
  return corpo + crc16(corpo);
}
