import type { CSSProperties } from 'react';
import { COLORES, ESPECIES, SEXOS, TAMANOS } from '../datos/catalogo';
import { haceCuanto } from '../datos/fechas';
import type { Aviso } from '../datos/tipos';
import { Retrato } from './Retrato';

const TIRITAS = 8;

export type DatosCartel = Omit<Aviso, 'id' | 'respuestas' | 'punto'> & { id?: string; respuestas?: Aviso['respuestas'] };

export function titular(a: Pick<Aviso, 'tipo' | 'reunida'>): string {
  if (a.reunida) return 'Ya está en casa';
  return a.tipo === 'perdida' ? 'Se busca' : 'Encontrada';
}

export function nombreDe(a: Pick<Aviso, 'nombre' | 'especie'>): string {
  return a.nombre || `${ESPECIES[a.especie]} sin nombre`;
}

export function aspectoEnTexto(a: DatosCartel): string {
  const [c1, c2] = [COLORES[a.color].nombre.toLowerCase(), COLORES[a.color2].nombre.toLowerCase()];
  if (a.patron === 'liso') return c1;
  if (a.patron === 'manchas') return `${c1} con manchas de color ${c2}`;
  if (a.patron === 'pecho') return `${c1} con cara y pecho de color ${c2}`;
  return `${c1} con rayas de color ${c2}`;
}

// Inclinación fija por aviso, como los carteles pegados a mano.
const inclinacion = (id = '') => ([...id].reduce((s, c) => s + c.charCodeAt(0), 0) % 5) * 0.6 - 1.2;

interface Props { aviso: DatosCartel; grande?: boolean; alArrancar?: () => void }

export function Cartel({ aviso: a, grande = false, alArrancar }: Props) {
  const arrancadas = Math.min(TIRITAS - 1, (a.respuestas ?? []).filter((r) => a.tipo === 'encontrada' || r.punto).length);
  const accion = a.tipo === 'perdida' ? 'La vi' : 'Es mía';
  const Titulo = grande ? 'h1' : 'h2';
  const tiras = (
    <span className="tiritas" aria-hidden="true">
      {Array.from({ length: TIRITAS }, (_, i) => (
        // Cada avistamiento se lleva una tirita, desde los bordes hacia adentro.
        <span key={i} className={(i < TIRITAS / 2 ? 2 * i : 2 * (TIRITAS - 1 - i) + 1) < arrancadas ? 'arrancada' : ''}>
          <b>{accion}</b>{grande && <small>{a.contacto}</small>}
        </span>
      ))}
    </span>
  );
  return (
    <div className={`cartel ${a.reunida ? 'reunida' : a.tipo} ${grande ? 'grande' : ''}`} style={{ '--giro': `${grande ? 0 : inclinacion(a.id)}deg` } as CSSProperties}>
      <p className="titular">{titular(a)}</p>
      <div className="figura">
        {a.foto ? <img src={a.foto} alt={`Foto de ${nombreDe(a)}`} /> : <Retrato {...a} titulo={`Dibujo de ${nombreDe(a)}: ${ESPECIES[a.especie].toLowerCase()} ${aspectoEnTexto(a)}`} />}
      </div>
      <Titulo className="nombre">{nombreDe(a)}</Titulo>
      <p className="lugar">{a.zona}, {a.reunida ? `volvió ${haceCuanto(a.reunida)}` : haceCuanto(a.fecha)}</p>
      {grande && (
        <>
          <p className="descripcion">{a.descripcion}</p>
          <dl>
            <div><dt>Color</dt><dd>{aspectoEnTexto(a)}</dd></div>
            <div><dt>Tamaño</dt><dd>{TAMANOS[a.tamano].toLowerCase()}</dd></div>
            <div><dt>Sexo</dt><dd>{SEXOS[a.sexo].toLowerCase()}</dd></div>
            <div><dt>Contacto</dt><dd>{a.contacto || 'Falta completar'}</dd></div>
          </dl>
        </>
      )}
      {!a.reunida && (alArrancar
        ? <button type="button" className="arrancar" onClick={alArrancar} aria-label={`${accion}: responder al aviso de ${nombreDe(a)}`}>{tiras}</button>
        : tiras)}
    </div>
  );
}

