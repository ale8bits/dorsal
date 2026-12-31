const JOIN = /^(de|del|da|di|dos|van|von|der|den|la|le|el|mac|al|ten|ter)$/i;

/** El nombre corto de la camiseta: el apellido con sus partículas («de Jong»), sin el «Júnior» («Vinícius»). */
export function surname(name: string): string {
  const parts = name.replace(/\s(Jr\.?|Júnior|Junior|Filho|Neto)$/i, '').trim().split(/\s+/);
  let i = parts.length - 1;
  while (i > 0 && JOIN.test(parts[i - 1]!)) i--;
  return parts.slice(i).join(' ');
}
