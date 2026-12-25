import { Link } from 'react-router-dom';
import { haceCuanto } from '../datos/fechas';
import type { Novedad as Datos } from '../datos/novedades';
import { nombreDe } from './Cartel';
import { Retrato } from './Retrato';

function titulo({ clase, aviso, autor, zona }: Datos): string {
  const nombre = aviso.nombre || nombreDe(aviso).toLowerCase();
  switch (clase) {
    case 'perdida': return `${nombre} se perdió en ${zona}`;
    case 'encontrada': return `Encontraron un ${nombre} en ${zona}`;
    case 'vista': return `${autor} vio a ${nombre} en ${zona}`;
    case 'reunida': return `${nombre} volvió a casa`;
    case 'mensaje': return `${autor} escribió sobre ${aviso.nombre || `el ${nombre}`}`;
  }
}

export function Novedad({ novedad: n }: { novedad: Datos }) {
  return (
    <Link to={`/aviso/${n.aviso.id}`} className={`novedad ${n.clase}`}>
      <span className="cara" aria-hidden="true">
        {n.aviso.foto ? <img src={n.aviso.foto} alt="" /> : <Retrato {...n.aviso} titulo="" />}
      </span>
      <span>
        <strong>{titulo(n)}</strong>
        {n.texto && <q>{n.texto}</q>}
        <small>{haceCuanto(n.fecha)}</small>
      </span>
    </Link>
  );
}
