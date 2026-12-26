import { atender, type Entorno, type Pedido } from '../../nucleo/api.ts';
import { enMemoria, type Datos } from '../../nucleo/base.ts';
import { crearEjemplos } from '../../nucleo/ejemplos.ts';

/**
 * La demostración en línea: las reglas del servidor corriendo en el navegador.
 * Lo que se publica queda guardado aquí y nadie más lo ve.
 */
const CLAVE = 'husmow-3';
const SEMANA = 7 * 24 * 3_600_000;

interface Guardado { desde: number; sesion: string | null; datos: Datos }

const limpio = (): Guardado => ({ desde: Date.now(), sesion: null, datos: crearEjemplos('') });

function leer(): Guardado {
  try {
    const g = JSON.parse(localStorage.getItem(CLAVE) ?? '') as Guardado;
    // Pasada una semana los avisos de ejemplo ya son viejos: se empieza de nuevo.
    if (Date.now() - g.desde < SEMANA) return g;
  } catch { /* La primera vez no hay nada guardado. */ }
  return limpio();
}

let g = leer();
function guardar(nuevo: Guardado) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(nuevo));
  } catch {
    throw new Error('No hay espacio en este navegador para guardar más. Prueba con otra foto o borra una publicación.');
  }
  g = nuevo;
}

async function resumen(clave: string): Promise<string> {
  const llave = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode('husmow'), iterations: 100_000 }, llave, 256);
  return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

const entorno: Entorno = {
  bd: enMemoria(g.datos, (datos) => guardar({ ...g, datos })),
  avisar: () => {},
  guardarFoto: async (imagen) => imagen,
  fotoValida: (f) => /^(data:image\/jpeg;base64,[A-Za-z0-9+/=]+|\.\/fotos\/[a-z-]+\.jpg)$/.test(f),
  cifrar: resumen,
  // Las personas de ejemplo no tienen clave: se entra a su cuenta con un botón.
  comparar: async (clave, cifrada) => cifrada === '' || cifrada === await resumen(clave),
};

export async function atenderAqui(pedido: Omit<Pedido, 'sesion'>) {
  const r = await atender(entorno, { ...pedido, sesion: g.sesion ?? undefined });
  if (r.sesion !== undefined) guardar({ ...g, sesion: r.sesion });
  return r;
}

/** Deja la demostración como la primera vez. */
export function empezarDeNuevo() {
  localStorage.removeItem(CLAVE);
  location.hash = '';
  location.reload();
}
