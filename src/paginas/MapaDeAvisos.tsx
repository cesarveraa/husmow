import { useNavigate } from 'react-router-dom';
import type { EnMuro } from '../../nucleo/tipos.ts';
import { resumenDe } from '../componentes/Cartel.tsx';
import { Mapa } from '../componentes/Mapa.tsx';
import { Publicacion } from '../componentes/Publicacion.tsx';
import { Espera, Tarjeta, Vacio } from '../componentes/comunes.tsx';
import { useDatos } from '../datos/pedir.ts';

export function MapaDeAvisos() {
  const navegar = useNavigate();
  const { datos, error } = useDatos<EnMuro[]>('/avisos');
  if (!datos) return <div className="columnas una"><Espera error={error} alto={30} /></div>;
  return (
    <div className="columnas mapa-y-lista">
      <title>Mapa de avisos | Husmow</title>
      <div className="lado">
        <Tarjeta>
          <h1>Mapa de avisos</h1>
          <p className="leyenda"><span className="pin perdida" />Se buscan <span className="pin encontrada" />Encontradas</p>
          <Mapa nombre="Mapa de avisos" marcas={datos.map((p) => ({ punto: p.aviso!.punto, texto: resumenDe(p.aviso!), clase: p.aviso!.tipo, alElegir: () => navegar(`/publicacion/${p.id}`) }))} />
        </Tarjeta>
      </div>
      <div className="centro">{datos.length ? datos.map((p) => <Publicacion key={p.id} publicacion={p} />) : <Vacio titulo="No hay avisos abiertos" />}</div>
    </div>
  );
}
