/**
 * Comprime texto a texto, sin depender del navegador: una carrera pesa más de 1 MB y el almacén solo da unos 5.
 * LZ con ventana de 64 K; 15 bits por carácter, lejos de los que `localStorage` no guarda bien.
 */
const WINDOW = 65535;
const MIN = 5;
const BASE = 0x20;
const MARK = 'z1';

export function pack(text: string): string {
  const out: string[] = [];
  let bits = 0;
  let held = 0;
  const put = (value: number, size: number): void => {
    for (let i = size - 1; i >= 0; i--) {
      bits = bits << 1 | (value >> i & 1);
      if (++held === 15) { out.push(String.fromCharCode(bits + BASE)); bits = held = 0; }
    }
  };
  const heads = new Int32Array(1 << 16).fill(-1);
  const before = new Int32Array(text.length);
  const hash = (i: number): number => {
    let h = 0;
    for (let k = 0; k < MIN; k++) h = Math.imul(h, 31) + text.charCodeAt(i + k) | 0;
    return (h ^ h >>> 15) & 0xffff;
  };
  const note = (i: number): void => { if (i + MIN > text.length) return; const h = hash(i); before[i] = heads[h]!; heads[h] = i; };
  put(text.length >>> 15, 15); put(text.length & 0x7fff, 15);
  for (let i = 0; i < text.length;) {
    let best = 0;
    let from = 0;
    if (i + MIN <= text.length) {
      let at = heads[hash(i)]!;
      for (let tries = 0; at >= 0 && i - at <= WINDOW && tries < 24; tries++, at = before[at]!) {
        let n = 0;
        while (i + n < text.length && text.charCodeAt(at + n) === text.charCodeAt(i + n)) n++;
        if (n > best) { best = n; from = at; }
      }
    }
    if (best >= MIN) {
      put(1, 1); put(i - from, 16);
      let rest = best - MIN;
      // De 4 en 4 bits, y uno que dice si sigue.
      do { put(rest & 15, 4); rest >>>= 4; put(rest ? 1 : 0, 1); } while (rest);
      for (const end = i + best; i < end; i++) note(i);
    } else {
      const c = text.charCodeAt(i);
      put(0, 1);
      if (c < 128) { put(0, 1); put(c, 7); } else { put(1, 1); put(c, 16); }
      note(i++);
    }
  }
  if (held) put(0, 15 - held);
  return MARK + out.join('');
}

/** Devuelve `null` si el texto no salió de `pack` o está cortado. */
export function unpack(packed: string): string | null {
  if (!packed.startsWith(MARK)) return null;
  let at = MARK.length;
  let bits = 0;
  let left = 0;
  let short = false;
  const take = (size: number): number => {
    let v = 0;
    for (let i = 0; i < size; i++) {
      if (!left) { if (at >= packed.length) { short = true; return 0; } bits = packed.charCodeAt(at++) - BASE; left = 15; }
      v = v << 1 | (bits >> --left & 1);
    }
    return v;
  };
  const length = take(15) * 32768 + take(15);
  // Nada de lo que se guarda aquí pasa de ahí: un número mayor es un texto estropeado.
  if (short || length > 64e6) return null;
  const chars = new Uint16Array(length);
  for (let i = 0; i < length;) {
    if (take(1)) {
      const back = take(16);
      let n = 0;
      let shift = 0;
      do { n |= take(4) << shift; shift += 4; } while (take(1) && shift < 28);
      n += MIN;
      if (short || back < 1 || back > i || i + n > length) return null;
      for (; n > 0; n--, i++) chars[i] = chars[i - back]!;
    } else chars[i++] = take(1) ? take(16) : take(7);
    if (short) return null;
  }
  const parts: string[] = [];
  for (let i = 0; i < length; i += 8192) parts.push(String.fromCharCode(...chars.subarray(i, i + 8192)));
  return parts.join('');
}
