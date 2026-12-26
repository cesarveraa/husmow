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

/** Cuánto pasó desde un día (AAAA-MM-DD). */
export function haceCuanto(fecha: string, hoy = aFecha(new Date())): string {
  const dias = diasEntre(fecha, hoy);
  if (dias <= 0) return 'hoy';
  if (dias === 1) return 'ayer';
  return `hace ${dias} días`;
}

/** Cuánto pasó desde un momento (ISO), con minutos y horas si fue hace poco. */
export function haceRato(momento: string, ahora = new Date()): string {
  const minutos = Math.floor((ahora.getTime() - Date.parse(momento)) / 60_000);
  if (minutos < 1) return 'ahora';
  if (minutos < 60) return minutos === 1 ? 'hace 1 minuto' : `hace ${minutos} minutos`;
  const horas = Math.floor(minutos / 60);
  if (horas < 12) return horas === 1 ? 'hace 1 hora' : `hace ${horas} horas`;
  return haceCuanto(aFecha(new Date(momento)), aFecha(ahora));
}

export function fechaLarga(fecha: string): string {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
}
