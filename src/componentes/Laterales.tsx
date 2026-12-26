import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { haceCuanto } from '../../nucleo/fechas.ts';
import type { EnMuro, Resumen, Yo, Perfil } from '../../nucleo/tipos.ts';
import { useDatos } from '../datos/pedir.ts';
import { BotonSeguir, Espera, Foto, nombreCompleto, Persona, Tarjeta, useYo } from './comunes.tsx';
import { Icono } from './Icono.tsx';
import { Retrato } from './Retrato.tsx';

/** La tarjeta de la izquierda: quién es y cuánto participa. */
export function TarjetaPersona({ persona: p, children }: { persona: Yo | Perfil; children?: ReactNode }) {
  const yo = useYo();
  return (
    <Tarjeta clase="quien">
      <div className="entre">
        <Link to={`/perfil/${p.id}`} className="persona-enlace"><Foto de={p} lado={60} /><span><strong className="grande">{nombreCompleto(p)}</strong><small>Sigue a {p.siguiendo}</small></span></Link>
        {yo?.id === p.id ? <Link className="solo-icono" to="/ajustes" aria-label="Editar mi cuenta" title="Editar mi cuenta"><Icono nombre="ajustes" /></Link> : <BotonSeguir persona={p} />}
      </div>
      <ul className="datos">
        <li><Icono nombre="lugar" lado={30} />{p.zona}</li>
        {p.ocupacion && <li><Icono nombre="trabajo" lado={30} />{p.ocupacion}</li>}
      </ul>
      <dl className="cifras">
        <div><dt>Vieron {yo?.id === p.id ? 'tu' : 'su'} perfil</dt><dd>{p.vistas}</dd></div>
        <div><dt>Reacciones</dt><dd>{p.reacciones}</dd></div>
        <div><dt>Seguidores</dt><dd>{p.seguidores}</dd></div>
      </dl>
      {children}
    </Tarjeta>
  );
}

/** En 2023 aquí iba un anuncio de ejemplo. Ahora va la mascota que más hace falta mirar. */
export function MeHasVisto() {
  const yo = useYo();
  const { datos } = useDatos<EnMuro[]>('/avisos');
  const p = datos?.find((x) => x.aviso!.tipo === 'perdida' && x.autor.id !== yo?.id);
  return (
    <Tarjeta titulo="¿Me has visto?" extra={<Link className="suave" to="/aviso/perdida">Crear aviso</Link>} clase="visto">
      {!datos ? <Espera alto={14} /> : p ? (
        <Link to={`/publicacion/${p.id}`}>
          {p.fotos[0] ? <img src={p.fotos[0]} alt="" /> : <Retrato {...p.aviso!} titulo="" />}
          <span className="entre"><strong>{p.aviso!.nombre}</strong><small>{p.aviso!.zona}</small></span>
          <small>Se perdió {haceCuanto(p.aviso!.fecha)}. Abre su aviso y cuenta dónde la viste.</small>
        </Link>
      ) : <><img className="logo" src="./icono.svg" alt="" /><p>Hoy no hay mascotas perdidas en Husmow.</p></>}
    </Tarjeta>
  );
}

export function Personas({ titulo, direccion, vacio }: { titulo: string; direccion: string; vacio?: string }) {
  const { datos, error } = useDatos<Resumen[]>(direccion);
  if (datos?.length === 0 && !vacio) return null;
  return (
    <Tarjeta titulo={titulo}>
      {!datos ? <Espera error={error} /> : datos.length ? <div className="lista">{datos.map((p) => <Persona key={p.id} persona={p}><BotonSeguir persona={p} /></Persona>)}</div> : <p>{vacio}</p>}
    </Tarjeta>
  );
}
