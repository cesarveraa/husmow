import type { Comentario, Conversacion, Mascota, Mensaje, Notificacion, Persona, Publicacion } from './tipos.ts';

/** Un valor exacto, o una condición. En una lista, basta que lo tenga uno de sus elementos. */
export type Filtro = Record<string, string | boolean | { en: string[] } | { antes: string } | { despues: string } | { hay: boolean }>;

/** En `poner`, un valor `undefined` borra el campo. */
export interface Cambio { poner?: Record<string, unknown>; quitar?: string[]; agregarA?: Record<string, string>; sacarDe?: Record<string, string> }

/** Lo que la API le pide a una base de datos. Lo cumplen MongoDB (servidor/mongo.ts) y la memoria del navegador (abajo). */
export interface Coleccion<T extends { id: string }> {
  /** De lo más nuevo a lo más viejo según `orden`, que por defecto es la fecha de creación. */
  buscar(filtro?: Filtro, opciones?: { limite?: number; orden?: string }): Promise<T[]>;
  uno(filtro: Filtro): Promise<T | null>;
  contar(filtro: Filtro): Promise<number>;
  /** Devuelve `false` si ya había uno igual. */
  insertar(dato: T): Promise<boolean>;
  /** Cambia el primero que coincida y devuelve cómo quedó. */
  cambiar(filtro: Filtro, cambio: Cambio): Promise<T | null>;
  cambiarTodos(filtro: Filtro, cambio: Cambio): Promise<void>;
  borrar(filtro: Filtro): Promise<number>;
}

export interface Base {
  personas: Coleccion<Persona>;
  mascotas: Coleccion<Mascota>;
  publicaciones: Coleccion<Publicacion>;
  comentarios: Coleccion<Comentario>;
  conversaciones: Coleccion<Conversacion>;
  mensajes: Coleccion<Mensaje>;
  notificaciones: Coleccion<Notificacion>;
}

export type Datos = { [K in keyof Base]: Base[K] extends Coleccion<infer T> ? T[] : never };

/** Campos que no se pueden repetir. */
export const UNICOS: Partial<Record<keyof Base, string>> = { personas: 'correo' };

export const vacia = (): Datos => ({ personas: [], mascotas: [], publicaciones: [], comentarios: [], conversaciones: [], mensajes: [], notificaciones: [] });

type Objeto = Record<string, unknown>;
const leer = (dato: unknown, ruta: string) => ruta.split('.').reduce<unknown>((o, k) => (o as Objeto | undefined)?.[k], dato);

function escribir(dato: Objeto, ruta: string, valor: unknown) {
  const partes = ruta.split('.');
  const ultima = partes.pop()!;
  const donde = partes.reduce<Objeto>((o, k) => (o[k] ??= {}) as Objeto, dato);
  if (valor === undefined) delete donde[ultima];
  else donde[ultima] = valor;
}

function cumple(dato: unknown, filtro: Filtro): boolean {
  return Object.entries(filtro).every(([ruta, pide]) => {
    const valor = leer(dato, ruta);
    const valores = Array.isArray(valor) ? valor : [valor];
    if (typeof pide !== 'object') return valores.includes(pide);
    if ('en' in pide) return valores.some((v) => pide.en.includes(v as string));
    if ('hay' in pide) return (valor !== undefined) === pide.hay;
    if ('antes' in pide) return typeof valor === 'string' && valor < pide.antes;
    return typeof valor === 'string' && valor > pide.despues;
  });
}

/** Una base que vive en la memoria. `alCambiar` recibe todos los datos para guardarlos donde haga falta. */
export function enMemoria(datos: Datos = vacia(), alCambiar: (datos: Datos) => void = () => {}): Base {
  const coleccion = <K extends keyof Base>(nombre: K) => {
    type T = Datos[K][number];
    const lista = () => datos[nombre] as T[];
    const copia = <X>(x: X): X => structuredClone(x);

    /** Si no se pudo guardar, los datos quedan como estaban. */
    const guardar = (nueva: T[]) => {
      const antes = datos;
      datos = { ...datos, [nombre]: nueva };
      try { alCambiar(datos); } catch (e) { datos = antes; throw e; }
    };
    const aplicar = (dato: T, c: Cambio): T => {
      const d = copia(dato) as unknown as Objeto;
      for (const [k, v] of Object.entries(c.poner ?? {})) escribir(d, k, copia(v));
      for (const k of c.quitar ?? []) escribir(d, k, undefined);
      for (const [k, v] of Object.entries(c.agregarA ?? {})) escribir(d, k, [...new Set([...(leer(d, k) as string[] ?? []), v])]);
      for (const [k, v] of Object.entries(c.sacarDe ?? {})) escribir(d, k, (leer(d, k) as string[] ?? []).filter((x) => x !== v));
      return d as unknown as T;
    };
    return {
      async buscar(filtro: Filtro = {}, { limite, orden = 'creado' }: { limite?: number; orden?: string } = {}) {
        return copia(lista().filter((d) => cumple(d, filtro))
          .sort((a, b) => String(leer(b, orden)).localeCompare(String(leer(a, orden))) || b.id.localeCompare(a.id)).slice(0, limite));
      },
      async uno(filtro: Filtro) { return copia(lista().find((d) => cumple(d, filtro)) ?? null); },
      async contar(filtro: Filtro) { return lista().filter((d) => cumple(d, filtro)).length; },
      async insertar(dato: T) {
        const unico = UNICOS[nombre];
        if (lista().some((d) => d.id === dato.id || (unico && leer(d, unico) === leer(dato, unico)))) return false;
        guardar([...lista(), copia(dato)]);
        return true;
      },
      async cambiar(filtro: Filtro, cambio: Cambio) {
        const i = lista().findIndex((d) => cumple(d, filtro));
        if (i < 0) return null;
        const nuevo = aplicar(lista()[i], cambio);
        guardar(lista().with(i, nuevo));
        return copia(nuevo);
      },
      async cambiarTodos(filtro: Filtro, cambio: Cambio) { guardar(lista().map((d) => (cumple(d, filtro) ? aplicar(d, cambio) : d))); },
      async borrar(filtro: Filtro) {
        const quedan = lista().filter((d) => !cumple(d, filtro));
        const n = lista().length - quedan.length;
        if (n) guardar(quedan);
        return n;
      },
    } as unknown as Base[K];
  };
  return Object.fromEntries(Object.keys(datos).map((k) => [k, coleccion(k as keyof Base)])) as unknown as Base;
}
