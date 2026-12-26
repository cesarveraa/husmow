import { COLORES, ESPECIES, SEXOS, TAMANOS } from '../../nucleo/catalogo.ts';
import { haceCuanto } from '../../nucleo/fechas.ts';
import type { Aviso, EnMuro, Mascota, Senas } from '../../nucleo/tipos.ts';
import { Retrato } from './Retrato.tsx';

const TIRITAS = 8;

export type DatosAviso = Omit<Aviso, 'atentos' | 'punto'>;

export function titular(a: Pick<Aviso, 'tipo' | 'reunida'>): string {
  if (a.reunida) return 'Ya está en casa';
  return a.tipo === 'perdida' ? 'Se busca' : 'Encontrada';
}

export function nombreDe(a: Pick<Aviso, 'nombre' | 'especie'>): string {
  return a.nombre || `${ESPECIES[a.especie]} sin nombre`;
}

export function aspectoEnTexto(a: Senas | Mascota): string {
  const [c1, c2] = [COLORES[a.color].nombre.toLowerCase(), COLORES[a.color2].nombre.toLowerCase()];
  if (a.patron === 'liso') return c1;
  if (a.patron === 'manchas') return `${c1} con manchas de color ${c2}`;
  if (a.patron === 'pecho') return `${c1} con cara y pecho de color ${c2}`;
  return `${c1} con rayas de color ${c2}`;
}

/** Qué pasó con la mascota, en una línea. */
export function resumenDe(a: NonNullable<EnMuro['aviso']>): string {
  if (a.reunida) return `${nombreDe(a)} volvió a casa ${haceCuanto(a.reunida)}`;
  return a.tipo === 'perdida' ? `${a.nombre} se perdió en ${a.zona}, ${haceCuanto(a.fecha)}` : `${ESPECIES[a.especie]} sin nombre, apareció en ${a.zona} ${haceCuanto(a.fecha)}`;
}

interface Props { aviso: DatosAviso; foto?: string; descripcion: string; respuestas?: number; alArrancar?: () => void }

/** El cartel de la calle, con las tiritas para arrancar. */
export function Cartel({ aviso: a, foto, descripcion, respuestas = 0, alArrancar }: Props) {
  const arrancadas = Math.min(TIRITAS - 1, respuestas);
  const accion = a.tipo === 'perdida' ? 'La vi' : 'Es mía';
  const tiras = (
    <span className="tiritas" aria-hidden="true">
      {Array.from({ length: TIRITAS }, (_, i) => (
        // Cada respuesta se lleva una tirita, desde los bordes hacia adentro.
        <span key={i} className={(i < TIRITAS / 2 ? 2 * i : 2 * (TIRITAS - 1 - i) + 1) < arrancadas ? 'arrancada' : ''}>
          <b>{accion}</b><small>{a.contacto}</small>
        </span>
      ))}
    </span>
  );
  return (
    <div className={`cartel ${a.reunida ? 'reunida' : a.tipo}`}>
      <p className="titular">{titular(a)}</p>
      <div className="figura">
        {foto ? <img src={foto} alt={`Foto de ${nombreDe(a)}`} /> : <Retrato {...a} titulo={`Dibujo de ${nombreDe(a)}: ${ESPECIES[a.especie].toLowerCase()} ${aspectoEnTexto(a)}`} />}
      </div>
      <h1 className="nombre">{nombreDe(a)}</h1>
      <p className="lugar">{a.zona}, {a.reunida ? `volvió ${haceCuanto(a.reunida)}` : haceCuanto(a.fecha)}</p>
      <p className="descripcion">{descripcion}</p>
      <dl>
        <div><dt>Color</dt><dd>{aspectoEnTexto(a)}</dd></div>
        <div><dt>Tamaño</dt><dd>{TAMANOS[a.tamano].toLowerCase()}</dd></div>
        <div><dt>Sexo</dt><dd>{SEXOS[a.sexo].toLowerCase()}</dd></div>
        <div><dt>Contacto</dt><dd>{a.contacto || 'Falta completar'}</dd></div>
      </dl>
      {!a.reunida && (alArrancar
        ? <button type="button" className="arrancar" onClick={alArrancar} aria-label={`${accion}: responder al aviso de ${nombreDe(a)}`}>{tiras}</button>
        : tiras)}
    </div>
  );
}
