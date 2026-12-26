import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { haceRato } from '../../nucleo/fechas.ts';
import type { ComentarioVisto, Detalle, EnMuro } from '../../nucleo/tipos.ts';
import { hacer, useDatos } from '../datos/pedir.ts';
import { resumenDe, titular } from './Cartel.tsx';
import { BotonIcono, BotonSeguir, decir, Dialogo, Espera, Foto, intentar, Menu, nombreCompleto, Persona, useYo } from './comunes.tsx';
import { Icono } from './Icono.tsx';
import { Retrato } from './Retrato.tsx';

export async function compartir(id: string, titulo: string) {
  const url = `${location.href.split('#')[0]}#/publicacion/${id}`;
  try {
    if (navigator.share) await navigator.share({ title: titulo, url });
    else {
      await navigator.clipboard.writeText(url);
      decir('Enlace copiado.');
    }
  } catch (e) {
    if ((e as Error).name !== 'AbortError') decir(`Copia esta dirección: ${url}`);
  }
}

export function MeGusta({ publicacion: p }: { publicacion: EnMuro }) {
  return (
    <button type="button" className="cuenta-icono" aria-pressed={p.conMeGusta} aria-label={`Me gusta, ${p.meGusta}`} onClick={() => intentar(() => hacer('POST', `/publicaciones/${p.id}/megusta`))}>
      <Icono nombre={p.conMeGusta ? 'corazonLleno' : 'corazon'} />{p.meGusta}
    </button>
  );
}

export function Borrar({ publicacion: p, alBorrar }: { publicacion: EnMuro; alBorrar?: () => void }) {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <Menu nombre="Más opciones" boton={<Icono nombre="mas" />}><button type="button" onClick={() => setAbierto(true)}>Borrar publicación</button></Menu>
      <Dialogo abierto={abierto} alCerrar={() => setAbierto(false)} titulo="¿Borrar esta publicación?">
        <p>Se borran también sus comentarios. No se puede deshacer.</p>
        <div className="acciones">
          <button type="button" className="boton" onClick={async () => { if (await intentar(() => hacer('DELETE', `/publicaciones/${p.id}`), 'Publicación borrada.')) alBorrar?.(); }}>Borrar</button>
          <button type="button" className="boton claro" onClick={() => setAbierto(false)}>Conservarla</button>
        </div>
      </Dialogo>
    </>
  );
}

export function Publicacion({ publicacion: p, abierta = false, alBorrar }: { publicacion: EnMuro; abierta?: boolean; alBorrar?: () => void }) {
  const yo = useYo();
  const [conComentarios, setConComentarios] = useState(abierta);
  const { aviso } = p;
  return (
    <article className="tarjeta publicacion">
      <Persona persona={p.autor} detalle={<>{p.autor.zona}<br />{haceRato(p.creado)}</>}><BotonSeguir persona={p.autor} /></Persona>
      {aviso && <h3><Link to={`/publicacion/${p.id}`}>{resumenDe(aviso)}</Link></h3>}
      <p className="texto">{aviso?.reunida ? aviso.historia ?? p.texto : p.texto}</p>
      {p.mascota && !aviso && <Link className="etiqueta" to={`/mascota/${p.mascota.id}`}><Icono nombre="huella" lado={16} />{p.mascota.nombre}</Link>}
      {(p.fotos.length > 0 || aviso) && (
        <div className={`fotos ${p.fotos.length > 1 ? 'varias' : ''}`}>
          {aviso && <span className={`titular ${aviso.reunida ? 'reunida' : aviso.tipo}`}>{titular(aviso)}</span>}
          {p.fotos.length > 0 ? p.fotos.map((f) => <img key={f} src={f} alt={aviso ? `Foto de ${aviso.nombre || 'la mascota encontrada'}` : 'Foto de la publicación'} loading="lazy" />)
            : <Retrato {...aviso!} titulo={`Dibujo de ${aviso!.nombre || 'la mascota encontrada'}`} />}
        </div>
      )}
      <footer className="entre">
        <div>
          <MeGusta publicacion={p} />
          <button type="button" className="cuenta-icono" aria-expanded={conComentarios} aria-label={`Comentarios, ${p.comentarios}`} onClick={() => setConComentarios(!conComentarios)}><Icono nombre="comentario" />{p.comentarios}</button>
          <BotonIcono icono="compartir" texto="Compartir" onClick={() => compartir(p.id, aviso ? resumenDe(aviso) : nombreCompleto(p.autor))} />
        </div>
        <div>
          {aviso && <Link className="boton claro" to={`/publicacion/${p.id}`}>Ver aviso</Link>}
          {yo?.id === p.autor.id && <Borrar publicacion={p} alBorrar={alBorrar} />}
        </div>
      </footer>
      {conComentarios && <ComentariosDe publicacion={p} />}
    </article>
  );
}

function ComentariosDe({ publicacion }: { publicacion: EnMuro }) {
  const { datos, error } = useDatos<Detalle>(`/publicaciones/${publicacion.id}`);
  if (!datos) return <Espera error={error} alto={4} />;
  return <Comentarios publicacion={publicacion} comentarios={datos.comentarios} />;
}

export function Comentarios({ publicacion: p, comentarios }: { publicacion: EnMuro; comentarios: ComentarioVisto[] }) {
  const yo = useYo();
  const [texto, setTexto] = useState('');
  const id = useId();
  return (
    <div className="comentarios">
      {comentarios.length > 0 && (
        <ul>
          {comentarios.map((c) => (
            <li key={c.id}>
              <Link to={`/perfil/${c.autor.id}`} aria-hidden="true" tabIndex={-1}><Foto de={c.autor} lado={36} /></Link>
              <div>
                <Link to={`/perfil/${c.autor.id}`}><strong>{nombreCompleto(c.autor)}</strong></Link> <small>{haceRato(c.creado)}</small>
                {c.zona && <p className="etiqueta"><Icono nombre="lugar" lado={16} />La vio en {c.zona}</p>}
                <p>{c.texto}</p>
              </div>
              {yo && (yo.id === c.autor.id || yo.id === p.autor.id) && <BotonIcono icono="borrar" texto={`Borrar el comentario de ${c.autor.nombre}`} onClick={() => intentar(() => hacer('DELETE', `/comentarios/${c.id}`))} />}
            </li>
          ))}
        </ul>
      )}
      {yo ? (
        <form className="comentar" onSubmit={async (e) => {
          e.preventDefault();
          if (await intentar(() => hacer('POST', `/publicaciones/${p.id}/comentarios`, { texto }))) setTexto('');
        }}>
          <label htmlFor={id} className="oculto">Tu comentario</label>
          <input id={id} required maxLength={600} placeholder="Escribe un comentario" autoComplete="off" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button className="redondo puesto" aria-label="Comentar"><Icono nombre="enviar" lado={20} /></button>
        </form>
      ) : <p><Link to="/entrar">Entra con tu cuenta</Link> para comentar.</p>}
    </div>
  );
}

/** Las publicaciones de a veinte, de lo más nuevo a lo más viejo. */
export function Muro({ consulta = {}, vacio }: { consulta?: Record<string, string>; vacio: React.ReactNode }) {
  const [cortes, setCortes] = useState<string[]>(['']);
  const clave = new URLSearchParams(consulta).toString();
  return cortes.map((antes, i) => (
    <Pagina key={antes} direccion={`/publicaciones?${clave}${antes && `&antes=${encodeURIComponent(antes)}`}`} vacio={i === 0 ? vacio : null}
      alSeguir={i === cortes.length - 1 ? (corte) => setCortes([...cortes, corte]) : undefined} />
  ));
}

function Pagina({ direccion, vacio, alSeguir }: { direccion: string; vacio: React.ReactNode; alSeguir?: (corte: string) => void }) {
  const { datos, error } = useDatos<{ publicaciones: EnMuro[]; hayMas: boolean }>(direccion);
  if (!datos) return <Espera error={error} alto={24} />;
  if (!datos.publicaciones.length) return vacio;
  return (
    <>
      {datos.publicaciones.map((p) => <Publicacion key={p.id} publicacion={p} />)}
      {datos.hayMas && alSeguir && <button type="button" className="boton claro ancho" onClick={() => alSeguir(datos.publicaciones.at(-1)!.creado)}>Ver más publicaciones</button>}
    </>
  );
}
