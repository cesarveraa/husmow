import { diasEntre } from './fechas.ts';
import type { Aviso, Color, Punto } from './tipos.ts';

/** Un aviso con los lugares donde alguien vio a la mascota. */
export type Comparable = Omit<Aviso, 'atentos' | 'contacto' | 'nombre' | 'zona'> & { vistas: Punto[] };

/** Colores que la gente suele confundir, sobre todo de noche o en una foto. */
const PARECIDOS: Color[][] = [['cafe', 'canela'], ['canela', 'crema'], ['canela', 'naranja'], ['blanco', 'crema'], ['negro', 'gris'], ['cafe', 'negro'], ['verde', 'amarillo']];
const TAMANOS = ['chico', 'mediano', 'grande'];
const DISTANCIA_MAXIMA = 6;
export const MINIMO = 55;

export interface Coincidencia {
  puntos: number;
  motivos: string[];
}

/** Distancia en kilómetros entre dos puntos (haversine). */
export function distancia(a: Punto, b: Punto): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2
    + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export function enTexto(km: number): string {
  return km < 1 ? `${Math.max(1, Math.round(km * 10)) * 100} m` : `${km.toFixed(1).replace('.', ',')} km`;
}

const parecidos = (a: Color, b: Color) => PARECIDOS.some((par) => par.includes(a) && par.includes(b));
const principales = (a: Comparable) => (a.patron === 'liso' ? [a.color] : [a.color, a.color2]);

/**
 * Compara una mascota perdida con una encontrada y da de 0 a 100 puntos,
 * con los motivos en palabras. Devuelve null si no pueden ser la misma.
 */
export function comparar(a: Comparable, b: Comparable): Coincidencia | null {
  if (a.tipo === b.tipo || a.especie !== b.especie || a.reunida || b.reunida) return null;
  const [perdida, encontrada] = a.tipo === 'perdida' ? [a, b] : [b, a];
  const dias = diasEntre(perdida.fecha, encontrada.fecha);
  // Un día de margen: quien publica no siempre recuerda la fecha exacta.
  if (dias < -1) return null;

  let puntos = 0;
  const motivos: string[] = [];

  if (a.color === b.color) {
    puntos += 30;
    motivos.push('mismo color principal');
  } else if (principales(a).includes(b.color) && principales(b).includes(a.color)) {
    puntos += 24;
    motivos.push('mismos dos colores');
  } else if (parecidos(a.color, b.color)) {
    puntos += 15;
    motivos.push('color parecido');
  }

  if (a.patron === b.patron && (a.patron === 'liso' || a.color2 === b.color2)) {
    puntos += 15;
    motivos.push(a.patron === 'liso' ? 'sin manchas' : 'mismas marcas');
  } else if (a.patron !== 'liso' && b.patron !== 'liso') {
    puntos += 7;
  }

  const saltos = Math.abs(TAMANOS.indexOf(a.tamano) - TAMANOS.indexOf(b.tamano));
  if (saltos === 0) {
    puntos += 10;
    motivos.push('mismo tamaño');
  } else if (saltos === 1) puntos += 4;

  if (a.orejas === b.orejas) puntos += 5;
  if (a.sexo !== 'no se sabe' && b.sexo !== 'no se sabe') puntos += a.sexo === b.sexo ? 5 : -15;

  // También cuenta dónde la vieron, no solo dónde se perdió.
  const lugares = [perdida.punto, ...perdida.vistas];
  const distancias = lugares.map((p) => distancia(p, encontrada.punto));
  const km = Math.min(...distancias);
  puntos += 25 * Math.max(0, 1 - km / DISTANCIA_MAXIMA);
  if (km < DISTANCIA_MAXIMA) motivos.push(`a ${enTexto(km)} de donde ${km < distancias[0] ? 'la vieron' : 'se perdió'}`);

  puntos += 10 * Math.max(0, 1 - Math.max(0, dias) / 30);
  if (dias <= 0) motivos.push('el mismo día');
  else if (dias <= 30) motivos.push(dias === 1 ? 'un día después' : `${dias} días después`);

  return { puntos: Math.min(100, Math.max(0, Math.round(puntos))), motivos };
}

/** Las tres más parecidas de una lista, de mayor a menor. */
export function buscarCoincidencias<T extends Comparable>(aviso: Comparable, todos: T[]): (Coincidencia & { aviso: T })[] {
  return todos
    .flatMap((otro) => {
      const r = comparar(aviso, otro);
      return r && r.puntos >= MINIMO ? [{ aviso: otro, ...r }] : [];
    })
    .sort((x, y) => y.puntos - x.puntos)
    .slice(0, 3);
}
