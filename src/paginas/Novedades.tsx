import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Novedad } from '../componentes/Novedad';
import { useAtento, useAvisos } from '../datos/almacen';
import { ZONAS } from '../datos/catalogo';
import { armarNovedades } from '../datos/novedades';

export function Novedades() {
  const avisos = useAvisos();
  const atento = useAtento();
  const [zona, setZona] = useState('');
  const [soloMias, setSoloMias] = useState(false);
  const lista = armarNovedades(avisos).filter((n) => (!zona || n.zona === zona) && (!soloMias || atento.includes(n.aviso.id) || n.aviso.propio));

  return (
    <section className="novedades">
      <title>Novedades | Husmow</title>
      <h1>Novedades del barrio</h1>
      <p>Aquí no se publica por publicar. Cada novedad sale de un aviso: alguien se perdió, alguien lo vio, alguien volvió a casa.</p>
      <div className="filtros-novedades">
        <label>Zona
          <select value={zona} onChange={(e) => setZona(e.target.value)}>
            <option value="">Todas</option>{Object.keys(ZONAS).map((z) => <option key={z}>{z}</option>)}
          </select>
        </label>
        <label className="casilla"><input type="checkbox" checked={soloMias} onChange={(e) => setSoloMias(e.target.checked)} />Solo los avisos que sigo</label>
      </div>
      {lista.length > 0 ? (
        <ol>{lista.map((n) => <li key={n.id}><Novedad novedad={n} /></li>)}</ol>
      ) : (
        <div className="hoja">
          <h2>{soloMias ? 'Todavía no sigues ningún aviso aquí' : 'Sin novedades en esta zona'}</h2>
          <p>{soloMias ? 'Abre un aviso y toca «Estoy atento». Sus novedades aparecerán en esta página.' : 'Buena señal. Prueba con otra zona o revisa todos los avisos.'}</p>
          <Link className="boton" to="/">Ver los avisos</Link>
        </div>
      )}
    </section>
  );
}
