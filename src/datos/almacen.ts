import { useSyncExternalStore } from 'react';
import { crearEjemplos } from './ejemplos';
import { aFecha } from './fechas';
import type { Aviso, Respuesta } from './tipos';

/**
 * La demostración no tiene servidor: los avisos de ejemplo vienen con la página
 * y lo que se publica queda en este navegador.
 */
const CLAVE = 'husmow-avisos';

interface Guardado {
  propios: Aviso[];
  /** Respuestas agregadas a los avisos de ejemplo. */
  respuestas: Record<string, Respuesta[]>;
}

function leer(): Guardado {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? '') as Partial<Guardado>;
    return { propios: g.propios ?? [], respuestas: g.respuestas ?? {} };
  } catch {
    return { propios: [], respuestas: {} };
  }
}

const ejemplos = crearEjemplos();
let guardado = leer();
let avisos = combinar();
const oyentes = new Set<() => void>();

function combinar(): Aviso[] {
  const base = ejemplos.map((a) => ({ ...a, respuestas: [...a.respuestas, ...(guardado.respuestas[a.id] ?? [])] }));
  return [...guardado.propios, ...base];
}

/** Guarda primero y recién después cambia la pantalla: si no hay espacio, nada queda a medias. */
function guardar(nuevo: Guardado) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevo));
  } catch {
    throw new Error('No hay espacio en este navegador para guardar. Prueba sin foto o con una más chica.');
  }
  guardado = nuevo;
  avisos = combinar();
  oyentes.forEach((f) => f());
}

export function useAvisos(): Aviso[] {
  return useSyncExternalStore((f) => { oyentes.add(f); return () => oyentes.delete(f); }, () => avisos);
}

export function publicar(datos: Omit<Aviso, 'id' | 'respuestas' | 'propio'>): string {
  const id = crypto.randomUUID();
  guardar({ ...guardado, propios: [{ ...datos, id, respuestas: [], propio: true }, ...guardado.propios] });
  return id;
}

export function responder(id: string, datos: Omit<Respuesta, 'id' | 'fecha'>) {
  const respuesta = { ...datos, id: crypto.randomUUID(), fecha: aFecha(new Date()) };
  if (guardado.propios.some((a) => a.id === id)) {
    guardar({ ...guardado, propios: guardado.propios.map((a) => (a.id === id ? { ...a, respuestas: [...a.respuestas, respuesta] } : a)) });
  } else {
    guardar({ ...guardado, respuestas: { ...guardado.respuestas, [id]: [...(guardado.respuestas[id] ?? []), respuesta] } });
  }
}

export function marcarReunida(id: string) {
  guardar({ ...guardado, propios: guardado.propios.map((a) => (a.id === id ? { ...a, reunida: aFecha(new Date()) } : a)) });
}

export function borrar(id: string) {
  guardar({ ...guardado, propios: guardado.propios.filter((a) => a.id !== id) });
}
