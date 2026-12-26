import { COLORES, ESPECIES, OREJAS, PATRONES, SEXOS, TAMANOS, ZONAS } from './catalogo.ts';
import { aFecha, haceDias } from './fechas.ts';
import type { Punto, Senas } from './tipos.ts';

export class Falla extends Error {
  estado: number;
  constructor(estado: number, mensaje: string) {
    super(mensaje);
    this.estado = estado;
  }
}

export type Cuerpo = Record<string, unknown>;

export function texto(c: Cuerpo, campo: string, nombre: string, { max = 80, falta = true } = {}): string {
  const v = c[campo] ?? '';
  if (typeof v !== 'string') throw new Falla(400, `Revisa ${nombre}.`);
  const limpio = v.trim();
  if (falta && !limpio) throw new Falla(400, `Falta ${nombre}.`);
  if (limpio.length > max) throw new Falla(400, `Es muy largo ${nombre}: hasta ${max} letras.`);
  return limpio;
}

export function correo(c: Cuerpo): string {
  const v = texto(c, 'correo', 'el correo', { max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw new Falla(400, 'Revisa el correo.');
  return v;
}

export function clave(c: Cuerpo, campo = 'clave'): string {
  const v = c[campo];
  if (typeof v !== 'string' || v.length < 8 || v.length > 200) throw new Falla(400, 'La contraseña tiene que tener al menos 8 letras o números.');
  return v;
}

export function zona(c: Cuerpo): string {
  const v = c.zona;
  if (typeof v !== 'string' || !Object.hasOwn(ZONAS, v)) throw new Falla(400, 'Elige una zona de la lista.');
  return v;
}

export function punto(v: unknown): Punto {
  const { lat, lng } = (v ?? {}) as Partial<Punto>;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180)) throw new Falla(400, 'Marca el lugar en el mapa.');
  return { lat, lng };
}

export function fecha(c: Cuerpo): string {
  const v = c.fecha;
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(v) || Number.isNaN(Date.parse(v)) || new Date(v).toISOString().slice(0, 10) !== v) throw new Falla(400, 'Revisa la fecha.');
  // Un día de margen: el servidor puede estar en otra zona horaria.
  if (v > haceDias(-1)) throw new Falla(400, 'La fecha no puede ser futura.');
  return v;
}

export function nacio(c: Cuerpo): number | undefined {
  if (c.nacio === undefined || c.nacio === null || c.nacio === '') return undefined;
  const v = Number(c.nacio);
  const este = Number(aFecha(new Date()).slice(0, 4));
  if (!Number.isInteger(v) || v < este - 90 || v > este) throw new Falla(400, 'Revisa el año en que nació.');
  return v;
}

function opcion<T extends string>(c: Cuerpo, campo: string, opciones: Record<T, unknown>, nombre: string): T {
  const v = c[campo];
  if (typeof v !== 'string' || !Object.hasOwn(opciones, v)) throw new Falla(400, `Elige ${nombre}.`);
  return v as T;
}

export const senas = (c: Cuerpo): Senas => ({
  especie: opcion(c, 'especie', ESPECIES, 'qué animal es'),
  color: opcion(c, 'color', COLORES, 'el color principal'),
  color2: opcion(c, 'color2', COLORES, 'el color de las marcas'),
  patron: opcion(c, 'patron', PATRONES, 'cómo son sus marcas'),
  orejas: opcion(c, 'orejas', OREJAS, 'cómo son sus orejas'),
  tamano: opcion(c, 'tamano', TAMANOS, 'el tamaño'),
  sexo: opcion(c, 'sexo', SEXOS, 'el sexo'),
});
