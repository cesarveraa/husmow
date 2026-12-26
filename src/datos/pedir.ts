import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Evento, Pedido, Respuesta } from '../../nucleo/api.ts';

/** En la demostración no hay servidor: las mismas reglas corren en el navegador. */
export const DEMO = import.meta.env.MODE === 'demo';

type Atender = (p: Omit<Pedido, 'sesion'>) => Promise<Respuesta>;

const alServidor: Atender = async ({ metodo, ruta, consulta, cuerpo }) => {
  const r = await fetch(`./api${ruta}${consulta ? `?${new URLSearchParams(consulta)}` : ''}`, {
    method: metodo, headers: { 'Content-Type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
  return { estado: r.status, datos: r.status === 204 ? undefined : await r.json() };
};

const atender: Promise<Atender> = DEMO ? import('./demo.ts').then((m) => m.atenderAqui) : Promise.resolve(alServidor);

async function pedir<T>(metodo: string, direccion: string, cuerpo?: unknown): Promise<T> {
  const [ruta, busqueda] = direccion.split('?');
  let r: Respuesta;
  try {
    r = await (await atender)({ metodo, ruta, consulta: busqueda ? Object.fromEntries(new URLSearchParams(busqueda)) : undefined, cuerpo });
  } catch (e) {
    throw new Error(DEMO ? (e as Error).message : 'No hay conexión con Husmow. Revisa tu internet y prueba de nuevo.');
  }
  if (r.estado >= 400) throw new Error((r.datos as { error?: string } | null)?.error ?? 'Algo falló. Prueba de nuevo.');
  return r.datos as T;
}

// Lo último que respondió cada dirección, para mostrarlo de inmediato al volver a una página.
const guardado = new Map<string, unknown>();
const oyentes = new Set<() => void>();
let version = 0;

/** Vuelve a pedir todo lo que está en pantalla. */
export function refrescar() {
  version++;
  oyentes.forEach((f) => f());
}

const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

export interface Datos<T> { datos?: T; error?: string }

export function useDatos<T>(direccion: string | null): Datos<T> {
  const v = useSyncExternalStore(suscribir, () => version);
  const [r, setR] = useState<{ de: string | null; error?: string }>({ de: null });
  useEffect(() => {
    if (!direccion) return;
    let sigue = true;
    pedir<T>('GET', direccion).then(
      (datos) => { guardado.set(direccion, datos); if (sigue) setR({ de: direccion }); },
      (e: Error) => { if (sigue) setR({ de: direccion, error: e.message }); },
    );
    return () => { sigue = false; };
  }, [direccion, v]);
  return { datos: direccion ? guardado.get(direccion) as T | undefined : undefined, error: r.de === direccion ? r.error : undefined };
}

/** Cambia algo y actualiza la pantalla. */
export async function hacer<T = unknown>(metodo: 'POST' | 'PUT' | 'DELETE', direccion: string, cuerpo?: unknown): Promise<T> {
  const datos = await pedir<T>(metodo, direccion, cuerpo);
  if (/^\/(entrar|registro|salir)$/.test(direccion)) guardado.clear();
  refrescar();
  return datos;
}

/** Escucha lo que pasa mientras la página está abierta. */
export function escuchar(alLlegar: (e: Evento) => void): () => void {
  if (DEMO) return () => {};
  let cortar = () => {};
  let cancelado = false;
  import('socket.io-client').then(({ io }) => {
    if (cancelado) return;
    const s = io({ path: `${location.pathname.replace(/[^/]*$/, '')}socket.io` });
    s.on('evento', alLlegar);
    // Después de un corte puede haber mensajes que no llegaron.
    s.io.on('reconnect', refrescar);
    cortar = () => s.close();
  });
  return () => { cancelado = true; cortar(); };
}
