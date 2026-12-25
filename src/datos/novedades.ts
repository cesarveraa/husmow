import type { Aviso } from './tipos';

export interface Novedad {
  id: string;
  fecha: string;
  clase: 'perdida' | 'encontrada' | 'vista' | 'mensaje' | 'reunida';
  aviso: Aviso;
  /** Quien escribió, si alguien escribió algo. */
  autor?: string;
  texto?: string;
  zona?: string;
}

/** Nadie las redacta: salen de lo que pasa en los avisos, de lo más nuevo a lo más viejo. */
export function armarNovedades(avisos: Aviso[]): Novedad[] {
  return avisos
    .flatMap((aviso): Novedad[] => [
      ...(aviso.reunida ? [{ id: `${aviso.id}-reunida`, fecha: aviso.reunida, clase: 'reunida' as const, aviso, autor: aviso.historia && aviso.contacto, texto: aviso.historia, zona: aviso.zona }] : []),
      ...[...aviso.respuestas].reverse().map((r) => ({
        id: r.id, fecha: r.fecha, clase: r.punto ? 'vista' as const : 'mensaje' as const, aviso, autor: r.nombre, texto: r.texto, zona: r.zona ?? aviso.zona,
      })),
      { id: aviso.id, fecha: aviso.fecha, clase: aviso.tipo, aviso, zona: aviso.zona },
    ])
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}
