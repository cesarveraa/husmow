import { Link, useNavigate, useParams } from 'react-router-dom';
import { ESPECIES } from '../../nucleo/catalogo.ts';
import type { Charla, Perfil as Datos } from '../../nucleo/tipos.ts';
import { Compositor } from '../componentes/Compositor.tsx';
import { Personas, TarjetaPersona } from '../componentes/Laterales.tsx';
import { Muro } from '../componentes/Publicacion.tsx';
import { Espera, Foto, intentar, nombreCompleto, Tarjeta, useYo, Vacio } from '../componentes/comunes.tsx';
import { hacer, useDatos } from '../datos/pedir.ts';

export function Perfil() {
  const { id = '' } = useParams();
  const yo = useYo()!;
  const navegar = useNavigate();
  const { datos: p, error } = useDatos<Datos>(`/personas/${id}`);
  if (!p) return <div className="columnas una"><Espera error={error} alto={20} /></div>;
  const mio = yo.id === p.id;
  const charlar = () => intentar(async () => navegar(`/mensajes/${(await hacer<Charla>('POST', '/conversaciones', { con: p.id })).id}`));
  return (
    <div className="columnas">
      <title>{`${nombreCompleto(p)} | Husmow`}</title>
      <div className="lado">
        <h1 className="oculto">{nombreCompleto(p)}</h1>
        <TarjetaPersona persona={p}>{!mio && <button type="button" className="boton ancho" onClick={charlar}>Enviar mensaje</button>}</TarjetaPersona>
        {mio && <div className="solo-ancho"><Personas titulo="Siguiendo" direccion="/siguiendo" vacio="Todavía no sigues a nadie." /></div>}
      </div>
      <div className="centro">
        {mio && <Compositor />}
        <Muro key={p.id} consulta={{ de: p.id }} vacio={<Vacio titulo={mio ? 'Todavía no publicaste nada' : `${p.nombre} todavía no publicó nada`} />} />
      </div>
      <div className="lado">
        <Tarjeta titulo={mio ? 'Mis mascotas' : `Mascotas de ${p.nombre}`}>
          {p.mascotas.length > 0 ? (
            <div className="lista">
              {p.mascotas.map((m) => (
                <Link key={m.id} to={`/mascota/${m.id}`} className="persona-enlace"><Foto de={m} /><span><strong>{m.nombre}</strong><small>{ESPECIES[m.especie]}</small></span></Link>
              ))}
            </div>
          ) : <p>{mio ? 'Crea el perfil de tu mascota ahora. Si un día se pierde, su aviso ya viene lleno.' : 'No tiene mascotas en Husmow.'}</p>}
          {mio && <Link className="boton ancho" to="/mascota/nueva">Agregar mascota</Link>}
        </Tarjeta>
      </div>
    </div>
  );
}
