const DIA = 86_400_000;

/** Fecha local en formato AAAA-MM-DD. */
export function aFecha(d: Date): string {
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function haceDias(dias: number, hoy = new Date()): string {
  return aFecha(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() - dias));
}

/** Días de `desde` a `hasta`; negativo si `hasta` es anterior. */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((Date.parse(hasta) - Date.parse(desde)) / DIA);
}

export function haceCuanto(fecha: string, hoy = aFecha(new Date())): string {
  const dias = diasEntre(fecha, hoy);
  if (dias <= 0) return 'hoy';
  if (dias === 1) return 'ayer';
  return `hace ${dias} días`;
}

export function fechaLarga(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
}
